"use client";
import { useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import { Aviso, BotaoApagar, FormRegistro, mesclar, useSalvar, type Campo } from "./patri-ui";

const CAMPOS: Campo[] = [
  { k: "programa", rotulo: "Programa", tipo: "texto", max: 40, obrigatorio: true, dica: "Ex.: Livelo" },
  { k: "pontos", rotulo: "Pontos", tipo: "num", dica: "Aceita decimais, ex.: 0,37" },
  { k: "validade", rotulo: "Validade", tipo: "data" },
];
const t = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const pontosBR = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(v);

export function Milhas({ modo }: { modo: Modo }) {
  void modo;
  const dados = useDados();
  const { lista, carregando } = useColecao("milhas");
  const { aviso, tentar } = useSalvar();
  const [edit, setEdit] = useState<string | null>(null);
  const [novo, setNovo] = useState(false);

  return (
    <div className="pat-pilha">
      <section className="card" aria-labelledby="pat-pts">
        <div className="hd"><h2 id="pat-pts">Meus <i>pontos</i></h2><button type="button" className="btn sm" aria-expanded={novo} onClick={() => setNovo((x) => !x)}>{novo ? "Fechar" : "+ Novo programa"}</button></div>
        <Aviso texto={aviso} />
        {novo && <div style={{ marginBottom: 14 }}><FormRegistro campos={CAMPOS} botao="Adicionar" onSalvar={async (d) => { await dados.put("milhas", null, { pontos: 0, ...d }); setNovo(false); }} /></div>}
        <div className="grid g3" aria-live="polite">
          {carregando ? <p className="empty">Carregando…</p> : lista.length === 0 ? <p className="empty">Cadastre seus programas.</p> : lista.map((p) => edit === p.id ? (
            <div key={p.id} className="pat-linha"><FormRegistro campos={CAMPOS} inicial={p} botao="Salvar" onCancelar={() => setEdit(null)} onSalvar={async (d) => { await dados.put("milhas", p.id, mesclar(p, CAMPOS, d)); setEdit(null); }} /></div>
          ) : (
            <div key={p.id} className="pat-linha">
              <div className="pat-topo"><span className="pat-nome">{t(p.programa)}</span></div>
              <p className="pat-pontos" aria-label={`${pontosBR(n(p.pontos))} pontos em ${t(p.programa)}`}>{pontosBR(n(p.pontos))}</p>
              <p className="pat-sub">{t(p.validade) ? "validade: " + t(p.validade).split("-").reverse().join("/") : "sem validade anotada"}</p>
              <span className="pat-acoes">
                <button type="button" className="btn ghost sm" aria-label={"Editar " + t(p.programa)} onClick={() => setEdit(p.id)}>Editar</button>
                <BotaoApagar rotulo={t(p.programa)} onApagar={() => tentar(() => dados.del("milhas", p.id))} />
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="card" aria-labelledby="pat-como">
        <div className="hd"><h2 id="pat-como">Como <i>juntar milhas</i></h2></div>
        <div className="pat-guia">
          <details open><summary>Como juntar milhas, em 5 linhas</summary>
            <ul>
              <li>Pontos são uma moeda de programas de fidelidade: você ganha comprando e troca por passagem, produto ou desconto.</li>
              <li>Crie conta grátis na Livelo, Esfera, Smiles e Latam Pass. É só pra ter onde os pontos caírem.</li>
              <li>Pra quem está começando, Livelo e Esfera costumam ser mais úteis: juntam pontos de compras do dia a dia e dá pra transferir pras companhias aéreas quando há bônus.</li>
              <li>Veja se seus cartões e apps já dão pontos ou cashback, e entre pelo portal de compras do programa antes de comprar.</li>
              <li>Não gaste mais só pra pontuar, anote a validade (pontos vencem) e as regras mudam: confira sempre a atual.</li>
            </ul>
          </details>
        </div>
      </section>
    </div>
  );
}
