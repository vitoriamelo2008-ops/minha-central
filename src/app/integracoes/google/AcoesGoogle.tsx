"use client";
import { useState } from "react";

export function AcoesGoogle() {
  const [sincronizando, setSincronizando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  async function sincronizar() {
    if (sincronizando) return;
    setSincronizando(true); setMensagem("");
    try {
      const r = await fetch("/api/integracoes/google/sincronizar", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro || "Não foi possível sincronizar.");
      setMensagem(j.importados === 1 ? "1 compromisso atualizado." : j.importados + " compromissos atualizados.");
    } catch (e) {
      setMensagem(e instanceof Error ? e.message : "Falha ao sincronizar.");
    } finally { setSincronizando(false); }
  }
  return <div className="grid" style={{ gap: 10 }}>
    <a className="btn" href="/api/integracoes/google/conectar">Conectar Google Agenda</a>
    <button className="btn" type="button" disabled={sincronizando} onClick={sincronizar}>{sincronizando ? "Sincronizando…" : "Sincronizar agora"}</button>
    {mensagem && <p className="sub" role="status">{mensagem}</p>}
  </div>;
}
