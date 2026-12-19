/** Lógica pura das finanças (lançamentos, extrato CSV, recebimentos fixos). Dinheiro: sempre somado em centavos. */

export type Modo = "pessoal" | "negocios";
export type Lancamento = {
  id?: string;
  tipo: "entrada" | "saida";
  valor: number;
  data: string; // YYYY-MM-DD
  cat: string;
  desc: string;
  conta: string;
  modo: Modo;
  marca?: string;
  criado: number;
};
export type NovoLancamento = Omit<Lancamento, "id">;

export const CAT_TRANSFERENCIA = "transferencia";
export const CAT_PATROA = "cliente/patroa";
export const CATS_PESSOAL = ["mercado", "comida fora", "transporte", "casa", "saúde", "estudos", "lazer", "assinaturas", "roupas", "presentes", "dívida", "investimento", CAT_PATROA, CAT_TRANSFERENCIA, "outros"];
export const CATS_NEGOCIOS = [CAT_PATROA, "vendas", "ferramentas", "impostos", "anúncios", CAT_TRANSFERENCIA, "outros"];
export const MARCAS = [
  { id: "mvic", nome: "Mvic" },
  { id: "shopee1", nome: "Shopee conta 1" },
  { id: "shopee2", nome: "Shopee conta 2" },
  { id: "prisma", nome: "Prisma" },
  { id: "mente", nome: "Mente em Cena" },
];
export const CONTAS = ["Pix", "Cartão", "Dinheiro", "Outro"];

export const ehTransferencia = (cat: string) => {
  const c = String(cat ?? "").trim().toLowerCase();
  return c === "transferencia" || c === "transferência";
};
export const nomeCategoria = (cat: string) => (ehTransferencia(cat) ? "transferência" : cat);

/* ---------- valores ---------- */

/** "1.234,56" → 1234.56; "12,5" → 12.5; "abc" → null. Aceita "R$" e sinal. */
export function parseValor(entrada: string): number | null {
  let s = String(entrada ?? "").replace(/R\$/gi, "").replace(/\s/g, "");
  if (!s) return null;
  let neg = false;
  if (/^[-−]/.test(s)) { neg = true; s = s.slice(1); }
  else if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.startsWith("+")) s = s.slice(1);
  if (s.endsWith("-")) { neg = true; s = s.slice(0, -1); }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  let norm: string;
  if (s.includes(",")) {
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(s)) return null;
    norm = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    norm = s.replace(/\./g, "");
  } else if (/^\d+(\.\d{1,2})?$/.test(s)) {
    norm = s;
  } else return null;
  const centavos = Math.round(parseFloat(norm) * 100);
  if (!Number.isFinite(centavos) || centavos > 99_999_999_999) return null;
  return (neg ? -centavos : centavos) / 100;
}

export const paraCentavos = (v: number) => Math.round(v * 100);
export const deCentavos = (c: number) => c / 100;

export function formatarBRL(v: number): string {
  const c = Math.abs(paraCentavos(v));
  const inteiro = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const cent = String(c % 100).padStart(2, "0");
  return (v < 0 && c > 0 ? "-" : "") + "R$ " + inteiro + "," + cent;
}

/* ---------- datas ---------- */

