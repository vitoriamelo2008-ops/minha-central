"use client";
import { useOcupado } from "@/components/useOcupado";
import { agoraSP } from "@/lib/inicio";
import { useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import {
  ATALHOS_RECEBIMENTO, CAT_PATROA, DIAS_SEMANA, MARCAS, chaveMes, descreverFreq, filtrarMes, filtrarModo, formatarBRL, hojeEhDia, hojeISO,
  parseValor, receitaPorMarca, type Lancamento, type Recorrente,
} from "@/lib/lancamentos";
import { NavMes } from "./DiaADia";
import "./lanc.css";

const nomeMarca = (id: string) => (id === "sem" ? "Sem marca" : MARCAS.find((m) => m.id === id)?.nome ?? id);

export function Marcas({ modo }: { modo: Modo }) {
  const dados = useDados();
  const lanc = useColecao("lancamentos");
  const rec = useColecao("recorrentes");
  const [mes, setMes] = useState(chaveMes());
  const [aviso, setAviso] = useState("");
  const [f, setF] = useState({ nome: "", valor: "", freq: "semanal", dia: "6", marca: "" });
  const [valores, setValores] = useState<Record<string, string>>({});

  const doMes = filtrarMes(filtrarModo(lanc.lista as unknown as Lancamento[], modo), mes);
  const porMarca = receitaPorMarca(doMes);
  const total = porMarca.reduce((a, x) => a + Math.round(x.valor * 100), 0) / 100;
  const maximo = Math.max(0.01, ...porMarca.map((x) => x.valor));
  const fixos = filtrarModo(rec.lista as unknown as Recorrente[], modo);
  const hoje = agoraSP();
  const deHoje = fixos.filter((r) => hojeEhDia(r, hoje));
  const set = (k: string, v: string) => setF((o) => ({ ...o, [k]: v }));

  async function tentar(fn: () => Promise<unknown>) {
    setAviso("");
    try { await fn(); } catch { setAviso("Não consegui salvar agora"); }
  }

  function atalho(a: (typeof ATALHOS_RECEBIMENTO)[number]) {
    setF((o) => ({ ...o, nome: a.nome, freq: a.freq ?? o.freq, dia: a.diaSemana !== undefined ? String(a.diaSemana) : o.dia, marca: a.marca ?? o.marca }));
  }

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const nome = f.nome.trim().slice(0, 60);
    if (!nome) { setAviso("Dê um nome para o recebimento."); return; }
    let valor: number | undefined;
    if (f.valor.trim()) {
      const v = parseValor(f.valor);
      if (v === null || v <= 0) { setAviso("Valor inválido. Deixe vazio se muda a cada vez."); return; }
      valor = v;
    }
    const dia = parseInt(f.dia, 10);
    const semanal = f.freq === "semanal";
    if (!Number.isInteger(dia) || (semanal ? dia < 0 || dia > 6 : dia < 1 || dia > 31)) { setAviso("Escolha um dia válido."); return; }
    const r: Omit<Recorrente, "id"> = { nome, freq: semanal ? "semanal" : "mensal", modo, ...(semanal ? { diaSemana: dia } : { diaMes: dia }) };
    if (valor !== undefined) r.valor = valor;
    if (f.marca) r.marca = f.marca;
    await tentar(async () => {
      await dados.put("recorrentes", null, r);
      setF((o) => ({ ...o, nome: "", valor: "" }));
    });
  }

  const { rodar } = useOcupado();
  async function receber(r: Recorrente) {
    const id = r.id as string;
    const v = valores[id] !== undefined ? parseValor(valores[id]) : r.valor ?? null;
    if (v === null || v <= 0) { setAviso("Digite quanto você recebeu, como 150,00."); return; }
    await rodar(() => tentar(async () => {
      await dados.put("lancamentos", null, { tipo: "entrada", valor: v, data: hojeISO(hoje), cat: CAT_PATROA, desc: r.nome.slice(0, 80), conta: "Pix", modo, ...(r.marca ? { marca: r.marca } : {}), criado: Date.now() });
      setValores((o) => ({ ...o, [id]: "" }));
    }));
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      {deHoje.length > 0 && (
        <div className="lanc-lembrete" role="status">
          {deHoje.map((r) => (
            <div key={r.id} className="row">
              <b className="grow lanc-desc">Hoje é dia de receber: {r.nome}</b>
              <input type="text" inputMode="decimal" aria-label={"Valor recebido de " + r.nome} placeholder={r.valor ? String(r.valor).replace(".", ",") : "0,00"} style={{ maxWidth: 130 }}
                value={valores[r.id as string] ?? ""} onChange={(e) => setValores((o) => ({ ...o, [r.id as string]: e.target.value }))} />
              <button type="button" className="btn sm" onClick={() => receber(r)}>Recebi</button>
            </div>
          ))}
        </div>
      )}
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
      <NavMes mes={mes} onChange={setMes} />
      <section className="card">
        <div className="hd"><h2>entradas <i>por marca</i></h2><b>{formatarBRL(total)}</b></div>
        {lanc.carregando ? <p className="empty">Carregando…</p> : porMarca.length === 0 ? <p className="empty">Lance entradas do negócio em &quot;Dia a dia&quot; para ver por marca.</p> : (
          <div className="lanc-barras" role="list" aria-label="Receita por marca">
            {porMarca.map((x) => (
              <div key={x.marca} role="listitem">
                <div className="lanc-barra-topo"><span>{nomeMarca(x.marca)}</span><b>{formatarBRL(x.valor)}</b></div>
                <svg className="lanc-svg" viewBox="0 0 100 4" preserveAspectRatio="none" role="img" aria-label={`${nomeMarca(x.marca)}: ${formatarBRL(x.valor)}`}>
                  <rect className="fundo" x="0" y="0" width="100" height="4" rx="2" />
                  <rect className="valor" x="0" y="0" width={Math.max(2, (x.valor / maximo) * 100)} height="4" rx="2" />
                </svg>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="hd"><h2>recebimentos <i>fixos</i></h2></div>
        <div className="list">
          {rec.carregando ? <p className="empty">Carregando…</p> : fixos.length === 0 ? <p className="empty">Cadastre quem te paga toda semana ou todo mês.</p> : fixos.map((r) => (
            <div key={r.id} className="item lanc-item">
              <span className="grow lanc-desc">{r.nome}
                <small className="lanc-meta">{descreverFreq(r)}{r.valor ? " · " + formatarBRL(r.valor) : ""}{r.marca ? " · " + nomeMarca(r.marca) : ""}</small></span>
              <button type="button" className="ib" aria-label={"Apagar " + r.nome} onClick={() => tentar(() => dados.del("recorrentes", r.id as string))}>×</button>
            </div>
          ))}
        </div>
        <p className="lanc-sub" style={{ marginTop: 14 }}>Atalhos para preencher:</p>
        <div className="lanc-chips">
          {ATALHOS_RECEBIMENTO.map((a) => <button key={a.rotulo} type="button" className="chip" onClick={() => atalho(a)}>{a.rotulo}</button>)}
        </div>
        <form className="form lanc-form" onSubmit={adicionar} noValidate>
          <div><label className="f" htmlFor="rec-nome">Nome</label>
            <input id="rec-nome" type="text" maxLength={60} value={f.nome} onChange={(e) => set("nome", e.target.value)} /></div>
          <div><label className="f" htmlFor="rec-valor">Valor (opcional)</label>
            <input id="rec-valor" type="text" inputMode="decimal" maxLength={14} placeholder="muda a cada vez" value={f.valor} onChange={(e) => set("valor", e.target.value)} /></div>
          <div><label className="f" htmlFor="rec-freq">Com que frequência</label>
            <select id="rec-freq" value={f.freq} onChange={(e) => setF((o) => ({ ...o, freq: e.target.value, dia: e.target.value === "semanal" ? "6" : "5" }))}><option value="semanal">Toda semana</option><option value="mensal">Todo mês</option></select></div>
          <div><label className="f" htmlFor="rec-dia">{f.freq === "semanal" ? "Dia da semana" : "Dia do mês"}</label>
            {f.freq === "semanal" ? (
              <select id="rec-dia" value={f.dia} onChange={(e) => set("dia", e.target.value)}>{DIAS_SEMANA.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
            ) : (
              <input id="rec-dia" type="number" min={1} max={31} value={f.dia} onChange={(e) => set("dia", e.target.value)} />
            )}</div>
          <div><label className="f" htmlFor="rec-marca">Marca / cliente</label>
            <select id="rec-marca" value={f.marca} onChange={(e) => set("marca", e.target.value)}><option value="">Nenhuma</option>{MARCAS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></div>
          <button type="submit" className="btn">Cadastrar</button>
        </form>
      </section>
    </div>
  );
}
