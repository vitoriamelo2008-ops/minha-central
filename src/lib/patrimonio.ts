import type { Dados } from "@/lib/dados";
import { SEMENTE } from "@/telas/financas/semente-dados";

/** Lê "1.234,56", "91,49", "1234.56" ou "12". Devolve null se não for um número válido e não negativo. */
export function parseNumero(entrada: string | number | null | undefined): number | null {
  if (typeof entrada === "number") return Number.isFinite(entrada) && entrada >= 0 ? entrada : null;
  let s = String(entrada ?? "").trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!s || !/^[\d.,]+$/.test(s)) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export const arredondar = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

const FMT = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const moeda = (n: number): string => FMT.format(Number.isFinite(n) ? n : 0).replace(/\u00a0/g, " ");

export type Divida = { id?: string; nome?: string; valor?: number; parcelas?: number; pagas?: number; falta?: number; nota?: string };

/** `falta` (se existir) manda; senão (parcelas − pagas) × valor. */
export function restante(d: Divida): number {
  if (typeof d.falta === "number" && Number.isFinite(d.falta)) return Math.max(0, d.falta);
  return arredondar(Math.max(0, num(d.parcelas) - num(d.pagas)) * num(d.valor));
}

/** Abate um valor: reduz `falta` (nunca abaixo de zero). Valor inválido não muda nada. */
export function abater(d: Divida, valor: number): Partial<Divida> {
  if (!Number.isFinite(valor) || valor <= 0) return {};
  return { falta: Math.max(0, arredondar(restante(d) - valor)) };
}

/** Define quantas parcelas estão pagas (0 até o total). Se a dívida usa `falta`, ajusta pelo valor da parcela. */
export function definirPagas(d: Divida, novas: number): Partial<Divida> {
  const total = Math.max(0, Math.floor(num(d.parcelas)));
  const pagas = Math.min(total, Math.max(0, Math.floor(Number.isFinite(novas) ? novas : 0)));
  const mudanca: Partial<Divida> = { pagas };
  if (typeof d.falta === "number") mudanca.falta = Math.max(0, arredondar(restante(d) - (pagas - num(d.pagas)) * num(d.valor)));
  return mudanca;
}

/** Marca mais uma parcela como paga. */
export const pagarParcela = (d: Divida): Partial<Divida> => definirPagas(d, num(d.pagas) + 1);

export type PlanoMeta = { falta: number; pct: number; dias: number | null; vencida: boolean; porMes: number | null; porSemana: number | null };

export function planoMeta(m: { alvo?: number; guardado?: number; prazo?: string }, hoje: Date = new Date()): PlanoMeta {
  const alvo = num(m.alvo);
  const falta = Math.max(0, arredondar(alvo - num(m.guardado)));
  const pct = alvo > 0 ? Math.min(100, (num(m.guardado) / alvo) * 100) : 0;
  const base: PlanoMeta = { falta, pct, dias: null, vencida: false, porMes: null, porSemana: null };
  const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(m.prazo ?? "");
  if (!p) return base;
  const fim = new Date(Number(p[1]), Number(p[2]) - 1, Number(p[3]));
  if (Number.isNaN(fim.getTime())) return base;
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dias = Math.round((fim.getTime() - inicio.getTime()) / 864e5);
  if (dias <= 0) return { ...base, dias: Math.max(0, dias), vencida: falta > 0 };
  if (falta === 0) return { ...base, dias };
  return { ...base, dias, porMes: arredondar(falta / Math.max(1, dias / 30.4)), porSemana: arredondar(falta / Math.max(1, dias / 7)) };
}

export type EntradaJuros = { inicial: number; mensal: number; taxa: number; tipoTaxa: "mes" | "ano"; meses: number };
export type ResultadoJuros = { investido: number; total: number; juros: number };

const limpa = (n: number, max: number) => (Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0);

/** Juros compostos com aporte no começo de cada mês. Entradas negativas, vazias ou NaN viram 0. */
export function jurosCompostos(e: EntradaJuros): ResultadoJuros {
  const inicial = limpa(e.inicial, 1e12);
  const mensal = limpa(e.mensal, 1e12);
  const taxa = limpa(e.taxa, 1000);
  const meses = Math.floor(limpa(e.meses, 600));
  const i = e.tipoTaxa === "ano" ? Math.pow(1 + taxa / 100, 1 / 12) - 1 : taxa / 100;
  let saldo = inicial;
  for (let k = 0; k < meses; k++) saldo = (saldo + mensal) * (1 + i);
  const investido = inicial + mensal * meses;
  if (!Number.isFinite(saldo)) return { investido: arredondar(investido), total: arredondar(investido), juros: 0 };
  return { investido: arredondar(investido), total: arredondar(saldo), juros: arredondar(saldo - investido) };
}

/** O botão da semente só aparece quando as três coleções-base estão vazias. */
export function sementeDisponivel(contagens: { cartoes: number; dividas: number; metas: number }): boolean {
  return contagens.cartoes === 0 && contagens.dividas === 0 && contagens.metas === 0;
}

/** Grava os dados iniciais com ids fixos (tocar de novo só sobrescreve os mesmos registros). */
export async function carregarSemente(dados: Dados): Promise<void> {
  // confere de novo no banco: só grava se as três coleções estiverem mesmo vazias
  for (const col of ["cartoes", "dividas", "metas"]) {
    await dados.carregar(col);
    if (dados.get(col).length > 0) throw new Error("Já existem dados");
  }
  for (const [col, itens] of Object.entries(SEMENTE)) {
    for (const it of itens) await dados.put(col, it.id, it.data);
  }
}
