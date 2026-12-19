"use client";
import { useOcupado } from "@/components/useOcupado";
import { useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import { moeda, parseNumero, planoMeta } from "@/lib/patrimonio";
import { Aviso, BotaoApagar, FormRegistro, mesclar, useSalvar, type Campo } from "./patri-ui";

const CAMPOS: Campo[] = [
  { k: "nome", rotulo: "Nome da meta", tipo: "texto", max: 80, obrigatorio: true, largo: true },
  { k: "alvo", rotulo: "Valor alvo (R$)", tipo: "num", obrigatorio: true },
  { k: "guardado", rotulo: "Já guardado (R$)", tipo: "num" },
  { k: "prazo", rotulo: "Prazo", tipo: "data" },
];
const t = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const dataBR = (p: string) => p.split("-").reverse().join("/");

function Guardar({ nome, onGuardar }: { nome: string; onGuardar: (v: number) => Promise<boolean> }) {
  const [v, setV] = useState("");
  const [erro, setErro] = useState("");
  const { rodar } = useOcupado();
  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const x = parseNumero(v);
    if (x === null || x <= 0) return setErro("Digite um valor maior que zero");
    setErro("");
    const ok = await rodar(() => onGuardar(x));
    if (ok) setV("");
  }
  return (
    <form onSubmit={enviar} noValidate>
      <div className="row">
        <input type="text" inputMode="decimal" className="campo" style={{ maxWidth: 170 }} placeholder="Guardei hoje…" aria-label={"Valor guardado em " + nome} value={v} maxLength={20} onChange={(e) => setV(e.target.value)} />
        <button type="submit" className="btn ghost sm" aria-label={"Guardar em " + nome}>+ guardar</button>
      </div>
      {erro && <p role="alert" className="aviso">{erro}</p>}
    </form>
  );
}

export function Metas({ modo }: { modo: Modo }) {
  void modo;
  const dados = useDados();
  const { lista, carregando } = useColecao("metas");
  const { aviso, tentar } = useSalvar();
  const [edit, setEdit] = useState<string | null>(null);
  const [nova, setNova] = useState(false);

  return (
    <div className="pat-pilha">
      <Aviso texto={aviso} />
      {carregando ? <p className="empty">Carregando…</p> : lista.length === 0 ? <section className="card"><p className="empty">Crie sua primeira meta logo abaixo.</p></section> : lista.map((m) => {
        if (edit === m.id) return (
          <section key={m.id} className="card"><FormRegistro campos={CAMPOS} inicial={m} botao="Salvar" onCancelar={() => setEdit(null)} onSalvar={async (d) => { await dados.put("metas", m.id, mesclar(m, CAMPOS, d)); setEdit(null); }} /></section>
        );
        const p = planoMeta({ alvo: n(m.alvo), guardado: n(m.guardado), prazo: t(m.prazo) });
        return (
          <section key={m.id} className="card" aria-label={t(m.nome)}>
            <div className="hd">
              <h2 style={{ overflowWrap: "anywhere" }}>{t(m.nome)}</h2>
              <span className="pat-acoes">
                <button type="button" className="btn ghost sm" aria-label={"Editar " + t(m.nome)} onClick={() => setEdit(m.id)}>Editar</button>
                <BotaoApagar rotulo={t(m.nome)} onApagar={() => tentar(() => dados.del("metas", m.id))} />
              </span>
            </div>
            <div className="grid g2">
              <div>
                <p className="pat-pontos">{moeda(n(m.guardado))}</p>
                <p className="pat-sub">guardado de {moeda(n(m.alvo))}</p>
                <div className="bar" role="progressbar" aria-label={"Progresso de " + t(m.nome)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.pct)} style={{ margin: "12px 0" }}><i style={{ width: p.pct + "%" }} /></div>
                <Guardar nome={t(m.nome)} onGuardar={(x) => tentar(() => dados.put("metas", m.id, { guardado: Math.round((n(m.guardado) + x) * 100) / 100 }, true))} />
              </div>
              <div className="list">
                <div className="item"><span className="grow">Falta</span><b>{moeda(p.falta)}</b></div>
                {t(m.prazo) && <div className="item"><span className="grow">Prazo</span><b>{dataBR(t(m.prazo))}</b></div>}
                {p.vencida && <div className="item"><span className="grow">Prazo vencido. Edite a meta para escolher uma nova data.</span></div>}
                {p.porMes !== null && <div className="item"><span className="grow">Por mês, até lá</span><b>{moeda(p.porMes)}</b></div>}
                {p.porSemana !== null && <div className="item"><span className="grow">Por semana</span><b>{moeda(p.porSemana)}</b></div>}
                {p.falta === 0 && n(m.alvo) > 0 && <div className="item"><span className="grow">Meta batida! 🎉</span></div>}
              </div>
            </div>
          </section>
        );
      })}
      <section className="card" aria-labelledby="pat-nova-meta">
        <div className="hd"><h2 id="pat-nova-meta">Nova <i>meta</i></h2><button type="button" className="btn sm" aria-expanded={nova} onClick={() => setNova((v) => !v)}>{nova ? "Fechar" : "+ Criar meta"}</button></div>
        {nova && <FormRegistro campos={CAMPOS} botao="Criar meta" onSalvar={async (d) => { await dados.put("metas", null, { guardado: 0, ...d }); setNova(false); }} />}
      </section>
    </div>
  );
}
