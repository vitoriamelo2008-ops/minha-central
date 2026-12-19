"use client";
import { useRef, useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import {
  DIAS_CURTOS, candidatos, diasDaSemana, inicioDaSemana, limparTexto, ordenarEventos, podeEncaixar, rotuloDia, somarDias, TEXTO_MAX,
  type Candidato,
} from "@/lib/agenda";
import { Aviso, useAgenda, useAviso, useHoje } from "./comum";

function Anotar({ dia, nome, onAdd }: { dia: string; nome: string; onAdd: (dia: string, texto: string) => Promise<boolean> }) {
  const [v, setV] = useState("");
  return (
    <input type="text" className="campo age-anotar" placeholder="+ anotar" aria-label={"Anotar em " + nome} maxLength={TEXTO_MAX}
      value={v} onChange={(e) => setV(e.target.value)}
      onKeyDown={async (e) => { if (e.key === "Enter" && (await onAdd(dia, v))) setV(""); }} />
  );
}

export function Semana() {
  const dados = useDados();
  const hoje = useHoje();
  const { eventos, itens, carregando } = useAgenda();
  const tarefas = useColecao("tarefas").lista;
  const posts = useColecao("posts").lista;
  const { aviso, tentar } = useAviso();
  const [inicio, setInicio] = useState(() => inicioDaSemana(hoje));
  const [pick, setPick] = useState<Candidato | null>(null);
  const colocando = useRef(new Set<string>());

  const dias = diasDaSemana(inicio);
  const pool = candidatos(tarefas, posts, itens);

  async function colocar(dia: string) {
    if (!pick || colocando.current.has(pick.ref) || !podeEncaixar(pick.ref, itens)) return;
    colocando.current.add(pick.ref);
    const c = pick;
    const ok = await tentar(() => dados.put("semana", null, { dia, texto: c.texto, tipo: c.tipo, ref: c.ref, feito: false, criado: Date.now() }));
    colocando.current.delete(c.ref);
    if (ok) setPick(null);
  }
  async function anotar(dia: string, texto: string): Promise<boolean> {
    const t = limparTexto(texto);
    if (!t) return false;
    return tentar(() => dados.put("semana", null, { dia, texto: t, tipo: "outro", feito: false, criado: Date.now() }));
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="row age-nav">
        <button type="button" className="ib" aria-label="Semana anterior" onClick={() => setInicio(somarDias(inicio, -7))}>‹</button>
        <b className="grow age-titulo" aria-live="polite">{rotuloDia(inicio)} a {rotuloDia(somarDias(inicio, 6))}</b>
        <button type="button" className="btn ghost sm" onClick={() => setInicio(inicioDaSemana(hoje))}>Hoje</button>
        <button type="button" className="ib" aria-label="Próxima semana" onClick={() => setInicio(somarDias(inicio, 7))}>›</button>
      </div>
      <Aviso texto={aviso} />
      <div className="age-week" aria-busy={carregando}>
        {dias.map((dia, i) => {
          const its = itens.filter((x) => x.dia === dia).sort((a, b) => (a.criado ?? 0) - (b.criado ?? 0));
          const evs = ordenarEventos(eventos.filter((e) => e.dia === dia));
          return (
            <section key={dia} className={"age-day" + (dia === hoje ? " hoje" : "")} aria-label={DIAS_CURTOS[i] + " " + rotuloDia(dia)}>
              <h3>{DIAS_CURTOS[i]}<span>{rotuloDia(dia)}</span></h3>
              {evs.map((e) => <div key={e.id} className="age-ev">{e.hora ? e.hora + " " : ""}{e.texto}</div>)}
              {its.map((x) => (
                <div key={x.id} className={"age-item" + (x.feito ? " done" : "")}>
                  <button type="button" role="checkbox" aria-checked={!!x.feito} aria-label={"Concluir " + x.texto} className="ck"
                    onClick={() => tentar(() => dados.put("semana", x.id, { feito: !x.feito }, true))}>
                    <span aria-hidden="true">{x.feito ? "✓" : ""}</span>
                  </button>
                  <span className="grow age-tx">{x.texto}</span>
                  <button type="button" className="ib" aria-label={"Tirar do dia " + x.texto} onClick={() => tentar(() => dados.del("semana", x.id))}>×</button>
                </div>
              ))}
              {pick && <button type="button" className="age-place" aria-label={`Colocar aqui em ${DIAS_CURTOS[i]} ${rotuloDia(dia)}`} onClick={() => colocar(dia)}>colocar aqui</button>}
              <Anotar dia={dia} nome={DIAS_CURTOS[i] + " " + rotuloDia(dia)} onAdd={anotar} />
            </section>
          );
        })}
      </div>
      <section className="card">
        <div className="hd"><h2>pra <i>encaixar</i></h2></div>
        <p className="sub age-sub">{pick ? "Agora toque em “colocar aqui” no dia." : "Toque num item e depois no dia."}</p>
        <div className="list">
          {pool.length === 0 ? <p className="empty">Nada sobrando — tudo já está na semana.</p> : pool.map((c) => (
            <button key={c.ref} type="button" className="item age-pool" aria-pressed={pick?.ref === c.ref} onClick={() => setPick(pick?.ref === c.ref ? null : c)}>
              <span className="tag">{c.tipo}</span><span className="grow age-tx">{c.texto}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
