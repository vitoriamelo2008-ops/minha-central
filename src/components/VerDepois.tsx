"use client";
import { useState } from "react";
import { useColecao, useDados } from "./DadosProvider";
import { limparTexto } from "@/lib/inicio";

const MAX = 500;

export function VerDepois() {
  const dados = useDados();
  const { lista, carregando } = useColecao("verdepois");
  const [texto, setTexto] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");

  const itens = [...lista].sort((a, b) => Number(b.criado ?? 0) - Number(a.criado ?? 0));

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
      await dados.put("verdepois", null, { texto: v, criado: Date.now() });
      setTexto("");
    });
    setSalvando(false);
  }

  return (
    <div>
      <div className="list" aria-live="polite">
        {carregando ? (
          <p className="empty">Carregando…</p>
        ) : itens.length === 0 ? (
          <p className="empty">Guarde aqui o que você não quer perder.</p>
        ) : (
          itens.map((v) => (
            <div key={v.id} className="item entra">
              <span className="grow tx">{String(v.texto)}</span>
              <button type="button" className="ib" aria-label={"Apagar " + String(v.texto)} onClick={() => tentar(() => dados.del("verdepois", v.id))}>×</button>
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
            placeholder="Link ou ideia pra ver depois"
            aria-label="Pra ver depois"
            maxLength={MAX}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && adicionar()}
          />
        </div>
        <button type="button" className="ib add" aria-label="Adicionar" disabled={salvando} onClick={adicionar}>+</button>
      </div>
    </div>
  );
}
