"use client";
import { useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { STATUS, avancar, voltar, nomeMarca, validarIdeia, MARCAS, FORMATOS, MAX_TITULO } from "@/lib/digital";

const NOMES: Record<string, string> = { ideia: "💡 Ideia", roteiro: "✍️ Roteiro", gravado: "🎬 Gravado", postado: "✅ Postado" };
const MAX_TEXTO = 5000;

export function NovoPost() {
  const dados = useDados();
  const { lista, carregando } = useColecao("posts");
  const [titulo, setTitulo] = useState("");
  const [marca, setMarca] = useState("mente");
  const [formato, setFormato] = useState("video");
  const [aviso, setAviso] = useState("");
  const [edit, setEdit] = useState<Record<string, string>>({});

  async function tentar(fn: () => Promise<unknown>) {
    setAviso("");
    try { await fn(); } catch (e) { setAviso(e instanceof Error ? e.message : "Não consegui salvar agora"); }
  }
  const criar = () => {
    const t = validarIdeia(titulo);
    if (!t) return;
    return tentar(async () => { await dados.put("posts", null, { marca, titulo: t, formato, status: "ideia", texto: "", criado: Date.now() }); setTitulo(""); });
  };

  return (
    <section className="card">
      <div className="hd"><h2>novo <i>post</i></h2>
        <span><button type="button" className="btn ghost sm" disabled aria-describedby="dig-soon">Gerar com a Claude</button> <span id="dig-soon" className="dig-soon">em breve</span></span></div>
      <form className="dig-form" onSubmit={(e) => { e.preventDefault(); criar(); }}>
        <div><label className="f" htmlFor="dig-np-t">Tema do post</label>
          <input id="dig-np-t" type="text" className="campo" maxLength={MAX_TITULO} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></div>
        <div><label className="f" htmlFor="dig-np-m">Marca</label>
          <select id="dig-np-m" value={marca} onChange={(e) => setMarca(e.target.value)}>{MARCAS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></div>
        <div><label className="f" htmlFor="dig-np-f">Formato</label>
          <select id="dig-np-f" value={formato} onChange={(e) => setFormato(e.target.value)}>{FORMATOS.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></div>
        <button type="submit" className="btn">Criar post</button>
      </form>
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
      {carregando ? <p className="empty">Carregando…</p> : (
        <div className="kb" style={{ marginTop: 16 }}>
          {STATUS.map((s) => {
            const col = lista.filter((p) => (STATUS as readonly string[]).includes(String(p.status)) ? p.status === s : s === "ideia").sort((a, b) => Number(a.criado ?? 0) - Number(b.criado ?? 0));
            return (
              <div key={s} className="col" role="group" aria-label={NOMES[s]}>
                <h3>{NOMES[s]} <span className="tag">{col.length}</span></h3>
                {col.length === 0 && <p className="dig-hint">Vazio</p>}
                {col.map((p) => {
                  const st = String(p.status ?? "ideia");
                  const texto = edit[p.id] ?? String(p.texto ?? "");
                  const titu = String(p.titulo ?? "");
                  return (
                    <div key={p.id} className="dig-card">
                      <b>{titu}</b>
                      <span className="tag">{nomeMarca(p.marca)}</span>
                      {(s === "roteiro" || s === "gravado" || s === "ideia") && (
                        <>
                          <label className="f" htmlFor={"dig-tx-" + p.id} style={{ marginTop: 8 }}>Roteiro de {titu}</label>
                          <textarea id={"dig-tx-" + p.id} maxLength={MAX_TEXTO} value={texto} onChange={(e) => setEdit({ ...edit, [p.id]: e.target.value })} />
                          {edit[p.id] !== undefined && edit[p.id] !== String(p.texto ?? "") && (
                            <button type="button" className="btn sm" style={{ marginTop: 6 }} onClick={() => tentar(async () => { await dados.put("posts", p.id, { texto }, true); setEdit((e) => { const r = { ...e }; delete r[p.id]; return r; }); })}>Salvar roteiro</button>
                          )}
                        </>
                      )}
                      {s === "postado" && Boolean(p.texto) && <p className="dig-hint">{String(p.texto)}</p>}
                      <div className="dig-acts">
                        <button type="button" className="btn ghost sm" disabled={st === "ideia"} aria-label={"Voltar " + titu} onClick={() => tentar(() => dados.put("posts", p.id, { status: voltar(st) }, true))}>← voltar</button>
                        <button type="button" className="btn sm" disabled={st === "postado"} aria-label={"Avançar " + titu} onClick={() => tentar(() => dados.put("posts", p.id, { status: avancar(st) }, true))}>avançar →</button>
                        <button type="button" className="ib" aria-label={"Apagar post " + titu} onClick={() => tentar(() => dados.del("posts", p.id))}>×</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
