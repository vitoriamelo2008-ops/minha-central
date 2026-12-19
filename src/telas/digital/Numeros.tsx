"use client";
import { agoraSP } from "@/lib/inicio";
import { useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { MARCAS, chaveDia, idNumero, parseNumero, sparkline, ultimosDias, type Marca } from "@/lib/digital";

export function Spark({ valores, rotulo }: { valores: (number | null)[]; rotulo: string }) {
  const s = sparkline(valores, 280, 56);
  return (
    <svg className="dig-spark" viewBox="0 0 280 56" preserveAspectRatio="none" role="img" aria-label={rotulo}>
      {s.d && <path d={s.d} vectorEffect="non-scaling-stroke" />}
      {s.pontos.length === 1 && <circle cx={s.pontos[0].x} cy={s.pontos[0].y} r="3.5" />}
    </svg>
  );
}

export function BlocoNumeros({ marca }: { marca: Marca }) {
  const dados = useDados();
  const { lista, carregando } = useColecao("numeros");
  const hoje = agoraSP();
  const dia = chaveDia(hoje);
  const doDia = lista.find((n) => n.id === idNumero(marca.id, dia));
  const [seg, setSeg] = useState("");
  const [vis, setVis] = useState("");
  const [aviso, setAviso] = useState("");
  const dias = ultimosDias(lista, marca.id, "seguidores", 14, hoje);
  const ult = [...dias].reverse().find((d) => d.valor !== null)?.valor ?? null;
  const visDias = ultimosDias(lista, marca.id, "visualizacoes", 14, hoje);
  const idc = "dig-n-" + marca.id;

  async function salvar() {
    setAviso("");
    const dado: Record<string, unknown> = { marca: marca.id, dia };
    if (seg.trim()) { const n = parseNumero(seg); if (n === null) return setAviso("Confira o número de seguidores."); dado.seguidores = Math.round(n); }
    if (vis.trim()) { const n = parseNumero(vis); if (n === null) return setAviso("Confira o número de visualizações."); dado.visualizacoes = Math.round(n); }
    if (dado.seguidores === undefined && dado.visualizacoes === undefined) return setAviso("Preencha ao menos um número.");
    try { await dados.put("numeros", idNumero(marca.id, dia), dado, true); setSeg(""); setVis(""); } catch (e) { setAviso(e instanceof Error ? e.message : "Não consegui salvar agora"); }
  }

  return (
    <div className="card">
      <div className="hd"><h2>{marca.nome} <i>{marca.rede}</i></h2></div>
      {carregando ? <p className="empty">Carregando…</p> : (
        <>
          <div className="dig-total"><span className="dig-big">{ult ?? "—"}</span><span className="dig-hint">seguidores{doDia?.visualizacoes !== undefined ? ` · ${String(doDia.visualizacoes)} visualizações hoje` : ""}</span></div>
          <Spark valores={dias.map((d) => d.valor)} rotulo={`Seguidores de ${marca.nome} nos últimos 14 dias`} />
          <Spark valores={visDias.map((d) => d.valor)} rotulo={`Visualizações de ${marca.nome} nos últimos 14 dias`} />
          {dias.every((d) => d.valor === null) && <p className="dig-hint">Sem números nos últimos 14 dias.</p>}
        </>
      )}
      <form className="dig-form" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
        <div><label className="f" htmlFor={idc + "-s"}>Seguidores hoje ({marca.nome})</label>
          <input id={idc + "-s"} type="text" inputMode="decimal" className="campo" maxLength={12} value={seg} onChange={(e) => setSeg(e.target.value)} placeholder={doDia?.seguidores !== undefined ? String(doDia.seguidores) : ""} /></div>
        <div><label className="f" htmlFor={idc + "-v"}>Visualizações hoje ({marca.nome})</label>
          <input id={idc + "-v"} type="text" inputMode="decimal" className="campo" maxLength={12} value={vis} onChange={(e) => setVis(e.target.value)} /></div>
        <button type="submit" className="btn">Salvar {marca.nome}</button>
      </form>
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
    </div>
  );
}

export function Numeros() {
  return <div className="grid g2">{MARCAS.map((m) => <BlocoNumeros key={m.id} marca={m} />)}</div>;
}