import { agoraSP } from "@/lib/inicio";
const pad = (n: number) => String(n).padStart(2, "0");
export const hojeISO = (d: Date = agoraSP()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const chaveMes = (d: Date = agoraSP()) => hojeISO(d).slice(0, 7);

export function dataValida(iso: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return false;
  const [a, me, di] = [+m[1], +m[2], +m[3]];
  const d = new Date(a, me - 1, di);
  return d.getFullYear() === a && d.getMonth() === me - 1 && d.getDate() === di;
}

/** dd/mm/aaaa ou aaaa-mm-dd → aaaa-mm-dd (ou null). */
export function parseData(s: string): string | null {
  const t = String(s ?? "").trim();
  let iso: string | null = null;
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s.*)?$/.exec(t);
  if (m) iso = `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  else if ((m = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/.exec(t))) iso = `${m[1]}-${m[2]}-${m[3]}`;
  return iso && dataValida(iso) ? iso : null;
}

/** Soma `delta` meses a "YYYY-MM" (virada de ano incluída). */
export function somarMes(chave: string, delta: number): string {
  const [a, m] = chave.split("-").map(Number);
  const idx = a * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}
const NOMES_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const nomeMes = (chave: string) => `${NOMES_MES[Number(chave.slice(5, 7)) - 1]} de ${chave.slice(0, 4)}`;

/* ---------- filtros e totais ---------- */

export const filtrarModo = <T extends { modo?: string }>(l: T[], modo: Modo) => l.filter((x) => (x.modo || "pessoal") === modo);
export const filtrarMes = <T extends { data?: unknown }>(l: T[], chave: string) => l.filter((x) => String(x.data ?? "").startsWith(chave + "-"));

export function totais(l: Pick<Lancamento, "tipo" | "valor" | "cat">[]) {
  let e = 0, s = 0;
  for (const x of l) {
    if (ehTransferencia(x.cat)) continue;
    const c = paraCentavos(Number(x.valor) || 0);
    if (x.tipo === "entrada") e += c; else s += c;
  }
  return { entradas: deCentavos(e), saidas: deCentavos(s), saldo: deCentavos(e - s) };
}

/** Saídas por categoria (sem transferência), maior primeiro. */
export function porCategoria(l: Pick<Lancamento, "tipo" | "valor" | "cat">[]): { cat: string; valor: number }[] {
  const m = new Map<string, number>();
  for (const x of l) {
    if (x.tipo === "entrada" || ehTransferencia(x.cat)) continue;
    m.set(x.cat, (m.get(x.cat) ?? 0) + paraCentavos(Number(x.valor) || 0));
  }
  return [...m].map(([cat, c]) => ({ cat, valor: deCentavos(c) })).sort((a, b) => b.valor - a.valor);
}

/** Receita (entradas, sem transferência) por marca; sem marca vai em "sem". */
export function receitaPorMarca(l: (Pick<Lancamento, "tipo" | "valor" | "cat"> & { marca?: string })[]) {
  const m = new Map<string, number>();
  for (const x of l) {
    if (x.tipo !== "entrada" || ehTransferencia(x.cat)) continue;
    const k = x.marca || "sem";
    m.set(k, (m.get(k) ?? 0) + paraCentavos(Number(x.valor) || 0));
  }
  return [...m].map(([marca, c]) => ({ marca, valor: deCentavos(c) })).sort((a, b) => b.valor - a.valor);
}

export const ordenarRecentes = <T extends { data?: unknown; criado?: unknown }>(l: T[]) =>
  [...l].sort((a, b) => (String(b.data) + String(Number(b.criado) || 0).padStart(15, "0")).localeCompare(String(a.data) + String(Number(a.criado) || 0).padStart(15, "0")));

/* ---------- formulário ---------- */

export function montarLancamento(f: { tipo: string; valor: string; data: string; cat: string; desc: string; conta: string; modo: Modo; marca?: string }, agora = Date.now()):
  { ok: true; lanc: NovoLancamento } | { ok: false; erro: string } {
  const v = parseValor(f.valor);
  if (v === null || v <= 0) return { ok: false, erro: "Digite um valor maior que zero, como 12,50." };
  const data = f.data || hojeISO();
  if (!dataValida(data)) return { ok: false, erro: "Essa data não existe." };
  const lanc: NovoLancamento = {
    tipo: f.tipo === "entrada" ? "entrada" : "saida",
    valor: v,
    data,
    cat: String(f.cat || "outros").slice(0, 40),
    desc: String(f.desc ?? "").trim().slice(0, 80),
    conta: String(f.conta || "").slice(0, 40),
    modo: f.modo,
    criado: agora,
  };
  if (f.marca) lanc.marca = f.marca;
  return { ok: true, lanc };
}

/* ---------- extrato CSV ---------- */

const SENSIVEL = /cpf|cnpj|ag[eê]ncia|\bag\b|conta|cart[aã]o|\bcard\b|n[uú]mero|\bnum\b|documento|\bdoc\b|saldo|banco|titular|favorecido|ident/i;
const COL_DATA = /^(data|date|dt)\b|data (da )?(transa|lan|mov|compra)/i;
const COL_VALOR = /valor|quantia|amount|\bvlr\b/i;
const COL_DESC = /descri|hist[oó]rico|lan[cç]amento|memo|estabelecimento|detalhe|identifica|title|t[ií]tulo/i;

function dividir(linha: string, sep: string): string[] {
  const out: string[] = [];
  let atual = "", aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (aspas) {
      if (ch === '"') { if (linha[i + 1] === '"') { atual += '"'; i++; } else aspas = false; }
      else atual += ch;
    } else if (ch === '"') aspas = true;
    else if (ch === sep) { out.push(atual); atual = ""; }
    else atual += ch;
  }
  out.push(atual);
  return out.map((c) => c.trim());
}

/** Tira de um texto qualquer coisa que pareça CPF, número de conta/cartão ou sequência longa de dígitos. */
export function limparDescricao(s: string): string {
  return s
    .replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, " ")
    .replace(/[*•·●]{2,}[\d.\-*•·●]*/g, " ")
    .replace(/\b(?:ag[eê]ncia|ag\.?|conta|cpf|cnpj)\s*:?\s*[\d.\-*•·●xX]+/gi, " ")
    .replace(/(?:\d[\s.\-]?){8,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type ResultadoCSV = { linhas: NovoLancamento[]; ignoradas: number };

export function parseExtratoCSV(texto: string, modo: Modo, agora = Date.now()): ResultadoCSV {
  const brutas = String(texto ?? "").replace(/^\uFEFF/, "").split(/\r?\n/).slice(0, 2001).filter((l) => l.trim());
  if (!brutas.length) return { linhas: [], ignoradas: 0 };
  const prim = brutas[0];
  const sep = prim.includes(";") ? ";" : prim.includes("\t") ? "\t" : ",";
  const celulas = brutas.map((l) => dividir(l, sep));

  // cabeçalho: primeira linha sem nenhuma data válida e com alguma palavra conhecida
  const temData = (c: string[]) => c.some((x) => parseData(x));
  let iData = -1, iValor = -1, iDesc = -1, inicio = 0;
  if (!temData(celulas[0]) && celulas[0].some((c) => COL_DATA.test(c) || COL_VALOR.test(c) || COL_DESC.test(c))) {
    inicio = 1;
    celulas[0].forEach((c, i) => {
      if (SENSIVEL.test(c) && !COL_VALOR.test(c)) return;
      if (iData < 0 && COL_DATA.test(c)) iData = i;
      else if (iValor < 0 && COL_VALOR.test(c)) iValor = i;
      else if (iDesc < 0 && COL_DESC.test(c)) iDesc = i;
    });
  }
  const linhas: NovoLancamento[] = [];
  let ignoradas = 0;
  for (const c of celulas.slice(inicio)) {
    let data: string | null = null, valor: number | null = null, desc = "";
    if (iData >= 0 && iValor >= 0) {
      data = parseData(c[iData] ?? "");
      valor = parseValor(c[iValor] ?? "");
      desc = iDesc >= 0 ? c[iDesc] ?? "" : "";
    } else {
      const di = c.findIndex((x) => parseData(x));
      if (di >= 0) data = parseData(c[di]);
      let vi = -1;
      for (let i = c.length - 1; i >= 0; i--) if (i !== di && /\d/.test(c[i]) && parseValor(c[i]) !== null) { vi = i; break; }
      if (vi >= 0) valor = parseValor(c[vi]);
      desc = c.filter((_, i) => i !== di && i !== vi && !/^[\d.\-/*\s]*$/.test(c[i]) && !/^\s*(ag[eê]ncia|ag\.?|conta|cpf|cnpj|cart[aã]o)\b/i.test(c[i])).join(" ");
    }
    if (!data || valor === null || valor === 0) { ignoradas++; continue; }
    linhas.push({
      tipo: valor < 0 ? "saida" : "entrada",
      valor: Math.abs(valor),
      data,
      cat: /transfer[eê]ncia|\btransf\b|pagamento de fatura|pgto\.? fatura|fatura (?:do )?cart[aã]o/i.test(desc) ? CAT_TRANSFERENCIA : "outros",
      desc: limparDescricao(desc).slice(0, 80),
      conta: "extrato",
      modo,
      criado: agora,
    });
  }
  return { linhas, ignoradas };
}

export const chaveDedupe = (l: { data: string; valor: number; desc: string }) =>
  `${l.data}|${paraCentavos(l.valor)}|${String(l.desc ?? "").trim().toLowerCase()}`;

/** Separa o que já existe (mesma data+valor+desc). Repetições legítimas dentro do arquivo continuam valendo. */
export function removerDuplicadas(novas: NovoLancamento[], existentes: { data: string; valor: number; desc: string }[]) {
  const cont = new Map<string, number>();
  for (const e of existentes) cont.set(chaveDedupe(e), (cont.get(chaveDedupe(e)) ?? 0) + 1);
  const fresh: NovoLancamento[] = [];
  let duplicadas = 0;
  for (const n of novas) {
    const k = chaveDedupe(n);
    const q = cont.get(k) ?? 0;
    if (q > 0) { cont.set(k, q - 1); duplicadas++; } else fresh.push(n);
  }
  return { novas: fresh, duplicadas };
}

/* ---------- recebimentos fixos ---------- */

export type Recorrente = {
  id?: string;
  nome: string;
  valor?: number;
  freq: "semanal" | "mensal";
  diaSemana?: number;
  diaMes?: number;
  marca?: string;
  modo: Modo;
};

export function hojeEhDia(r: Pick<Recorrente, "freq" | "diaSemana" | "diaMes">, hoje: Date = agoraSP()): boolean {
  if (r.freq === "semanal") return typeof r.diaSemana === "number" && hoje.getDay() === r.diaSemana;
  if (typeof r.diaMes !== "number") return false;
  const ultimo = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
  return hoje.getDate() === Math.min(r.diaMes, ultimo);
}

export const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const ATALHOS_RECEBIMENTO: { rotulo: string; nome: string; freq?: "semanal" | "mensal"; diaSemana?: number; marca?: string }[] = [
  { rotulo: "Mvic (sábados)", nome: "Mvic (sábados)", freq: "semanal", diaSemana: 6, marca: "mvic" },
  { rotulo: "Suporte Shopee", nome: "Suporte Shopee" },
];

export function descreverFreq(r: Pick<Recorrente, "freq" | "diaSemana" | "diaMes">) {
  return r.freq === "semanal" ? `toda ${DIAS_SEMANA[r.diaSemana ?? 0]}` : `todo dia ${r.diaMes ?? 1}`;
}
