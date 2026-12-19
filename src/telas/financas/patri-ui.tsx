"use client";
import { useId, useState, type FormEvent } from "react";
import { parseNumero } from "@/lib/patrimonio";
import "./patri.css";

export type Campo = {
  k: string;
  rotulo: string;
  tipo: "texto" | "num" | "int" | "dia" | "data" | "select";
  opcoes?: { v: string; r: string }[];
  max?: number;
  obrigatorio?: boolean;
  /** Para int: valor mínimo (padrão 1; use 0 para aceitar zero). */
  min?: number;
  largo?: boolean;
  dica?: string;
};

type Valores = Record<string, unknown>;

const comoTexto = (v: unknown): string => (v === undefined || v === null ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v));

/** Converte o que foi digitado em dados limpos, ou devolve a mensagem de erro. */
export function validarCampos(campos: Campo[], texto: Record<string, string>): { data: Valores } | { erro: string } {
  const data: Valores = {};
  for (const c of campos) {
    const bruto = (texto[c.k] ?? "").trim();
    if (!bruto) {
      if (c.obrigatorio) return { erro: `Preencha: ${c.rotulo}` };
      continue;
    }
    if (c.tipo === "texto") data[c.k] = bruto.slice(0, c.max ?? 80);
    else if (c.tipo === "select") data[c.k] = bruto;
    else if (c.tipo === "data") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(bruto)) return { erro: `Data inválida em: ${c.rotulo}` };
      data[c.k] = bruto;
    } else if (c.tipo === "num") {
      const n = parseNumero(bruto);
      if (n === null) return { erro: `Número inválido em: ${c.rotulo}` };
      data[c.k] = Math.round(n * 100) / 100;
    } else {
      const n = parseNumero(bruto);
      const min = c.tipo === "dia" ? 1 : (c.min ?? 1);
      const max = c.tipo === "dia" ? 31 : 600;
      if (n === null || !Number.isInteger(n) || n < min || n > max) return { erro: `${c.rotulo}: use um número inteiro de ${min} a ${max}` };
      data[c.k] = c.tipo === "dia" ? String(n) : n;
    }
  }
  return { data };
}

export function useSalvar() {
  const [aviso, setAviso] = useState("");
  async function tentar(fn: () => Promise<unknown>): Promise<boolean> {
    setAviso("");
    try {
      await fn();
      return true;
    } catch (e) {
      setAviso(e instanceof Error && e.message ? e.message : "Não consegui salvar agora");
      return false;
    }
  }
  return { aviso, tentar };
}

export function Aviso({ texto }: { texto: string }) {
  return texto ? <p role="alert" className="aviso">{texto}</p> : null;
}

/** Formulário de criar/editar: Enter confirma, erros em p[role=alert]. */
export function FormRegistro({
  campos,
  inicial,
  botao,
  onSalvar,
  onCancelar,
  validar,
}: {
  campos: Campo[];
  inicial?: Valores;
  botao: string;
  onSalvar: (data: Valores) => Promise<unknown>;
  onCancelar?: () => void;
  validar?: (data: Valores) => string | null;
}) {
  const uid = useId();
  const [texto, setTexto] = useState<Record<string, string>>(() => Object.fromEntries(campos.map((c) => [c.k, comoTexto(inicial?.[c.k]) || (c.tipo === "select" && c.obrigatorio ? (c.opcoes?.[0]?.v ?? "") : "")])));
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (salvando) return;
    const r = validarCampos(campos, texto);
    if ("erro" in r) return setErro(r.erro);
    const msg = validar?.(r.data);
    if (msg) return setErro(msg);
    setErro("");
    setSalvando(true);
    try {
      await onSalvar(r.data);
      if (!inicial) setTexto(Object.fromEntries(campos.map((c) => [c.k, c.tipo === "select" && c.obrigatorio ? (c.opcoes?.[0]?.v ?? "") : ""])));
    } catch (err) {
      setErro(err instanceof Error && err.message ? err.message : "Não consegui salvar agora");
    }
    setSalvando(false);
  }

  return (
    <form onSubmit={enviar} noValidate>
      <div className="pat-form">
        {campos.map((c) => {
          const id = `${uid}-${c.k}`;
          const props = { id, "aria-label": c.rotulo, value: texto[c.k] ?? "", onChange: (e: { target: { value: string } }) => setTexto((t) => ({ ...t, [c.k]: e.target.value })) };
          return (
            <div key={c.k} className={"pat-campo" + (c.largo ? " pat-largo" : "")}>
              <label className="f" htmlFor={id}>{c.rotulo}{c.obrigatorio ? " *" : ""}</label>
              {c.tipo === "select" ? (
                <select className="campo" {...props}>
                  {!c.obrigatorio && <option value="">—</option>}
                  {c.opcoes?.map((o) => <option key={o.v} value={o.v}>{o.r}</option>)}
                </select>
              ) : (
                <input
                  className="campo"
                  type={c.tipo === "data" ? "date" : "text"}
                  inputMode={c.tipo === "num" ? "decimal" : c.tipo === "int" || c.tipo === "dia" ? "numeric" : undefined}
                  maxLength={c.tipo === "texto" ? (c.max ?? 80) : 20}
                  placeholder={c.dica}
                  {...props}
                />
              )}
            </div>
          );
        })}
      </div>
      {erro && <p role="alert" className="aviso">{erro}</p>}
      <div className="pat-acoes" style={{ marginTop: 12 }}>
        <button type="submit" className="btn" disabled={salvando}>{botao}</button>
        {onCancelar && <button type="button" className="btn ghost" onClick={onCancelar}>Cancelar</button>}
      </div>
    </form>
  );
}

/** Pergunta antes de apagar (evita toque sem querer). */
export function BotaoApagar({ rotulo, onApagar }: { rotulo: string; onApagar: () => void }) {
  const [certeza, setCerteza] = useState(false);
  if (!certeza) return <button type="button" className="ib" aria-label={"Apagar " + rotulo} onClick={() => setCerteza(true)}>×</button>;
  return (
    <span className="pat-acoes">
      <button type="button" className="btn sm" aria-label={"Confirmar apagar " + rotulo} onClick={onApagar}>Apagar mesmo</button>
      <button type="button" className="btn ghost sm" onClick={() => setCerteza(false)}>Não</button>
    </span>
  );
}

/** Dados para salvar uma edição: mantém o que o formulário não mostra e limpa campos opcionais esvaziados. */
export function mesclar(reg: { id: string } & Record<string, unknown>, campos: Campo[], data: Valores): Valores {
  const { id, ...resto } = reg;
  void id;
  for (const c of campos) delete resto[c.k];
  return { ...resto, ...data };
}
