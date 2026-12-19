"use client";
import { useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao } from "@/components/DadosProvider";
import { chaveMes, filtrarMes, filtrarModo, formatarBRL, nomeCategoria, ordenarRecentes, porCategoria, totais, type Lancamento } from "@/lib/lancamentos";
import { NavMes } from "./DiaADia";
import { Semente } from "./Semente";
import "./lanc.css";

export function Geral({ modo }: { modo: Modo }) {
  const { lista, carregando } = useColecao("lancamentos");
  const [mes, setMes] = useState(chaveMes());
  const doMes = filtrarMes(filtrarModo(lista as unknown as Lancamento[], modo), mes);
  const t = totais(doMes);
  const cats = porCategoria(doMes);
  const maximo = Math.max(0.01, ...cats.map((c) => c.valor));
  const ultimos = ordenarRecentes(doMes).slice(0, 8);

  return (
    <div className="grid" style={{ gap: 16 }}>
      <Semente />
      <NavMes mes={mes} onChange={setMes} />
      <div className="grid g3">
        <div className="tile t-butter"><div className="lb">entrou no mês</div><div className="lanc-tile-num">{formatarBRL(t.entradas)}</div><small>sem transferências</small></div>
        <div className="tile t-lilac"><div className="lb">saiu no mês</div><div className="lanc-tile-num">{formatarBRL(t.saidas)}</div><small>sem transferências</small></div>
        <div className={"tile " + (t.saldo >= 0 ? "t-mint" : "t-rose")}><div className="lb">sobrou</div><div className="lanc-tile-num">{formatarBRL(t.saldo)}</div><small>entrou menos saiu</small></div>
      </div>
      <div className="grid g2">
        <section className="card">
          <div className="hd"><h2>pra onde <i>foi</i></h2></div>
          {carregando ? <p className="empty">Carregando…</p> : cats.length === 0 ? <p className="empty">Sem gastos lançados neste mês ainda.</p> : (
            <div className="lanc-barras" role="list" aria-label="Gastos por categoria">
              {cats.map((c) => (
                <div key={c.cat} role="listitem">
                  <div className="lanc-barra-topo"><span>{nomeCategoria(c.cat)}</span><b>{formatarBRL(c.valor)}</b></div>
                  <svg className="lanc-svg" viewBox="0 0 100 4" preserveAspectRatio="none" role="img" aria-label={`${nomeCategoria(c.cat)}: ${formatarBRL(c.valor)}`}>
                    <rect className="fundo" x="0" y="0" width="100" height="4" rx="2" />
                    <rect className="valor" x="0" y="0" width={Math.max(2, (c.valor / maximo) * 100)} height="4" rx="2" />
                  </svg>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="card">
          <div className="hd"><h2>últimos <i>lançamentos</i></h2></div>
          <div className="list">
            {ultimos.length === 0 ? <p className="empty">Nada lançado neste mês ainda.</p> : ultimos.map((x) => (
              <div key={x.id} className="item lanc-item">
                <span className="tag">{x.data.slice(8)}/{x.data.slice(5, 7)}</span>
                <span className="grow lanc-desc">{nomeCategoria(x.cat)}{x.desc ? " · " + x.desc : ""}</span>
                <b className={"lanc-val " + (x.tipo === "entrada" ? "ent" : "sai")}>{x.tipo === "entrada" ? "+" : "−"}{formatarBRL(x.valor).replace("-", "")}</b>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
