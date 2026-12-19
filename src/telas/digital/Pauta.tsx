"use client";
import { useRef, useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { FONTES, FORMATOS, MARCAS, MAX_TITULO, ideiaParaPost, nomeMarca, validarIdeia } from "@/lib/digital";

const MAX_NOTA = 4000;

function useTentar() {
  const [aviso, setAviso] = useState("");
  async function tentar(fn: () => Promise<unknown>) {
    setAviso("");
    try { await fn(); } catch (e) { setAviso(e instanceof Error ? e.message : "Não consegui salvar agora"); }
  }
  return { aviso, tentar };
}

function Anotacoes({ fonte, nome }: { fonte: string; nome: string }) {
  const dados = useDados();
  const { lista, carregando } = useColecao("notas");
  const id = "radar-" + fonte;
  const salvo = String(lista.find((n) => n.id === id)?.texto ?? "");
  const [rascunho, setRascunho] = useState<string | null>(null);
  const { aviso, tentar } = useTentar();
  const texto = rascunho ?? salvo;
  return (
    <div>
      <label className="f" htmlFor={"dig-nota-" + fonte}>Minhas anotações de {nome}</label>
      <textarea id={"dig-nota-" + fonte} className="campo dig-nota" maxLength={MAX_NOTA} disabled={carregando} value={texto}
        placeholder="O que você viu em alta por aqui? Sons, formatos, assuntos…" onChange={(e) => setRascunho(e.target.value)} />
      <div className="dig-acts">
        <button type="button" className="btn" disabled={rascunho === null || rascunho === salvo}
          onClick={() => tentar(async () => { await dados.put("notas", id, { texto, em: Date.now() }); setRascunho(null); })}>Salvar anotações</button>
        {rascunho !== null && rascunho !== salvo && <span className="dig-hint">Ainda não salvou.</span>}
      </div>
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
    </div>
  );
}

function Ideias({ filtroFonte }: { filtroFonte?: string }) {
  const dados = useDados();
  const { lista, carregando } = useColecao("ideias");
  const [titulo, setTitulo] = useState("");
  const [gancho, setGancho] = useState("");
  const [marca, setMarca] = useState("mente");
  const [formato, setFormato] = useState("video");
  const { aviso, tentar } = useTentar();
  const ocupado = useRef(false);
  const itens = [...lista]
    .filter((i) => !filtroFonte || i.fonte === filtroFonte)
    .sort((a, b) => Number(b.criado ?? 0) - Number(a.criado ?? 0));

  async function adicionar() {
    const t = validarIdeia(titulo);
    if (!t || ocupado.current) return;
    ocupado.current = true;
    await tentar(async () => {
      await dados.put("ideias", null, { titulo: t, gancho: gancho.trim().slice(0, 200), marca, formato, ...(filtroFonte ? { fonte: filtroFonte } : {}), criado: Date.now() });
      setTitulo(""); setGancho("");
    });
    ocupado.current = false;
  }

  return (
    <div>
      <div className="list" aria-live="polite">
        {carregando ? <p className="empty">Carregando…</p> : itens.length === 0 ? <p className="empty">Nenhuma ideia ainda. Anote a primeira.</p> : itens.map((i) => (
          <div key={i.id} className="item dig-ideia">
            <div className="grow">
              <span className="tx"><b>{String(i.titulo ?? "")}</b></span>
              {Boolean(i.gancho) && <small>{String(i.gancho)}</small>}
              <span className="tag">{nomeMarca(i.marca)}</span>
            </div>
            <button type="button" className="btn sm" aria-label={"Virar post: " + String(i.titulo ?? "")}
              onClick={() => tentar(async () => { const p = ideiaParaPost(i, Date.now()); if (p) await dados.put("posts", null, p); })}>vira post</button>
            <button type="button" className="ib" aria-label={"Apagar ideia " + String(i.titulo ?? "")} onClick={() => tentar(() => dados.del("ideias", i.id))}>×</button>
          </div>
        ))}
      </div>
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
      <form className="dig-form" onSubmit={(e) => { e.preventDefault(); adicionar(); }}>
        <div><label className="f" htmlFor={"dig-it-" + (filtroFonte ?? "m")}>Ideia</label>
          <input id={"dig-it-" + (filtroFonte ?? "m")} type="text" className="campo" maxLength={MAX_TITULO} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: 3 sinais de burnout" /></div>
        <div><label className="f" htmlFor={"dig-ig-" + (filtroFonte ?? "m")}>Gancho (opcional)</label>
          <input id={"dig-ig-" + (filtroFonte ?? "m")} type="text" className="campo" maxLength={200} value={gancho} onChange={(e) => setGancho(e.target.value)} /></div>
        <div><label className="f" htmlFor={"dig-im-" + (filtroFonte ?? "m")}>Marca</label>
          <select id={"dig-im-" + (filtroFonte ?? "m")} value={marca} onChange={(e) => setMarca(e.target.value)}>{MARCAS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></div>
        <div><label className="f" htmlFor={"dig-if-" + (filtroFonte ?? "m")}>Formato</label>
          <select id={"dig-if-" + (filtroFonte ?? "m")} value={formato} onChange={(e) => setFormato(e.target.value)}>{FORMATOS.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></div>
        <button type="submit" className="btn">Guardar ideia</button>
      </form>
    </div>
  );
}

export function Pauta() {
  const [aba, setAba] = useState("tiktok");
  const fonte = FONTES.find((f) => f.id === aba);
  return (
    <section className="card">
      <div className="hd"><h2>pauta <i>de hoje</i></h2></div>
      <div className="note dig-sub"><b>Sem busca automática:</b> anote aqui o que você viu em alta e guarde as ideias. Quando uma ideia merecer, é só tocar em &quot;vira post&quot;.</div>
      <div className="subs inner" role="tablist" aria-label="Fontes da pauta">
        {[...FONTES.map((f) => ({ id: f.id, nome: f.nome })), { id: "minhas", nome: "Minhas ideias" }].map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={aba === f.id} onClick={() => setAba(f.id)}>{f.nome}</button>
        ))}
      </div>
      {fonte ? (
        <div className="grid g2" style={{ marginTop: 14 }}>
          <Anotacoes key={fonte.id} fonte={fonte.id} nome={fonte.nome} />
          <div><h3 className="dig-hint" style={{ marginBottom: 8 }}>Ideias de {fonte.nome}</h3><Ideias key={fonte.id} filtroFonte={fonte.id} /></div>
        </div>
      ) : <div style={{ marginTop: 14 }}><Ideias /></div>}
    </section>
  );
}
