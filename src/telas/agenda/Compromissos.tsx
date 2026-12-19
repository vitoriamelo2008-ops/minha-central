"use client";
import { useState } from "react";
import { useDados } from "@/components/DadosProvider";
import { rotuloDia, separarEventos, validarEvento, TEXTO_MAX, type Evento } from "@/lib/agenda";
import { Aviso, useAgenda, useAviso, useHoje } from "./comum";

export function Compromissos() {
  const dados = useDados();
  const hoje = useHoje();
  const { eventos, carregando } = useAgenda();
  const { aviso, setAviso, tentar } = useAviso();
  const [texto, setTexto] = useState("");
  const [dia, setDia] = useState(hoje);
  const [hora, setHora] = useState("");
  const [salvando, setSalvando] = useState(false);
  const { proximos, passados } = separarEventos(eventos, hoje);

  async function adicionar() {
    if (salvando) return;
    const r = validarEvento({ texto, dia, hora });
    if (!r.ok) return setAviso(r.erro);
    setSalvando(true);
    const ok = await tentar(() => dados.put("eventos", null, r.evento));
    if (ok) { setTexto(""); setHora(""); }
    setSalvando(false);
  }

  const linha = (e: Evento) => (
    <div key={e.id} className="item entra">
      <span className="tag">{rotuloDia(e.dia)}</span>
      <span className="grow age-tx">{e.hora ? e.hora + " · " : ""}{e.texto}</span>
      <button type="button" className="ib" aria-label={"Apagar " + e.texto} onClick={() => tentar(() => dados.del("eventos", e.id))}>×</button>
    </div>
  );

  return (
    <div className="grid g2">
      <section className="card">
        <div className="hd"><h2>seus <i>compromissos</i></h2></div>
        <div className="list" aria-live="polite">
          {carregando ? <p className="empty">Carregando…</p> : proximos.length === 0 ? <p className="empty">Nenhum compromisso pela frente.</p> : proximos.map(linha)}
        </div>
        {passados.length > 0 && (
          <details className="age-passados">
            <summary>Passados ({passados.length})</summary>
            <div className="list">{passados.map(linha)}</div>
          </details>
        )}
      </section>
      <section className="card">
        <div className="hd"><h2>novo <i>compromisso</i></h2></div>
        <div className="age-form" onKeyDown={(e) => e.key === "Enter" && adicionar()}>
          <label className="age-lb">O quê
            <input type="text" className="campo" maxLength={TEXTO_MAX} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: dentista" />
          </label>
          <label className="age-lb">Dia
            <input type="date" className="campo" value={dia} onChange={(e) => setDia(e.target.value)} />
          </label>
          <label className="age-lb">Hora (opcional)
            <input type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} />
          </label>
          <Aviso texto={aviso} />
          <button type="button" className="btn" disabled={salvando} onClick={adicionar}>Adicionar</button>
        </div>
      </section>
    </div>
  );
}
