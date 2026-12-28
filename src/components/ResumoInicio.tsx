"use client";
import Link from "next/link";
import { Adesivo } from "./Adesivo";
import { NumeroPix } from "./NumeroPix";
import { Tarefas } from "./Tarefas";
import { useColecao } from "./DadosProvider";
import { abertas, diasPara2027, fraseDoDia, type Tarefa } from "@/lib/inicio";
import { configLeitura, hojeSP, ofensiva, type Leitura } from "@/lib/leituras";
import { fraseDaVic } from "@/lib/visao";

type Compromisso = { id: string; texto: string; dia: string; hora?: string; origem?: string };

function dataCurta(dia: string) {
  const [ano, mes, diaMes] = dia.split("-");
  return diaMes && mes ? `${diaMes}/${mes}` : dia;
}

export function ResumoInicio() {
  const { lista } = useColecao("tarefas");
  const n = abertas(lista as unknown as Tarefa[]);
  const { lista: leituras } = useColecao("leituras");
  const { lista: notas } = useColecao("notas");
  const { lista: afirmacoes } = useColecao("afirmacoes");
  const { lista: registrosEventos, carregando: carregandoEventos } = useColecao("eventos");
  const meta = configLeitura(notas.find((x) => x.id === "leitura")).metaDia;
  const seguidos = ofensiva(leituras as unknown as Leitura[], meta, hojeSP()).atual;
  const frase = fraseDaVic(afirmacoes as unknown as { texto: string }[], new Date()) ?? fraseDoDia(new Date());
  const hoje = new Date();
  const hojeTexto = hojeSP();
  const proximos = (registrosEventos as unknown as Compromisso[])
    .filter((evento) => typeof evento.texto === "string" && typeof evento.dia === "string" && evento.dia >= hojeTexto)
    .sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora ?? "").localeCompare(b.hora ?? ""))
    .slice(0, 5);

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="grid g4">
        <Link href="/inicio?aba=tarefas" className="tile t-butter" prefetch={false}><Adesivo nome="margarida" className="stk" /><div className="lb">tarefas abertas<small>toque pra ver</small></div><NumeroPix texto={String(n)} className="big" /></Link>
        <div className="tile t-lilac"><Adesivo nome="livro" className="stk" /><div className="lb">ofensiva de leitura<small>dias seguidos</small></div><NumeroPix texto={String(seguidos)} className="big" /></div>
        <div className="tile t-rose"><Adesivo nome="laco" className="stk" /><div className="lb">rumo a 2027<small>dias que faltam</small></div><NumeroPix texto={String(diasPara2027(hoje))} className="big" /></div>
        <div className="tile t-mint"><Adesivo nome="lua" className="stk" /><div className="lb">precisa de você<small>{n === 0 ? "tudo em dia" : "tarefas abertas"}</small></div><NumeroPix texto={String(n)} className="big" /></div>
      </div>
      <div className="grid g2">
        <section className="card"><div className="hd"><h2>precisa <i>de você</i></h2></div><Tarefas limite={5} /></section>
        <section className="card"><div className="hd"><h2>pra <i>hoje</i></h2></div><p style={{ font: "italic 400 22px/1.2 var(--serif)" }}>“{frase}”</p></section>
      </div>
      <section className="card">
        <div className="hd">
          <h2>próximos <i>compromissos</i></h2>
          <Link href="/agenda?aba=compromissos" className="btn ghost sm" prefetch={false}>ver agenda</Link>
        </div>
        <div className="list" aria-live="polite" aria-busy={carregandoEventos}>
          {carregandoEventos ? <p className="empty">Carregando compromissos…</p> :
            proximos.length === 0 ? <p className="empty">Nenhum compromisso próximo. Seus eventos do Google aparecem aqui depois de sincronizar.</p> :
            proximos.map((evento) => (
              <div key={evento.id} className="item">
                <span className="tag">{dataCurta(evento.dia)}</span>
                <span className="grow age-tx">{evento.hora ? evento.hora + " · " : ""}{evento.texto}</span>
                {evento.origem === "google_calendar" && <span className="tag">Google</span>}
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
