"use client";
import { useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { MARCAS, nomeMarca } from "@/lib/digital";
import { limparTexto, ordenarTarefas, type Tarefa } from "@/lib/inicio";
import { BlocoNumeros } from "./Numeros";

function Cliente({ id }: { id: string }) {
  const marca = MARCAS.find((m) => m.id === id)!;
  const dados = useDados();
  const { lista: tarefas, carregando } = useColecao("tarefas");
  const { lista: posts } = useColecao("posts");
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const minhas = ordenarTarefas(tarefas.filter((t) => t.marca === id) as unknown as Tarefa[]);
  const meusPosts = posts.filter((p) => p.marca === id);

  async function tentar(fn: () => Promise<unknown>) {
    setAviso("");
    try { await fn(); } catch (e) { setAviso(e instanceof Error ? e.message : "Não consegui salvar agora"); }
  }
  const add = () => {
    const v = limparTexto(texto, 140);
    if (!v) return;
    return tentar(async () => { await dados.put("tarefas", null, { texto: v, feito: false, criado: Date.now(), marca: id }); setTexto(""); });
  };

  return (
    <div className="grid g2">
      <section className="card">
        <div className="hd"><h2>tarefas <i>{marca.nome}</i></h2></div>
        <div className="list" aria-live="polite">
          {carregando ? <p className="empty">Carregando…</p> : minhas.length === 0 ? <p className="empty">Nenhuma tarefa da {marca.nome}.</p> : minhas.map((t) => (
            <div key={t.id} className={"item" + (t.feito ? " done" : "")}>
              <button type="button" role="checkbox" aria-checked={t.feito} aria-label={"Concluir " + t.texto} className="ck"
                onClick={() => tentar(() => dados.put("tarefas", t.id, { feito: !t.feito }, true))}><span aria-hidden="true">{t.feito ? "✓" : ""}</span></button>
              <span className="grow tx" style={{ overflowWrap: "anywhere" }}>{t.texto}</span>
              <button type="button" className="ib" aria-label={"Apagar " + t.texto} onClick={() => tentar(() => dados.del("tarefas", t.id))}>×</button>
            </div>
          ))}
        </div>
        {aviso && <p role="alert" className="aviso">{aviso}</p>}
        <div className="row" style={{ marginTop: 12 }}>
          <div className="grow"><input type="text" className="campo" placeholder="Nova tarefa da marca…" aria-label={"Nova tarefa " + marca.nome} maxLength={140} value={texto}
            onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} /></div>
          <button type="button" className="ib add" aria-label={"Adicionar tarefa " + marca.nome} onClick={add}>+</button>
        </div>
        <h3 className="dig-hint" style={{ marginTop: 16 }}>Posts da {nomeMarca(id)}</h3>
        <div className="list">
          {meusPosts.length === 0 ? <p className="empty">Nenhum post ainda.</p> : meusPosts.map((p) => (
            <div key={p.id} className="item"><span className="grow tx" style={{ overflowWrap: "anywhere" }}>{String(p.titulo ?? "")}</span><span className="tag">{String(p.status ?? "ideia")}</span></div>
          ))}
        </div>
      </section>
      <BlocoNumeros marca={marca} />
    </div>
  );
}

export function Clientes() {
  const clientes = MARCAS.filter((m) => m.cliente);
  return <div className="grid">{clientes.map((m) => <Cliente key={m.id} id={m.id} />)}</div>;
}
