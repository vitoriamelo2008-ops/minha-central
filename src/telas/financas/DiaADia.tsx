"use client";
import { useRef, useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import {
  CATS_NEGOCIOS, CATS_PESSOAL, CONTAS, MARCAS, filtrarMes, filtrarModo, formatarBRL, hojeISO, chaveMes, montarLancamento,
  nomeCategoria, nomeMes, ordenarRecentes, parseExtratoCSV, removerDuplicadas, somarMes, type Lancamento, type NovoLancamento,
} from "@/lib/lancamentos";
import "./lanc.css";

const MAX_ARQUIVO = 1_000_000;

export function NavMes({ mes, onChange }: { mes: string; onChange: (m: string) => void }) {
  return (
    <div className="lanc-mes">
      <button type="button" className="ib" aria-label="Mês anterior" onClick={() => onChange(somarMes(mes, -1))}>‹</button>
      <strong aria-live="polite">{nomeMes(mes)}</strong>
      <button type="button" className="ib" aria-label="Próximo mês" onClick={() => onChange(somarMes(mes, 1))}>›</button>
    </div>
  );
}

async function lerTexto(f: File): Promise<string> {
  if (typeof f.text === "function") return f.text();
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result ?? ""));
    r.onerror = () => erro(new Error("leitura"));
    r.readAsText(f);
  });
}

