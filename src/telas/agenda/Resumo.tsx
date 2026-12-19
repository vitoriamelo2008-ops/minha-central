"use client";
import { Adesivo } from "@/components/Adesivo";
import { NumeroPix } from "@/components/NumeroPix";
import { NOMES_TIPO, diasDaSemana, inicioDaSemana, resumoSemana } from "@/lib/agenda";
import { useAgenda, useHoje } from "./comum";

export function Resumo() {
  const hoje = useHoje();
  const { itens } = useAgenda();
  const dias = diasDaSemana(inicioDaSemana(hoje));
  const r = resumoSemana(itens.filter((i) => dias.includes(i.dia)));
  return (
    <div className="grid g3">
      <div className="tile t-butter"><Adesivo nome="estrela" className="stk" /><div className="lb">itens na semana<small>planejados</small></div><NumeroPix texto={String(r.total)} className="big" /></div>
      <div className="tile t-lilac"><Adesivo nome="nuvem" className="stk" /><div className="lb">feitos<small>concluídos</small></div><NumeroPix texto={String(r.feitos)} className="big" /></div>
      <div className="tile t-rose"><Adesivo nome="coracao" className="stk" /><div className="lb">da semana<small>cumprido</small></div><NumeroPix texto={r.pct + "%"} className="big" /></div>
      <section className="card" style={{ gridColumn: "1 / -1" }}>
        <div className="hd"><h2>por <i>tipo</i></h2></div>
        <div className="list">
          {r.porTipo.map((t) => (
            <div key={t.tipo} className="item">
              <b className="grow">{NOMES_TIPO[t.tipo]}</b>
              <span className="tag">{t.feitos} de {t.total} {t.total === 1 ? "item" : "itens"}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
