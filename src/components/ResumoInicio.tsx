"use client";
import Link from "next/link";
import { Adesivo } from "./Adesivo";
import { NumeroPix } from "./NumeroPix";
import { Tarefas } from "./Tarefas";
import { useColecao } from "./DadosProvider";
import { abertas, diasPara2027, fraseDoDia, type Tarefa } from "@/lib/inicio";

export function ResumoInicio() {
  const { lista } = useColecao("tarefas");
  const n = abertas(lista as unknown as Tarefa[]);
  const hoje = new Date();
  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="grid g4">
        <Link href="/inicio?aba=tarefas" className="tile t-butter" prefetch={false}><Adesivo nome="margarida" className="stk" /><div className="lb">tarefas abertas<small>toque pra ver</small></div><NumeroPix texto={String(n)} className="big" /></Link>
        <div className="tile t-lilac"><Adesivo nome="livro" className="stk" /><div className="lb">ofensiva de leitura<small>em breve</small></div><NumeroPix texto="0" className="big" /></div>
        <div className="tile t-rose"><Adesivo nome="laco" className="stk" /><div className="lb">rumo a 2027<small>dias que faltam</small></div><NumeroPix texto={String(diasPara2027(hoje))} className="big" /></div>
        <div className="tile t-mint"><Adesivo nome="lua" className="stk" /><div className="lb">precisa de você<small>{n === 0 ? "tudo em dia" : "tarefas abertas"}</small></div><NumeroPix texto={String(n)} className="big" /></div>
      </div>
      <div className="grid g2">
        <section className="card"><div className="hd"><h2>precisa <i>de você</i></h2></div><Tarefas limite={5} /></section>
        <section className="card"><div className="hd"><h2>pra <i>hoje</i></h2></div><p style={{ font: "italic 400 22px/1.2 var(--serif)" }}>“{fraseDoDia(hoje)}”</p></section>
      </div>
    </div>
  );
}
