"use client";
import { agoraSP } from "@/lib/inicio";
import { useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { brl, chaveDia, idShopee, parseNumero, totalMes } from "@/lib/digital";

type Campo = { k: "videos" | "cliques" | "comissao"; rot: string };
const CONTAS: { id: string; nome: string; campos: Campo[] }[] = [
  { id: "conta1", nome: "Conta 1", campos: [{ k: "videos", rot: "Vídeos postados" }, { k: "cliques", rot: "Cliques" }, { k: "comissao", rot: "Comissão (R$)" }] },
  { id: "conta2", nome: "Conta 2", campos: [{ k: "videos", rot: "Vídeos postados" }, { k: "cliques", rot: "Cliques" }, { k: "comissao", rot: "Comissão (R$)" }] },
  { id: "grupo", nome: "Grupo de ofertas", campos: [{ k: "videos", rot: "Ofertas postadas" }, { k: "cliques", rot: "Cliques" }, { k: "comissao", rot: "Comissão (R$)" }] },
  { id: "suporte", nome: "Suporte do curso", campos: [{ k: "comissao", rot: "Ganho do dia (R$)" }] },
];

function Conta({ conta }: { conta: (typeof CONTAS)[number] }) {
  const dados = useDados();
  const { lista, carregando } = useColecao("shopee");
  const hoje = agoraSP();
  const dia = chaveDia(hoje);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState("");
  const total = totalMes(lista, conta.id, hoje.getFullYear(), hoje.getMonth() + 1);

  async function salvar() {
    setAviso("");
    const d: Record<string, unknown> = { conta: conta.id, dia };
    for (const c of conta.campos) {
      const v = (vals[c.k] ?? "").trim();
      if (!v) continue;
      const n = parseNumero(v);
      if (n === null) return setAviso(`Confira o campo "${c.rot}".`);
      d[c.k] = c.k === "comissao" ? Math.round(n * 100) / 100 : Math.round(n);
    }
    if (Object.keys(d).length === 2) return setAviso("Preencha ao menos um campo.");
    try { await dados.put("shopee", idShopee(conta.id, dia), d, true); setVals({}); } catch (e) { setAviso(e instanceof Error ? e.message : "Não consegui salvar agora"); }
  }

  return (
    <section className="card">
      <div className="hd"><h2>{conta.nome}</h2></div>
      <div className="dig-total"><span className="dig-big">{carregando ? "…" : brl(total)}</span><span className="dig-hint">total do mês</span></div>
      <form className="dig-form" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
        {conta.campos.map((c) => (
          <div key={c.k}><label className="f" htmlFor={`dig-s-${conta.id}-${c.k}`}>{c.rot} ({conta.nome})</label>
            <input id={`dig-s-${conta.id}-${c.k}`} type="text" inputMode="decimal" className="campo" maxLength={12} value={vals[c.k] ?? ""} onChange={(e) => setVals({ ...vals, [c.k]: e.target.value })} /></div>
        ))}
        <button type="submit" className="btn">Salvar {conta.nome}</button>
      </form>
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
    </section>
  );
}

function Comissoes() {
  const { lista, carregando } = useColecao("shopee");
  const hoje = agoraSP();
  const totais = CONTAS.map((c) => ({ c, t: totalMes(lista, c.id, hoje.getFullYear(), hoje.getMonth() + 1) }));
  const geral = Math.round(totais.reduce((s, x) => s + x.t, 0) * 100) / 100;
  return (
    <section className="card">
      <div className="hd"><h2>comissões <i>do mês</i></h2></div>
      {carregando ? <p className="empty">Carregando…</p> : (
        <div className="list">
          {totais.map(({ c, t }) => <div key={c.id} className="item"><span className="grow tx">{c.nome}</span><b>{brl(t)}</b></div>)}
          <div className="item"><span className="grow tx"><b>Total</b></span><b>{brl(geral)}</b></div>
        </div>
      )}
    </section>
  );
}

export function Shopee({ sub }: { sub?: string }) {
  const [aba, setAba] = useState(sub ?? "conta1");
  const abas = [...CONTAS.map((c) => ({ id: c.id, nome: c.nome })), { id: "comissoes", nome: "Comissões" }];
  const conta = CONTAS.find((c) => c.id === aba);
  return (
    <div>
      <div className="subs inner" role="tablist" aria-label="Shopee">
        {abas.map((a) => <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} onClick={() => setAba(a.id)}>{a.nome}</button>)}
      </div>
      <div style={{ marginTop: 14 }}>{conta ? <Conta key={conta.id} conta={conta} /> : <Comissoes />}</div>
    </div>
  );
}
