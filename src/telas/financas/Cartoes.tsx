"use client";
import { useState } from "react";
import type { Modo } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import { moeda } from "@/lib/patrimonio";
import { Aviso, BotaoApagar, FormRegistro, mesclar, useSalvar, type Campo } from "./patri-ui";

const CAMPOS_CARTAO: Campo[] = [
  { k: "nome", rotulo: "Nome", tipo: "texto", max: 40, obrigatorio: true, dica: "Ex.: Nubank" },
  { k: "tipo", rotulo: "Tipo", tipo: "select", obrigatorio: true, opcoes: [{ v: "cartao", r: "Cartão" }, { v: "conta", r: "Conta / Pix" }] },
  { k: "limite", rotulo: "Limite (R$)", tipo: "num" },
  { k: "fatura", rotulo: "Fatura ou saldo (R$)", tipo: "num" },
  { k: "venc", rotulo: "Vence dia", tipo: "dia" },
  { k: "nota", rotulo: "Nota", tipo: "texto", max: 160, largo: true },
];
const CAMPOS_PARCELA: Campo[] = [
  { k: "nome", rotulo: "Compra parcelada", tipo: "texto", max: 60, obrigatorio: true, dica: "Ex.: tênis" },
  { k: "valor", rotulo: "Valor da parcela (R$)", tipo: "num", obrigatorio: true },
  { k: "total", rotulo: "Nº de parcelas", tipo: "int", obrigatorio: true },
  { k: "pagas", rotulo: "Já pagas", tipo: "int", min: 0 },
  { k: "cartao", rotulo: "Cartão", tipo: "texto", max: 40 },
];

type Reg = { id: string } & Record<string, unknown>;
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const t = (v: unknown) => (typeof v === "string" ? v : "");

export function Cartoes({ modo }: { modo: Modo }) {
  void modo;
  const dados = useDados();
  const cartoes = useColecao("cartoes");
  const parcelas = useColecao("parcelas");
  const { aviso, tentar } = useSalvar();
  const [editC, setEditC] = useState<string | null>(null);
  const [editP, setEditP] = useState<string | null>(null);
  const [novoC, setNovoC] = useState(false);
  const [novaP, setNovaP] = useState(false);

  const validaPagas = (d: Record<string, unknown>) => (n(d.pagas) > n(d.total) ? "As parcelas pagas não podem passar do total" : null);

  return (
    <div className="pat-pilha">
      <Aviso texto={aviso} />
      <section className="card" aria-labelledby="pat-cartoes">
        <div className="hd">
          <h2 id="pat-cartoes">Meus <i>cartões e contas</i></h2>
          <button type="button" className="btn sm" onClick={() => setNovoC((v) => !v)} aria-expanded={novoC}>{novoC ? "Fechar" : "+ Novo cartão ou conta"}</button>
        </div>
        {novoC && (
          <div style={{ marginBottom: 14 }}>
            <FormRegistro campos={CAMPOS_CARTAO} inicial={undefined} botao="Adicionar" onSalvar={async (d) => { await dados.put("cartoes", null, { limite: 0, fatura: 0, ...d }); setNovoC(false); }} />
          </div>
        )}
        <div className="list" aria-live="polite">
          {cartoes.carregando ? <p className="empty">Carregando…</p> : cartoes.lista.length === 0 ? <p className="empty">Seus cartões aparecem aqui.</p> : cartoes.lista.map((c) => {
            const conta = c.tipo === "conta";
            if (editC === c.id) return (
              <div key={c.id} className="pat-linha">
                <FormRegistro campos={CAMPOS_CARTAO} inicial={c} botao="Salvar" onCancelar={() => setEditC(null)} onSalvar={async (d) => { await dados.put("cartoes", c.id, mesclar(c, CAMPOS_CARTAO, d)); setEditC(null); }} />
              </div>
            );
            return (
              <div key={c.id} className="pat-linha item entra">
                <div className="pat-topo">
                  <span className="pat-nome">{t(c.nome)} <span className="tag">{conta ? "conta / pix" : "cartão"}</span></span>
                  <span className="pat-acoes">
                    <button type="button" className="btn ghost sm" aria-label={"Editar " + t(c.nome)} onClick={() => setEditC(c.id)}>Editar</button>
                    <BotaoApagar rotulo={t(c.nome)} onApagar={() => tentar(() => dados.del("cartoes", c.id))} />
                  </span>
                </div>
                {t(c.nota) && <p className="pat-sub">{t(c.nota)}</p>}
                <p className="pat-sub">
                  {!conta && <>Limite <b>{moeda(n(c.limite))}</b> · </>}
                  {conta ? "Saldo" : "Fatura atual"} <b>{moeda(n(c.fatura))}</b>
                  {!conta && t(c.venc) && <> · vence dia <b>{t(c.venc)}</b></>}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card" aria-labelledby="pat-parcelas">
        <div className="hd">
          <h2 id="pat-parcelas">Compras <i>parceladas</i></h2>
          <button type="button" className="btn sm" onClick={() => setNovaP((v) => !v)} aria-expanded={novaP}>{novaP ? "Fechar" : "+ Nova compra"}</button>
        </div>
        {novaP && (
          <div style={{ marginBottom: 14 }}>
            <FormRegistro campos={CAMPOS_PARCELA} botao="Adicionar" validar={validaPagas} onSalvar={async (d) => { await dados.put("parcelas", null, { pagas: 0, ...d }); setNovaP(false); }} />
          </div>
        )}
        <div className="list" aria-live="polite">
          {parcelas.carregando ? <p className="empty">Carregando…</p> : parcelas.lista.length === 0 ? <p className="empty">Nenhuma compra parcelada cadastrada.</p> : parcelas.lista.map((p: Reg) => {
            const total = Math.max(1, n(p.total));
            const pagas = Math.min(total, n(p.pagas));
            if (editP === p.id) return (
              <div key={p.id} className="pat-linha">
                <FormRegistro campos={CAMPOS_PARCELA} inicial={p} botao="Salvar" validar={validaPagas} onCancelar={() => setEditP(null)} onSalvar={async (d) => { await dados.put("parcelas", p.id, mesclar(p, CAMPOS_PARCELA, d)); setEditP(null); }} />
              </div>
            );
            return (
              <div key={p.id} className="pat-linha item entra">
                <div className="pat-topo">
                  <span className="pat-nome">{t(p.nome)}</span>
                  <span className="pat-acoes">
                    <button type="button" className="btn ghost sm" aria-label={"Marcar mais uma parcela paga de " + t(p.nome)} disabled={pagas >= total} onClick={() => tentar(() => dados.put("parcelas", p.id, { pagas: Math.min(total, pagas + 1) }, true))}>+ paga</button>
                    <button type="button" className="btn ghost sm" aria-label={"Editar " + t(p.nome)} onClick={() => setEditP(p.id)}>Editar</button>
                    <BotaoApagar rotulo={t(p.nome)} onApagar={() => tentar(() => dados.del("parcelas", p.id))} />
                  </span>
                </div>
                <p className="pat-sub">{t(p.cartao) ? t(p.cartao) + " · " : ""}{moeda(n(p.valor))} × {total} · pagas {pagas} de {total}</p>
                <div className="bar" role="progressbar" aria-label={"Parcelas pagas de " + t(p.nome)} aria-valuemin={0} aria-valuemax={total} aria-valuenow={pagas}><i style={{ width: (pagas / total) * 100 + "%" }} /></div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
