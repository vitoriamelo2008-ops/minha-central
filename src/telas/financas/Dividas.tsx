"use client";
import { useOcupado } from "@/components/useOcupado";
import { useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import { abater, definirPagas, moeda, parseNumero, restante, type Divida } from "@/lib/patrimonio";
import { Aviso, BotaoApagar, FormRegistro, mesclar, useSalvar, type Campo } from "./patri-ui";

const CAMPOS: Campo[] = [
  { k: "nome", rotulo: "Nome", tipo: "texto", max: 80, obrigatorio: true, dica: "Ex.: financiamento" },
  { k: "valor", rotulo: "Valor da parcela (R$)", tipo: "num", obrigatorio: true },
  { k: "parcelas", rotulo: "Nº de parcelas", tipo: "int", obrigatorio: true },
  { k: "pagas", rotulo: "Já pagas", tipo: "int", min: 0 },
  { k: "falta", rotulo: "Quanto falta (R$) — opcional", tipo: "num", dica: "Se preencher, vale no lugar da conta" },
  { k: "nota", rotulo: "Nota", tipo: "texto", max: 160, largo: true },
];
const t = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function Abater({ nome, onAbater }: { nome: string; onAbater: (v: number) => Promise<boolean> }) {
  const [v, setV] = useState("");
  const [erro, setErro] = useState("");
  const { rodar } = useOcupado();
  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const x = parseNumero(v);
    if (x === null || x <= 0) return setErro("Digite um valor maior que zero");
    setErro("");
    const ok = await rodar(() => onAbater(x));
    if (ok) setV("");
  }
  return (
    <form onSubmit={enviar} noValidate>
      <div className="row">
        <input type="text" inputMode="decimal" className="campo" style={{ maxWidth: 160 }} placeholder="Valor pago…" aria-label={"Valor para abater de " + nome} value={v} maxLength={20} onChange={(e) => setV(e.target.value)} />
        <button type="submit" className="btn ghost sm" aria-label={"Abater de " + nome}>abater</button>
      </div>
      {erro && <p role="alert" className="aviso">{erro}</p>}
    </form>
  );
}

export function Dividas({ modo }: { modo: Modo }) {
  void modo;
  const dados = useDados();
  const { lista, carregando } = useColecao("dividas");
  const { aviso, tentar } = useSalvar();
  const [edit, setEdit] = useState<string | null>(null);
  const [nova, setNova] = useState(false);
  const ds = lista as unknown as (Divida & { id: string })[];
  const total = ds.reduce((a, d) => a + restante(d), 0);
  const validar = (d: Record<string, unknown>) => (n(d.pagas) > n(d.parcelas) ? "As parcelas pagas não podem passar do total" : null);

  return (
    <div className="pat-pilha">
      <Aviso texto={aviso} />
      <div className="grid g3">
        <div className="tile t-rose"><div className="lb">falta pagar<small>soma de todas as dívidas</small></div><div className="pat-pontos" aria-label="Total que falta pagar">{moeda(total)}</div></div>
        <div className="tile t-mint"><div className="lb">parcelas pagas<small>até agora</small></div><div className="pat-pontos">{ds.reduce((a, d) => a + n(d.pagas), 0)}</div></div>
      </div>

      {carregando ? <p className="empty">Carregando…</p> : ds.length === 0 ? <section className="card"><p className="empty">Nenhuma dívida cadastrada. Bom sinal!</p></section> : ds.map((d) => {
        const parcelas = Math.max(0, Math.floor(n(d.parcelas)));
        const pagas = Math.min(parcelas, n(d.pagas));
        if (edit === d.id) return (
          <section key={d.id} className="card"><FormRegistro campos={CAMPOS} inicial={d} botao="Salvar" validar={validar} onCancelar={() => setEdit(null)} onSalvar={async (x) => { await dados.put("dividas", d.id, mesclar(d, CAMPOS, x)); setEdit(null); }} /></section>
        );
        return (
          <section key={d.id} className="card" aria-label={t(d.nome)}>
            <div className="hd">
              <h2 style={{ overflowWrap: "anywhere" }}>{t(d.nome)}</h2>
              <span className="pat-acoes">
                <span className="tag">{moeda(n(d.valor))} × {parcelas}</span>
                <button type="button" className="btn ghost sm" aria-label={"Editar " + t(d.nome)} onClick={() => setEdit(d.id)}>Editar</button>
                <BotaoApagar rotulo={t(d.nome)} onApagar={() => tentar(() => dados.del("dividas", d.id))} />
              </span>
            </div>
            <p className="pat-sub" style={{ marginBottom: 10 }}>Falta pagar <b>{moeda(restante(d))}</b>{t(d.nota) ? " · " + t(d.nota) : ""}. Toque numa parcela quando pagar.</p>
            <div className="pat-parcelas">
              {Array.from({ length: Math.min(parcelas, 60) }, (_, i) => (
                <button key={i} type="button" className="chip" aria-pressed={i < pagas} aria-label={`Parcela ${i + 1} de ${t(d.nome)}`}
                  onClick={() => tentar(() => dados.put("dividas", d.id, definirPagas(d, i + 1 === pagas ? i : i + 1), true))}>
                  {i < pagas ? "✓ " : ""}{i + 1}ª
                </button>
              ))}
            </div>
            <div style={{ marginTop: 12 }}><Abater nome={t(d.nome)} onAbater={(x) => tentar(() => dados.put("dividas", d.id, abater(d, x), true))} /></div>
            <div className="bar" style={{ marginTop: 12 }}><i style={{ width: (parcelas ? (pagas / parcelas) * 100 : 0) + "%" }} /></div>
          </section>
        );
      })}

      <section className="card" aria-labelledby="pat-nova-div">
        <div className="hd"><h2 id="pat-nova-div">Nova <i>dívida</i></h2><button type="button" className="btn sm" aria-expanded={nova} onClick={() => setNova((v) => !v)}>{nova ? "Fechar" : "+ Adicionar"}</button></div>
        {nova && <FormRegistro campos={CAMPOS} botao="Adicionar" validar={validar} onSalvar={async (x) => { await dados.put("dividas", null, { pagas: 0, ...x }); setNova(false); }} />}
      </section>
    </div>
  );
}
