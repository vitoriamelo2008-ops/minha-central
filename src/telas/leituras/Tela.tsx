"use client";
import { useOcupado } from "@/components/useOcupado";
import { useState, type CSSProperties } from "react";
import type { PropsTela } from "@/telas/tipos";
import { useColecao, useDados } from "@/components/DadosProvider";
import { Adesivo } from "@/components/Adesivo";
import { NumeroPix } from "@/components/NumeroPix";
import {
  STATUS_LIVRO, capaValida, configLeitura, desfazerPaginas, hojeSP, inicialCapa, lerPaginas, livrosLidosNoAno,
  matizCapa, ofensiva, percentual, registrarPaginas, type Leitura, type Livro,
} from "@/lib/leituras";
import "./tela.css";

const ERRO = "Não consegui salvar agora";
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

function Capa({ livro, w = 64, h = 92 }: { livro: Livro; w?: number; h?: number }) {
  const [falhou, setFalhou] = useState(false);
  const url = capaValida(livro.capa);
  const estilo = { "--w": `${w}px`, "--h": `${h}px`, "--matiz": matizCapa(livro.titulo) } as CSSProperties;
  if (url && !falhou) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="lei-capa" src={url} alt={`Capa de ${livro.titulo}`} style={estilo} referrerPolicy="no-referrer" loading="lazy" onError={() => setFalhou(true)} />;
  }
  return <span className="lei-capa lei-letra" style={estilo} role="img" aria-label={`Capa de ${livro.titulo}`}>{inicialCapa(livro.titulo)}</span>;
}

