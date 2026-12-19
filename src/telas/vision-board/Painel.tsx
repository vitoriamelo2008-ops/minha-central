"use client";
import { useEffect, useRef, useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { NumeroPix } from "@/components/NumeroPix";
import { diasPara2027, limparTexto } from "@/lib/inicio";
import { validarFoto } from "@/lib/fotos";
import { AREAS, areaValida, rotacaoDe } from "@/lib/visao";
import { useFotos, useReduzir } from "./FotosProvider";
import "./tela.css";

const MAX_TEXTO = 300;
const MAX_LEGENDA = 80;
const msg = (e: unknown) => (e instanceof Error ? e.message : "Não consegui salvar agora");

function Polaroid({ id, asset, area, nota, onApagar, onLegenda }: { id: string; asset: string; area: string; nota: string; onApagar: () => void; onLegenda: (v: string) => void }) {
  const fotos = useFotos();
  const [url, setUrl] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [leg, setLeg] = useState(nota);
  useEffect(() => {
    let vivo = true;
    fotos.urlDe(asset).then((u) => vivo && setUrl(u), () => vivo && setFalhou(true));
    return () => { vivo = false; };
  }, [fotos, asset]);
  return (
    <figure className="vis-polaroid" style={{ rotate: `${rotacaoDe(id)}deg` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- link assinado, não passa pelo otimizador */}
      {url ? <img src={url} alt={nota || `Foto do vision board: ${area}`} loading="lazy" onError={() => setFalhou(true)} /> : <div className="vis-vazio" role={falhou ? "img" : undefined} aria-label={falhou ? "Foto indisponível" : undefined}>{falhou ? "Foto indisponível" : "…"}</div>}
      <figcaption>
        <input type="text" className="vis-leg" aria-label={`Legenda da foto de ${area}`} placeholder={area} maxLength={MAX_LEGENDA} value={leg}
          onChange={(e) => setLeg(e.target.value)} onBlur={() => leg.trim() !== nota && onLegenda(leg.trim())} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
      </figcaption>
      <button type="button" className="vis-rm" aria-label={`Remover foto de ${area}`} onClick={onApagar}>×</button>
    </figure>
  );
}

function ListaTexto({ col, titulo, vazio, rotulo, placeholder, citar }: { col: string; titulo: string; vazio: string; rotulo: string; placeholder: string; citar?: boolean }) {
  const dados = useDados();
  const { lista, carregando } = useColecao(col);
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const itens = [...lista].sort((a, b) => Number(a.criado ?? 0) - Number(b.criado ?? 0));
  async function tentar(fn: () => Promise<unknown>) {
    setAviso("");
    try { await fn(); } catch (e) { setAviso(msg(e)); }
  }
  async function adicionar() {
    const v = limparTexto(texto, MAX_TEXTO);
    if (!v) return;
    await tentar(async () => { await dados.put(col, null, { texto: v, criado: Date.now() }); setTexto(""); });
  }
  return (
    <section className="card">
      <div className="hd"><h2>{titulo}</h2></div>
      <div className="list" aria-live="polite">
        {carregando ? <p className="empty">Carregando…</p> : itens.length === 0 ? <p className="empty">{vazio}</p> : itens.map((v) => (
          <div key={v.id} className="item entra">
            <span className={"grow tx" + (citar ? " vis-frase" : "")}>{citar ? `“${String(v.texto)}”` : String(v.texto)}</span>
            <button type="button" className="ib" aria-label={`Apagar ${String(v.texto)}`} onClick={() => tentar(() => dados.del(col, v.id))}>×</button>
          </div>
        ))}
      </div>
      {aviso && <p role="alert" className="aviso">{aviso}</p>}
      <div className="row" style={{ marginTop: 12 }}>
        <div className="grow">
          <input type="text" className="campo" aria-label={rotulo} placeholder={placeholder} maxLength={MAX_TEXTO} value={texto}
            onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === "Enter" && adicionar()} />
        </div>
        <button type="button" className="ib add" aria-label={`Adicionar: ${rotulo}`} onClick={adicionar}>+</button>
      </div>
    </section>
  );
}

export function Painel() {
  const dados = useDados();
  const fotos = useFotos();
  const reduzir = useReduzir();
  const { lista, carregando } = useColecao("visao");
  const [filtro, setFiltro] = useState<string>("Todas");
  const [area, setArea] = useState<string>(AREAS[0]);
  const [aviso, setAviso] = useState("");
  const [status, setStatus] = useState("");
  const [enviando, setEnviando] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  const mural = lista
    .filter((f) => typeof f.asset === "string" && (filtro === "Todas" || areaValida(f.area) === filtro))
    .sort((a, b) => Number(b.criado ?? 0) - Number(a.criado ?? 0));

  async function subir(arquivos: File[]) {
    if (!arquivos.length) return;
    setAviso(""); setStatus(""); setEnviando(true);
    let ok = 0;
    const erros: string[] = [];
    for (const [i, arq] of arquivos.entries()) {
      try {
        validarFoto(arq);
        setStatus(`Enviando ${i + 1} de ${arquivos.length}…`);
        const pronto = await reduzir(arq);
        const caminho = await fotos.enviar(pronto, arq.name);
        try {
          await dados.put("visao", null, { asset: caminho, area, nota: "", criado: Date.now() + i });
        } catch (e) {
          await fotos.apagar(caminho).catch(() => undefined);
          throw e;
        }
        ok++;
      } catch (e) {
        erros.push(msg(e));
      }
    }
    setEnviando(false);
    setStatus(ok ? `${ok} foto${ok > 1 ? "s" : ""} no mural.` : "");
    if (erros.length) setAviso(erros.length === 1 ? erros[0] : `${erros.length} fotos não subiram. ${erros[0]}`);
    if (entrada.current) entrada.current.value = "";
  }

  async function apagar(id: string, asset: string) {
    setAviso("");
    try {
      await dados.del("visao", id);
      await fotos.apagar(asset).catch(() => undefined); // o registro sai primeiro; sobra de arquivo é só lixo, nunca um card quebrado
    } catch (e) {
      setAviso(msg(e));
    }
  }

  return (
    <div className="vis">
      <div className="grid g2">
        <div className="tile t-rose vis-contagem">
          <div className="lb">rumo a 2027</div>
          <NumeroPix texto={String(diasPara2027()).padStart(3, "0")} className="big" />
          <div className="lb">dias pra 1º de janeiro de 2027</div>
        </div>
        <section className="card">
          <div className="hd"><h2>Suba <i>suas fotos</i></h2></div>
          <p className="sub">Salve as imagens do Pinterest no aparelho e escolha aqui (até 5 MB cada).</p>
          <div className="row" style={{ marginTop: 10 }}>
            <label className="vis-area">Área
              <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Área da foto">
                {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
            <button type="button" className="btn" disabled={enviando} onClick={() => entrada.current?.click()}>{enviando ? "Enviando…" : "Escolher fotos"}</button>
            <input ref={entrada} type="file" accept="image/*" multiple hidden aria-label="Escolher fotos" onChange={(e) => subir([...(e.target.files ?? [])])} />
          </div>
          <p className="sub" aria-live="polite">{status}</p>
          {aviso && <p role="alert" className="aviso">{aviso}</p>}
        </section>
      </div>

      <div className="chips vis-filtro" role="group" aria-label="Filtrar por área">
        {["Todas", ...AREAS].map((a) => (
          <button key={a} type="button" className="chip" aria-pressed={filtro === a} onClick={() => setFiltro(a)}>{a}</button>
        ))}
      </div>

      {carregando ? <p className="empty">Carregando…</p> : mural.length === 0 ? (
        <section className="card"><p className="empty">{lista.length ? "Nenhuma foto nessa área ainda." : "Seu mural está vazio. Suba a primeira foto e vá montando."}</p></section>
      ) : (
        <div className="vis-mural">
          {mural.map((f) => (
            <Polaroid key={f.id} id={f.id} asset={String(f.asset)} area={areaValida(f.area)} nota={String(f.nota ?? "")}
              onApagar={() => apagar(f.id, String(f.asset))} onLegenda={(v) => dados.put("visao", f.id, { nota: v }, true).catch((e) => setAviso(msg(e)))} />
          ))}
        </div>
      )}

      <div className="grid g2">
        <ListaTexto col="filme" titulo="O filme da minha vida" vazio="Escreva as cenas do seu filme." rotulo="Nova cena" placeholder="Uma cena da vida que você quer…" />
        <ListaTexto col="afirmacoes" titulo="Palavras de afirmação" vazio="Nenhuma ainda." rotulo="Nova afirmação" placeholder="Escreva uma frase pra você…" citar />
      </div>
    </div>
  );
}
