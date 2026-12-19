"use client";
import { useState } from "react";
import { useColecao, useDados } from "./DadosProvider";
import { limparTexto, ordenarTarefas, type Tarefa } from "@/lib/inicio";

const MAX = 140;

export function Tarefas({ limite }: { limite?: number }) {
  const dados = useDados();
  const { lista, carregando } = useColecao("tarefas");
  const [texto, setTexto] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");

  const tarefas = ordenarTarefas(lista as unknown as Tarefa[]);
  const mostradas = limite ? tarefas.slice(0, limite) : tarefas;

  async function tentar(fn: () => Promise<unknown>) {
    setAviso("");
    try {
      await fn();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não consegui salvar agora");
    }
  }

  async function adicionar() {
    const v = limparTexto(texto, MAX);
    if (!v || salvando) return;
    setSalvando(true);
    await tentar(async () => {
      await dados.put("tarefas", null, { texto: v, feito: false, criado: Date.now() });
      setTexto("");
    });
    setSalvando(false);
  }

  return (
    <div>
      <div className="list" aria-live="polite">
        {carregando ? (
          <p className="empty">Carregando…</p>
        ) : mostradas.length === 0 ? (
          <p className="empty">Nada por aqui. Adicione a primeira tarefa.</p>
        ) : (
          mostradas.map((t) => (
            <div key={t.id} className={"item entra" + (t.feito ? " done" : "")}>
              <button
                type="button"
                role="checkbox"
                aria-checked={t.feito}
                aria-label={"Concluir " + t.texto}
                className="ck"
                onClick={() => tentar(() => dados.put("tarefas", t.id, { feito: !t.feito }, true))}
              >
                <span aria-hidden="true">{t.feito ? "✓" : ""}</span>
              </button>
              <span className="grow tx">{t.texto}</span>
              <button type="button" className="ib" aria-label={"Apagar " + t.texto} onClick={() => tentar(() => dados.del("tarefas", t.id))}>×</button>
            </div>
          ))
        )}
      </div>
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
      <div className="row" style={{ marginTop: 12 }}>
        <div className="grow">
          <input
            type="text"
            className="campo"
            placeholder="Nova tarefa…"
            aria-label="Nova tarefa"
            maxLength={MAX}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && adicionar()}
          />
        </div>
        <button type="button" className="ib add" aria-label="Adicionar tarefa" disabled={salvando} onClick={adicionar}>+</button>
      </div>
    </div>
  );
}
