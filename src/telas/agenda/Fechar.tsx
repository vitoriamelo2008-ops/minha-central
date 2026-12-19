"use client";
import { useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { diasDaSemana, inicioDaSemana, rotuloDia, textoFechamento } from "@/lib/agenda";
import { Aviso, useAgenda, useAviso, useHoje } from "./comum";

type Fechada = { id: string; texto: string; nota?: string; em?: number };

export function Fechar() {
  const dados = useDados();
  const hoje = useHoje();
  const { itens } = useAgenda();
  const passadas = (useColecao("semanas").lista as unknown as Fechada[])
    .filter((s) => typeof s.texto === "string")
    .sort((a, b) => b.id.localeCompare(a.id));
  const { aviso, tentar } = useAviso();
  const [nota, setNota] = useState("");
  const [saida, setSaida] = useState("");
  const [salvando, setSalvando] = useState(false);

  const inicio = inicioDaSemana(hoje);
  const dias = diasDaSemana(inicio);
  const daSemana = itens.filter((i) => dias.includes(i.dia));

  async function fechar() {
    if (salvando) return;
    setSalvando(true);
    const texto = textoFechamento(daSemana, nota);
    const ok = await tentar(() => dados.put("semanas", inicio, { texto, nota: nota.trim().slice(0, 1000), em: Date.now() }));
    setSaida(ok ? texto : "");
    setSalvando(false);
  }

  return (
    <div className="grid g2">
      <section className="card">
        <div className="hd"><h2>fechar <i>a semana</i></h2></div>
        <div className="age-form">
          <label className="age-lb">Seu resumo
            <textarea className="campo" maxLength={1000} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Como foi a semana? O que rolou, o que travou…" />
          </label>
          <p className="sub">Semana de {rotuloDia(inicio)} a {rotuloDia(dias[6])}. O texto é montado só com o que você marcou, sem inventar nada.</p>
          <Aviso texto={aviso} />
          <button type="button" className="btn" disabled={salvando} onClick={fechar}>Fechar a semana</button>
          {saida && <div className="note age-saida" role="status">{saida}</div>}
        </div>
      </section>
      <section className="card">
        <div className="hd"><h2>semanas <i>passadas</i></h2></div>
        {passadas.length === 0 ? <p className="empty">Nada fechado ainda.</p> : passadas.map((s) => (
          <details key={s.id} className="age-passados">
            <summary>Semana de {rotuloDia(s.id)}</summary>
            <p className="age-saida">{s.texto}</p>
          </details>
        ))}
      </section>
    </div>
  );
}
