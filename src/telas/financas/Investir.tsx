"use client";
import { useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import { jurosCompostos, moeda, parseNumero } from "@/lib/patrimonio";
import { Aviso, BotaoApagar, FormRegistro, mesclar, useSalvar, type Campo } from "./patri-ui";

const CAMPOS: Campo[] = [
  { k: "nome", rotulo: "Onde está", tipo: "texto", max: 100, obrigatorio: true, dica: "Ex.: Tesouro Selic", largo: true },
  { k: "valor", rotulo: "Valor (R$)", tipo: "num", obrigatorio: true },
];
const t = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function Calculadora() {
  const [v, setV] = useState({ inicial: "0", mensal: "100", taxa: "1", tipo: "mes" as "mes" | "ano", meses: "24" });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  const r = jurosCompostos({ inicial: parseNumero(v.inicial) ?? 0, mensal: parseNumero(v.mensal) ?? 0, taxa: parseNumero(v.taxa) ?? 0, tipoTaxa: v.tipo, meses: parseNumero(v.meses) ?? 0 });
  return (
    <section className="card" aria-labelledby="pat-calc">
      <div className="hd"><h2 id="pat-calc">Simulador de <i>juros compostos</i></h2></div>
      <div className="pat-form">
        <div className="pat-campo"><label className="f" htmlFor="pat-ini">Aporte inicial (R$)</label><input id="pat-ini" type="text" className="campo" inputMode="decimal" maxLength={20} value={v.inicial} onChange={set("inicial")} /></div>
        <div className="pat-campo"><label className="f" htmlFor="pat-men">Aporte por mês (R$)</label><input id="pat-men" type="text" className="campo" inputMode="decimal" maxLength={20} value={v.mensal} onChange={set("mensal")} /></div>
        <div className="pat-campo"><label className="f" htmlFor="pat-tx">Taxa (%)</label><input id="pat-tx" type="text" className="campo" inputMode="decimal" maxLength={20} value={v.taxa} onChange={set("taxa")} /></div>
        <div className="pat-campo"><label className="f" htmlFor="pat-tp">A taxa é</label><select id="pat-tp" className="campo" value={v.tipo} onChange={set("tipo")}><option value="mes">ao mês (a.m.)</option><option value="ano">ao ano (a.a.)</option></select></div>
        <div className="pat-campo"><label className="f" htmlFor="pat-ms">Meses</label><input id="pat-ms" type="text" className="campo" inputMode="numeric" maxLength={4} value={v.meses} onChange={set("meses")} /></div>
      </div>
      <div className="pat-resultado" aria-live="polite" data-testid="resultado-juros">
        <p>Você colocaria <b>{moeda(r.investido)}</b> e chegaria a <b>{moeda(r.total)}</b>, sendo <b>{moeda(r.juros)}</b> de juros.</p>
        <p className="pat-sub">Só uma simulação com a taxa que você digitou (aporte no começo de cada mês). Rendimento real varia, tem imposto e não é garantido.</p>
      </div>
    </section>
  );
}

export function Investir({ modo }: { modo: Modo }) {
  void modo;
  const dados = useDados();
  const { lista, carregando } = useColecao("investimentos");
  const { aviso, tentar } = useSalvar();
  const [edit, setEdit] = useState<string | null>(null);
  const [novo, setNovo] = useState(false);

  return (
    <div className="pat-pilha">
      <div className="note"><b>Comecinho do zero. </b>Isto é educação financeira, não recomendação de investimento. Antes de escolher onde colocar, confira condições e taxas na própria instituição.</div>
      <section className="card" aria-labelledby="pat-guia">
        <div className="hd"><h2 id="pat-guia">Começando <i>do zero</i></h2></div>
        <div className="pat-guia">
          <details open><summary>1. Arrume a casa primeiro</summary><p>Dívida cara costuma custar mais juros do que um investimento simples rende. Por isso, olhe as dívidas (aba Dívidas) antes. Sem culpa: dá pra ver o fim.</p></details>
          <details><summary>2. Monte uma reserva de emergência</summary><p>É dinheiro pra imprevistos, não pra render muito. A regra mais comum é guardar de 3 a 6 meses do seu custo de vida, em algo seguro e que dá pra resgatar rápido.</p></details>
          <details><summary>3. Entenda 4 palavras</summary><ul><li>Liquidez: em quanto tempo você consegue tirar o dinheiro.</li><li>Risco: chance de render menos do que o esperado ou perder.</li><li>Renda fixa: regras de rendimento combinadas na hora de aplicar.</li><li>Renda variável: o valor oscila (ações, fundos…).</li></ul></details>
          <details><summary>4. Comece pequeno e repita</summary><p>Um valor fixo por mês, mesmo pequeno, ganha de uma grande quantia que nunca sai do lugar. Escolha o dia do mês, aporte e esqueça.</p></details>
          <details><summary>5. Só depois diversifique</summary><p>Com dívida controlada e reserva pronta, aí sim vale estudar outras opções.</p></details>
        </div>
      </section>
      <div className="grid g2">
        <Calculadora />
        <section className="card" aria-labelledby="pat-meus">
          <div className="hd"><h2 id="pat-meus">Meus <i>investimentos</i></h2><button type="button" className="btn sm" aria-expanded={novo} onClick={() => setNovo((x) => !x)}>{novo ? "Fechar" : "+ Adicionar"}</button></div>
          <Aviso texto={aviso} />
          {novo && <div style={{ marginBottom: 14 }}><FormRegistro campos={CAMPOS} botao="Adicionar" onSalvar={async (d) => { await dados.put("investimentos", null, d); setNovo(false); }} /></div>}
          <div className="list" aria-live="polite">
            {carregando ? <p className="empty">Carregando…</p> : lista.length === 0 ? <p className="empty">Nada investido ainda, e tudo bem: é o ponto de partida.</p> : lista.map((x) => edit === x.id ? (
              <div key={x.id} className="pat-linha"><FormRegistro campos={CAMPOS} inicial={x} botao="Salvar" onCancelar={() => setEdit(null)} onSalvar={async (d) => { await dados.put("investimentos", x.id, mesclar(x, CAMPOS, d)); setEdit(null); }} /></div>
            ) : (
              <div key={x.id} className="pat-linha item entra">
                <div className="pat-topo"><span className="pat-nome">{t(x.nome)}</span><b className="pat-valor">{moeda(n(x.valor))}</b></div>
                <span className="pat-acoes">
                  <button type="button" className="btn ghost sm" aria-label={"Editar " + t(x.nome)} onClick={() => setEdit(x.id)}>Editar</button>
                  <BotaoApagar rotulo={t(x.nome)} onApagar={() => tentar(() => dados.del("investimentos", x.id))} />
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
