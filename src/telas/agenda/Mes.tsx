"use client";
import { useState } from "react";
import { useDados } from "@/components/DadosProvider";
import { DIAS_CURTOS, gradeDoMes, ordenarEventos, rotuloDia, validarEvento, TEXTO_MAX } from "@/lib/agenda";
import { Aviso, useAgenda, useAviso, useHoje } from "./comum";

const nomeMes = (ano: number, mes: number) =>
  new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(ano, mes, 1)));

export function Mes() {
  const dados = useDados();
  const hoje = useHoje();
  const { eventos, itens, carregando } = useAgenda();
  const { aviso, setAviso, tentar } = useAviso();
  const [ano, setAno] = useState(Number(hoje.slice(0, 4)));
  const [mes, setMes] = useState(Number(hoje.slice(5, 7)) - 1);
  const [sel, setSel] = useState(hoje);
  const [texto, setTexto] = useState("");
  const [hora, setHora] = useState("");

  function mover(delta: number) {
    const d = new Date(Date.UTC(ano, mes + delta, 1));
    setAno(d.getUTCFullYear());
    setMes(d.getUTCMonth());
  }
  const nome = nomeMes(ano, mes);
  const grade = gradeDoMes(ano, mes);
  const evDia = ordenarEventos(eventos.filter((e) => e.dia === sel));
  const itDia = itens.filter((i) => i.dia === sel);

  async function adicionar() {
    const r = validarEvento({ texto, dia: sel, hora });
    if (!r.ok) return setAviso(r.erro);
    if (await tentar(() => dados.put("eventos", null, r.evento))) { setTexto(""); setHora(""); }
  }

  return (
    <div className="age-mes">
      <section className="card">
        <div className="hd">
          <h2>{nome}</h2>
          <div className="row">
            <button type="button" className="ib" aria-label="Mês anterior" onClick={() => mover(-1)}>‹</button>
            <button type="button" className="ib" aria-label="Próximo mês" onClick={() => mover(1)}>›</button>
          </div>
        </div>
        <div className="age-cal" aria-busy={carregando}>
          {DIAS_CURTOS.map((d) => <span key={d} className="age-calh">{d}</span>)}
          {grade.map((dia, i) => {
            if (!dia) return <span key={"v" + i} />;
            const ne = eventos.filter((e) => e.dia === dia).length;
            const ni = itens.filter((x) => x.dia === dia).length;
            const num = Number(dia.slice(8));
            const partes = [ne && `${ne} compromisso${ne > 1 ? "s" : ""}`, ni && `${ni} ite${ni > 1 ? "ns" : "m"}`].filter(Boolean).join(", ");
            return (
              <button key={dia} type="button" aria-pressed={dia === sel} className={dia === hoje ? "age-hoje" : ""}
                aria-label={`${num} de ${nome}${partes ? ": " + partes : ""}`} onClick={() => setSel(dia)}>
                <span>{num}</span>
                {(ne > 0 || ni > 0) && (
                  <span className="age-dots" aria-hidden="true">
                    {ne > 0 && <i className="age-dot ev" />}
                    {ni > 0 && <i className="age-dot it" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
      <section className="card">
        <div className="hd"><h2>dia <i>{rotuloDia(sel)}</i></h2></div>
        <div className="list" aria-live="polite">
          {evDia.map((e) => (
            <div key={e.id} className="item">
              <span className="grow age-tx">{e.hora ? e.hora + " · " : ""}{e.texto}</span>
              <button type="button" className="ib" aria-label={"Apagar " + e.texto} onClick={() => tentar(() => dados.del("eventos", e.id))}>×</button>
            </div>
          ))}
          {itDia.map((i) => (
            <div key={i.id} className="item">
              <span className="tag">{i.tipo}</span>
              <span className="grow age-tx">{i.texto}</span>
            </div>
          ))}
          {evDia.length + itDia.length === 0 && <p className="empty">Dia livre.</p>}
        </div>
        <div className="row" style={{ marginTop: 12 }} onKeyDown={(e) => e.key === "Enter" && adicionar()}>
          <div className="grow">
            <input type="text" className="campo" aria-label="Novo compromisso neste dia" placeholder="Novo compromisso neste dia" maxLength={TEXTO_MAX} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <input type="time" className="campo age-hora" aria-label="Hora" value={hora} onChange={(e) => setHora(e.target.value)} />
          <button type="button" className="ib add" aria-label="Adicionar compromisso" onClick={adicionar}>+</button>
        </div>
        <Aviso texto={aviso} />
      </section>
    </div>
  );
}
