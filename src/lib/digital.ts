/** Lógica pura da aba Digital (sem rede, sem IA). */

export type Marca = { id: string; nome: string; rede: string; cliente: boolean };
export const MARCAS: readonly Marca[] = [
  { id: "mente", nome: "Mente em Cena", rede: "TikTok", cliente: false },
  { id: "prisma", nome: "Prisma", rede: "Instagram", cliente: false },
  { id: "mvic", nome: "Mvic", rede: "Instagram", cliente: true },
];
export const nomeMarca = (id: unknown): string => MARCAS.find((m) => m.id === id)?.nome ?? "Shopee";

export const FORMATOS = [
  { id: "texto", nome: "texto" },
  { id: "carrossel", nome: "carrossel" },
  { id: "som", nome: "som em alta" },
  { id: "video", nome: "vídeo" },
] as const;

export const FONTES = [
  { id: "tiktok", nome: "TikTok" },
  { id: "instagram", nome: "Instagram" },
  { id: "shopee", nome: "Shopee" },
  { id: "psicologia", nome: "Psicologia" },
  { id: "nichos", nome: "Nichos dos clientes" },
] as const;

export const STATUS = ["ideia", "roteiro", "gravado", "postado"] as const;
export type Status = (typeof STATUS)[number];
const indice = (s: string): number => Math.max(0, STATUS.indexOf(s as Status));
export const avancar = (s: string): Status => STATUS[Math.min(STATUS.length - 1, indice(s) + 1)];
export const voltar = (s: string): Status => STATUS[Math.max(0, indice(s) - 1)];

export const MAX_TITULO = 140;
export function validarIdeia(v: string): string | null {
  const s = v.trim();
  return s ? s.slice(0, MAX_TITULO) : null;
}

export type NovaPost = { marca: string; titulo: string; formato: string; status: Status; texto: string; criado: number };
export function ideiaParaPost(i: Record<string, unknown>, agora: number): NovaPost | null {
  const titulo = validarIdeia(String(i.titulo ?? ""));
  if (!titulo) return null;
  const marca = MARCAS.some((m) => m.id === i.marca) ? String(i.marca) : "mente";
  const formato = FORMATOS.some((f) => f.id === i.formato) ? String(i.formato) : "video";
  return { marca, titulo, formato, status: "ideia", texto: "", criado: agora };
}

/** "1.234,56" → 1234.56. Vazio, texto, negativo ou infinito → null. */
export function parseNumero(v: string): number | null {
  const s = v.trim().replace(/\s/g, "");
  if (!s || !/^[\d.,]+$/.test(s)) return null;
  const n = Number(s.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function chaveDia(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const idNumero = (marca: string, dia: string) => `${marca}_${dia}`;
export const idShopee = (conta: string, dia: string) => `${conta}_${dia}`;

export type PontoDia = { dia: string; valor: number | null };
export function ultimosDias(docs: { id: string; [k: string]: unknown }[], marca: string, campo: string, n: number, hoje: Date): PontoDia[] {
  const out: PontoDia[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const dia = chaveDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - i));
    const v = docs.find((d) => d.id === idNumero(marca, dia))?.[campo];
    out.push({ dia, valor: typeof v === "number" && Number.isFinite(v) ? v : null });
  }
  return out;
}

export type PontoSpark = { x: number; y: number; valor: number };
export function sparkline(valores: (number | null)[], largura: number, altura: number, pad = 4): { d: string; pontos: PontoSpark[] } {
  const n = valores.length;
  const reais = valores.filter((v): v is number => v !== null && Number.isFinite(v));
  if (!reais.length) return { d: "", pontos: [] };
  const min = Math.min(...reais);
  const max = Math.max(...reais);
  const util = Math.max(0, altura - pad * 2);
  const pontos: PontoSpark[] = [];
  let d = "";
  let anterior = false;
  valores.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) { anterior = false; return; }
    const x = n <= 1 ? largura / 2 : pad + (i * (largura - pad * 2)) / (n - 1);
    const y = max === min ? altura / 2 : pad + util - ((v - min) / (max - min)) * util;
    const rx = Math.round(x * 100) / 100;
    const ry = Math.round(y * 100) / 100;
    pontos.push({ x: rx, y: ry, valor: v });
    d += `${anterior ? "L" : d ? " M" : "M"}${rx},${ry}`;
    anterior = true;
  });
  return { d, pontos };
}

/** Soma `comissao` da conta no mês (1-12), olhando a data no fim do id `<conta>_<AAAA-MM-DD>`. */
export function totalMes(docs: { id: string; comissao?: unknown }[], conta: string, ano: number, mes: number): number {
  const prefixo = `${conta}_${ano}-${String(mes).padStart(2, "0")}-`;
  const soma = docs.reduce((t, d) => (d.id.startsWith(prefixo) && typeof d.comissao === "number" && Number.isFinite(d.comissao) ? t + d.comissao : t), 0);
  return Math.round(soma * 100) / 100;
}

export const brl = (n: number): string => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