export function DiaADia({ modo }: { modo: Modo }) {
  const dados = useDados();
  const { lista, carregando } = useColecao("lancamentos");
  const [mes, setMes] = useState(chaveMes());
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState({ tipo: "saida", valor: "", data: "", cat: "outros", desc: "", conta: CONTAS[0], marca: "" });
  const [previa, setPrevia] = useState<{ linhas: number; ignoradas: number; duplicadas: number; novas: NovoLancamento[] } | null>(null);
  const [msgImport, setMsgImport] = useState("");
  const arquivo = useRef<HTMLInputElement>(null);

  const cats = modo === "pessoal" ? CATS_PESSOAL : CATS_NEGOCIOS;
  const doModo = filtrarModo(lista as unknown as Lancamento[], modo);
  const doMes = ordenarRecentes(filtrarMes(doModo, mes));
  const set = (k: string, v: string) => setF((o) => ({ ...o, [k]: v }));

  async function lancar(e: React.FormEvent) {
    e.preventDefault();
    if (salvando) return;
    const r = montarLancamento({ ...f, data: f.data || hojeISO(), cat: f.cat || "outros", modo, marca: modo === "negocios" ? f.marca : "" });
    if (!r.ok) { setAviso(r.erro); return; }
    setAviso("");
    setSalvando(true);
    try {
      await dados.put("lancamentos", null, r.lanc);
      setF((o) => ({ ...o, valor: "", desc: "" }));
      setMes(r.lanc.data.slice(0, 7));
    } catch {
      setAviso("Não consegui salvar agora");
    }
    setSalvando(false);
  }

  async function apagar(id: string) {
    setAviso("");
    try { await dados.del("lancamentos", id); } catch { setAviso("Não consegui apagar agora"); }
  }

  async function escolherArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setMsgImport("");
    setPrevia(null);
    if (!file) return;
    if (file.size > MAX_ARQUIVO) { setMsgImport("Arquivo grande demais. Use um extrato de até 1 MB."); return; }
    try {
      const { linhas, ignoradas } = parseExtratoCSV(await lerTexto(file), modo);
      if (!linhas.length) { setMsgImport(ignoradas ? `0 linhas, ${ignoradas} ignoradas. Não reconheci o formato (precisa de data, descrição e valor).` : "Arquivo vazio."); return; }
      const { novas, duplicadas } = removerDuplicadas(linhas, doModo);
      setPrevia({ linhas: linhas.length, ignoradas, duplicadas, novas });
    } catch {
      setMsgImport("Não consegui ler esse arquivo");
    }
  }

  async function confirmar() {
    if (!previa || salvando) return;
    setSalvando(true);
    try {
      for (const n of previa.novas) await dados.put("lancamentos", null, n);
      setMsgImport(`Importei ${previa.novas.length} lançamentos. Dê uma olhada e ajuste as categorias.`);
      setPrevia(null);
      if (arquivo.current) arquivo.current.value = "";
    } catch {
      // parte das linhas pode já ter sido gravada: recalcula o que falta para não duplicar numa nova tentativa
      const atuais = filtrarModo(dados.get("lancamentos") as never, modo) as unknown as { data: string; valor: number; desc: string }[];
      const { novas, duplicadas } = removerDuplicadas(previa.novas, atuais);
      setPrevia({ ...previa, novas, duplicadas: previa.duplicadas + duplicadas });
      setMsgImport("Não consegui salvar tudo agora. Toque em Importar para tentar de novo só o que faltou.");
    }
    setSalvando(false);
  }

  function cancelar() {
    setPrevia(null);
    if (arquivo.current) arquivo.current.value = "";
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <NavMes mes={mes} onChange={setMes} />
      <section className="card">
        <div className="hd"><h2>novo <i>lançamento</i></h2></div>
        <form className="form lanc-form" onSubmit={lancar} noValidate>
          <div><label className="f" htmlFor="lanc-tipo">Tipo</label>
            <select id="lanc-tipo" value={f.tipo} onChange={(e) => set("tipo", e.target.value)}><option value="saida">Saída</option><option value="entrada">Entrada</option></select></div>
          <div><label className="f" htmlFor="lanc-valor">Valor</label>
            <input id="lanc-valor" type="text" inputMode="decimal" placeholder="0,00" maxLength={14} value={f.valor} onChange={(e) => set("valor", e.target.value)} /></div>
          <div><label className="f" htmlFor="lanc-data">Data</label>
            <input id="lanc-data" type="date" value={f.data || hojeISO()} onChange={(e) => set("data", e.target.value)} /></div>
          <div><label className="f" htmlFor="lanc-cat">Categoria</label>
            <select id="lanc-cat" value={f.cat} onChange={(e) => set("cat", e.target.value)}>{cats.map((c) => <option key={c} value={c}>{nomeCategoria(c)}</option>)}</select></div>
          {modo === "negocios" && (
            <div><label className="f" htmlFor="lanc-marca">Marca / cliente</label>
              <select id="lanc-marca" value={f.marca} onChange={(e) => set("marca", e.target.value)}><option value="">Nenhuma</option>{MARCAS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></div>
          )}
          <div><label className="f" htmlFor="lanc-conta">Pagou com</label>
            <select id="lanc-conta" value={f.conta} onChange={(e) => set("conta", e.target.value)}>{CONTAS.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="f" htmlFor="lanc-desc">Descrição (opcional)</label>
            <input id="lanc-desc" type="text" maxLength={80} value={f.desc} onChange={(e) => set("desc", e.target.value)} /></div>
          <button type="submit" className="btn" disabled={salvando}>Lançar</button>
        </form>
        {aviso && <p role="alert" className="aviso">{aviso}</p>}
      </section>

      <section className="card">
        <div className="hd"><h2>lançamentos <i>do mês</i></h2></div>
        <div className="list" aria-live="polite">
          {carregando ? <p className="empty">Carregando…</p>
            : doMes.length === 0 ? <p className="empty">Nada lançado neste mês ainda.</p>
            : doMes.map((x) => {
              const nome = (x.desc ? x.cat + " " + x.desc : x.cat) || "lançamento";
              return (
                <div key={x.id} className="item lanc-item">
                  <span className="tag">{x.data.slice(8)}/{x.data.slice(5, 7)}</span>
                  <span className="grow lanc-desc">{nomeCategoria(x.cat)}{x.desc ? " · " + x.desc : ""}
                    <small className="lanc-meta">{[x.conta, MARCAS.find((m) => m.id === x.marca)?.nome].filter(Boolean).join(" · ")}</small></span>
                  <b className={"lanc-val " + (x.tipo === "entrada" ? "ent" : "sai")}>{x.tipo === "entrada" ? "+" : "−"}{formatarBRL(x.valor).replace("-", "")}</b>
                  <button type="button" className="ib" aria-label={"Apagar " + nome} onClick={() => apagar(x.id as string)}>×</button>
                </div>
              );
            })}
        </div>
      </section>

      <section className="card">
        <div className="hd"><h2>importar <i>extrato</i></h2></div>
        <label className="f" htmlFor="lanc-arq">Arquivo CSV do banco (data, descrição, valor)</label>
        <input id="lanc-arq" ref={arquivo} type="file" accept=".csv,.txt,text/csv" onChange={escolherArquivo} />
        <p className="lanc-sub">Só uso data, descrição e valor. CPF, agência, conta e cartão são ignorados e nunca guardados.</p>
        {previa && (
          <div className="lanc-prev" role="status">
            <p><b>{previa.linhas} linhas, {previa.ignoradas} ignoradas</b>{previa.duplicadas ? ` (${previa.duplicadas} já estavam aqui e não entram)` : ""}</p>
            <div className="row">
              <button type="button" className="btn" disabled={salvando || previa.novas.length === 0} onClick={confirmar}>Importar {previa.novas.length}</button>
              <button type="button" className="btn ghost" onClick={cancelar}>Cancelar</button>
            </div>
          </div>
        )}
        {msgImport && <p className="sub" role="status" style={{ marginTop: 10 }}>{msgImport}</p>}
      </section>
    </div>
  );
}