export function Tela({ modo }: PropsTela) {
  void modo;
  const dados = useDados();
  const { lista: rawLivros, carregando: c1 } = useColecao("livros");
  const { lista: rawLeituras, carregando: c2 } = useColecao("leituras");
  const { lista: rawNotas } = useColecao("notas");
  const livros = rawLivros as unknown as Livro[];
  const leituras = rawLeituras as unknown as (Leitura & { id: string })[];
  const cfg = configLeitura(rawNotas.find((n) => n.id === "leitura"));
  const hoje = hojeSP();
  const o = ofensiva(leituras, cfg.metaDia, hoje);
  const ano = livrosLidosNoAno(livros, Number(hoje.slice(0, 4)));

  const [aviso, setAviso] = useState("");
  const [msg, setMsg] = useState("");
  const [livroSel, setLivroSel] = useState("");
  const [pag, setPag] = useState("");
  const [novo, setNovo] = useState({ titulo: "", autor: "", paginas: "", tipo: "lazer", status: "quero", capa: "" });
  const [metaD, setMetaD] = useState("");
  const [metaA, setMetaA] = useState("");

  async function tentar(fn: () => Promise<unknown>) {
    setAviso("");
    try {
      await fn();
    } catch (e) {
      setAviso(e instanceof Error && e.message ? e.message : ERRO);
    }
  }

  const lendo = livros.filter((l) => l.status === "lendo");
  const escolhido = lendo.some((l) => l.id === livroSel) ? livroSel : (lendo[0]?.id ?? "");

  const { rodar } = useOcupado();
  async function registrar() {
    const n = lerPaginas(pag);
    if (!escolhido) return setAviso("Escolha um livro que você está lendo");
    if (n === null) return setAviso("Digite quantas páginas você leu (um número maior que zero)");
    const livro = dados.byId("livros", escolhido) as unknown as Livro | undefined;
    if (!livro) return setAviso(ERRO);
    const r = registrarPaginas(livro, n, hoje);
    if (!r) return setAviso("Esse livro já está completo");
    await rodar(() => tentar(async () => {
      await dados.put("leituras", null, { dia: hoje, livro: escolhido, paginas: r.paginas, criado: Date.now() });
      await dados.put("livros", escolhido, r.patch, true);
      setPag("");
      setMsg(r.terminou ? `Terminou "${livro.titulo}"! 🎉` : `${r.paginas} páginas registradas`);
    }));
  }

  async function apagarRegistro(reg: Leitura & { id: string }) {
    await rodar(() => tentar(async () => {
      const livro = reg.livro ? (dados.byId("livros", reg.livro) as unknown as Livro | undefined) : undefined;
      await dados.del("leituras", reg.id);
      if (livro) await dados.put("livros", livro.id, desfazerPaginas(livro, num(reg.paginas)), true);
    }));
  }

  async function adicionar() {
    const titulo = novo.titulo.trim().slice(0, 120);
    if (!titulo) return setAviso("Escreva o título do livro");
    const total = novo.paginas.trim() ? lerPaginas(novo.paginas) : 0;
    if (total === null) return setAviso("Número de páginas inválido");
    const capa = novo.capa.trim() ? capaValida(novo.capa) : "";
    if (capa === null) return setAviso("O link da capa precisa começar com https://");
    await tentar(async () => {
      await dados.put("livros", null, {
        titulo, autor: novo.autor.trim().slice(0, 80), paginas: total, lidas: 0, tipo: novo.tipo, status: novo.status,
        ...(capa ? { capa } : {}), inicio: novo.status === "lendo" ? hoje : "", criado: Date.now(),
      });
      setNovo({ titulo: "", autor: "", paginas: "", tipo: "lazer", status: "quero", capa: "" });
    });
  }

  async function salvarMetas() {
    const d = metaD.trim() ? lerPaginas(metaD) : cfg.metaDia;
    const a = metaA.trim() ? lerPaginas(metaA) : cfg.metaAno;
    if (d === null || a === null) return setAviso("As metas precisam ser números maiores que zero");
    await tentar(async () => {
      await dados.put("notas", "leitura", { metaDia: d, metaAno: a }, true);
      setMetaD("");
      setMetaA("");
    });
  }

  const mudar = (id: string, patch: Record<string, unknown>) => tentar(() => dados.put("livros", id, patch, true));
  const enter = (fn: () => void) => (e: React.KeyboardEvent) => e.key === "Enter" && fn();
  const semana = [6, 5, 4, 3, 2, 1, 0].map((i) => {
    const d = new Date(`${hoje}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - i);
    return d.toISOString().slice(0, 10);
  });
  const porDia: Record<string, number> = {};
  for (const l of leituras) porDia[l.dia] = (porDia[l.dia] ?? 0) + Math.max(0, num(l.paginas));
  const recentes = [...leituras].sort((a, b) => num(b.criado) - num(a.criado)).slice(0, 8);
  const titulo = (id?: string) => livros.find((l) => l.id === id)?.titulo ?? "livro apagado";

  if (c1 || c2) return <section className="card"><div className="hd"><h2>minhas <i>leituras</i></h2></div><p className="empty">Carregando…</p></section>;

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="lei-topo">
        <div className="tile t-butter"><Adesivo nome="chama" className="stk" /><div className="lb">{o.atual === 1 ? "dia seguido" : "dias seguidos"}<small>{o.hojeOk ? "meta de hoje batida, a chama segue acesa!" : o.atual ? "leia hoje pra não perder a ofensiva" : "leia hoje pra começar a sua"}</small></div><NumeroPix texto={String(o.atual)} className="big" /></div>
        <div className="tile t-lilac"><Adesivo nome="estrela" className="stk" /><div className="lb">páginas hoje<small>meta do dia: {cfg.metaDia}</small></div><NumeroPix texto={`${o.hoje}/${cfg.metaDia}`} className="big" /></div>
        <div className="tile t-rose"><Adesivo nome="coracao" className="stk" /><div className="lb">livros no ano<small>meta do ano: {cfg.metaAno}</small></div><NumeroPix texto={`${ano}/${cfg.metaAno}`} className="big" /></div>
      </div>

      {aviso && <p role="alert" className="aviso">{aviso}</p>}

      <div className="grid g2">
        <section className="card">
          <div className="hd"><h2>registrar <i>leitura</i></h2></div>
          <div className="bar lei-barra" role="progressbar" aria-label="Páginas de hoje" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percentual(o.hoje, cfg.metaDia))}><i style={{ width: `${percentual(o.hoje, cfg.metaDia)}%` }} /></div>
          <p className="sub" style={{ marginBottom: 12 }}>Hoje: {o.hoje} de {cfg.metaDia} páginas</p>
          <div className="lei-form">
            <div>
              <label className="f" htmlFor="lei-livro">Livro</label>
              <select id="lei-livro" value={escolhido} onChange={(e) => setLivroSel(e.target.value)} disabled={lendo.length === 0}>
                {lendo.length ? lendo.map((l) => <option key={l.id} value={l.id}>{l.titulo}</option>) : <option value="">Cadastre um livro como “Lendo”</option>}
              </select>
            </div>
            <div>
              <label className="f" htmlFor="lei-pag">Páginas</label>
              <input id="lei-pag" type="text" inputMode="numeric" placeholder="Páginas lidas" maxLength={6} value={pag} onChange={(e) => setPag(e.target.value)} onKeyDown={enter(registrar)} />
            </div>
            <button type="button" className="btn" onClick={registrar}>Registrei</button>
          </div>
          {msg && <p className="sub" role="status" style={{ marginTop: 8 }}>{msg}</p>}
        </section>

        <section className="card">
          <div className="hd"><h2>sua <i>semana</i></h2></div>
          <div className="lei-semana">
            {semana.map((d) => {
              const v = porDia[d] ?? 0;
              const ok = v >= cfg.metaDia;
              return <div key={d} className={"lei-dia" + (ok ? " ok" : "") + (d === hoje ? " hoje" : "")} aria-label={`${d.split("-").reverse().join("/")}: ${ok ? "meta batida" : "sem meta"}`}>{ok ? "✓" : v || ""}</div>;
            })}
          </div>
          <p className="sub" style={{ textAlign: "center", marginTop: 10 }}>Dia conta quando você lê pelo menos {cfg.metaDia} páginas. Recorde: {o.recorde} {o.recorde === 1 ? "dia" : "dias"}.</p>
        </section>
      </div>

      <section className="card">
        <div className="hd"><h2>minha <i>estante</i></h2></div>
        {livros.length === 0 ? <p className="empty">Sua estante está vazia. Adicione o primeiro livro abaixo.</p> : (
          <div className="lei-estante">
            {livros.map((l) => (
              <div key={l.id} className="lei-livro"><Capa livro={l} /><span className="lei-nome">{l.titulo}</span></div>
            ))}
          </div>
        )}
      </section>

      <div className="lei-cols">
        {STATUS_LIVRO.map(([id, nome]) => {
          const col = livros.filter((l) => (l.status ?? "quero") === id);
          return (
            <section key={id} className="card lei-col" aria-label={nome}>
              <h3>{nome}<span className="tag">{col.length}</span></h3>
              {col.length === 0 && <p className="sub">vazio</p>}
              {col.map((l) => (
                <div key={l.id} className="lei-cartao">
                  <div className="row">
                    <Capa livro={l} w={44} h={64} />
                    <div className="grow">
                      <div className="lei-titulo">{l.titulo}</div>
                      {l.autor ? <p className="sub lei-item">{l.autor}</p> : null}
                      <span className="tag">{l.tipo === "faculdade" ? "faculdade" : "lazer"}</span>{" "}
                      {l.fim ? <span className="tag ok">fim {l.fim.split("-").reverse().slice(0, 2).join("/")}</span> : null}
                    </div>
                  </div>
                  {id === "lendo" && (
                    <div>
                      <div className="bar"><i style={{ width: `${percentual(num(l.lidas), num(l.paginas))}%` }} /></div>
                      <p className="sub">{num(l.lidas)}{num(l.paginas) ? ` de ${num(l.paginas)}` : ""} páginas</p>
                    </div>
                  )}
                  {id === "lido" && (
                    <div className="lei-acoes" role="group" aria-label={`Nota de ${l.titulo}`}>
                      {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className="ib lei-estrela" aria-pressed={num(l.nota) >= n} aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`} onClick={() => mudar(l.id, { nota: n })}>★</button>)}
                    </div>
                  )}
                  <div className="lei-acoes">
                    {id !== "lendo" && <button type="button" className="btn sm" onClick={() => mudar(l.id, { status: "lendo", inicio: hoje, fim: "" })}>começar</button>}
                    {id === "lendo" && <button type="button" className="btn sm" onClick={() => mudar(l.id, { status: "lido", fim: hoje, lidas: num(l.paginas) || num(l.lidas) })}>terminei</button>}
                    {id === "lendo" && <button type="button" className="btn ghost sm" onClick={() => mudar(l.id, { status: "quero" })}>pausar</button>}
                    <button type="button" className="ib" aria-label={`Apagar ${l.titulo}`} onClick={() => tentar(() => dados.del("livros", l.id))}>×</button>
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </div>

      <div className="grid g2">
        <section className="card">
          <div className="hd"><h2>novo <i>livro</i></h2></div>
          <div className="lei-form">
            <div><label className="f" htmlFor="lei-t">Título</label><input id="lei-t" type="text" maxLength={120} value={novo.titulo} onChange={(e) => setNovo({ ...novo, titulo: e.target.value })} onKeyDown={enter(adicionar)} /></div>
            <div><label className="f" htmlFor="lei-a">Autor</label><input id="lei-a" type="text" maxLength={80} value={novo.autor} onChange={(e) => setNovo({ ...novo, autor: e.target.value })} onKeyDown={enter(adicionar)} /></div>
            <div><label className="f" htmlFor="lei-p">Nº de páginas</label><input id="lei-p" type="text" inputMode="numeric" maxLength={6} value={novo.paginas} onChange={(e) => setNovo({ ...novo, paginas: e.target.value })} onKeyDown={enter(adicionar)} /></div>
            <div><label className="f" htmlFor="lei-tp">Tipo</label><select id="lei-tp" value={novo.tipo} onChange={(e) => setNovo({ ...novo, tipo: e.target.value })}><option value="lazer">Lazer</option><option value="faculdade">Faculdade</option></select></div>
            <div><label className="f" htmlFor="lei-s">Situação</label><select id="lei-s" value={novo.status} onChange={(e) => setNovo({ ...novo, status: e.target.value })}>{STATUS_LIVRO.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>
            <div><label className="f" htmlFor="lei-c">Link da capa (opcional)</label><input id="lei-c" type="text" inputMode="url" maxLength={500} placeholder="https://..." value={novo.capa} onChange={(e) => setNovo({ ...novo, capa: e.target.value })} onKeyDown={enter(adicionar)} /></div>
            <button type="button" className="btn" onClick={adicionar}>Adicionar</button>
          </div>
        </section>

        <section className="card">
          <div className="hd"><h2>minhas <i>metas</i></h2></div>
          <div className="lei-meta">
            <div className="grow"><label className="f" htmlFor="lei-md">Páginas por dia (conta pra ofensiva)</label><input id="lei-md" type="text" inputMode="numeric" maxLength={5} placeholder={String(cfg.metaDia)} value={metaD} onChange={(e) => setMetaD(e.target.value)} onKeyDown={enter(salvarMetas)} /></div>
            <div className="grow"><label className="f" htmlFor="lei-ma">Livros lidos no ano</label><input id="lei-ma" type="text" inputMode="numeric" maxLength={5} placeholder={String(cfg.metaAno)} value={metaA} onChange={(e) => setMetaA(e.target.value)} onKeyDown={enter(salvarMetas)} /></div>
            <button type="button" className="btn" onClick={salvarMetas}>Salvar metas</button>
          </div>
          <div className="hd" style={{ marginTop: 16 }}><h2>últimos <i>registros</i></h2></div>
          <div className="list">
            {recentes.length === 0 ? <p className="empty">Nenhuma leitura registrada ainda.</p> : recentes.map((r) => (
              <div key={r.id} className="item">
                <span className="grow tx lei-item">{r.dia.split("-").reverse().slice(0, 2).join("/")} · {titulo(r.livro)} · {num(r.paginas)} pág.</span>
                <button type="button" className="ib" aria-label={`Apagar registro de ${num(r.paginas)} páginas de ${titulo(r.livro)} em ${r.dia.split("-").reverse().join("/")}`} onClick={() => apagarRegistro(r)}>×</button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
