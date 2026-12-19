/** Lógica pura das Leituras (ofensiva, registrar/desfazer páginas, capas). Datas sempre "YYYY-MM-DD" no fuso de São Paulo. */

export type Leitura = { id?: string; dia: string; livro?: string; paginas: number; criado?: number };
export type Livro = {
  id: string;
  titulo: string;
  autor?: string;
  paginas?: number;
  lidas?: number;
  status?: string;
  tipo?: string;
  capa?: string;
  inicio?: string;
  fim?: string;
  nota?: number;
};
export type ConfigLeitura = { metaDia: number; metaAno: number };
export type ResultadoOfensiva = { atual: number; recorde: number; hojeOk: boolean; hoje: number };

export const META_DIA_PADRAO = 10;
export const META_ANO_PADRAO = 12;

/** Dia de hoje (YYYY-MM-DD) no fuso America/Sao_Paulo. */
export function hojeSP(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

const ehDia = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Soma `n` dias (pode ser negativo) a um dia YYYY-MM-DD, sem depender de fuso. */
export function somarDias(dia: string, n: number): string {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Meta segura: inteiro >= 1 (meta 0, negativa ou NaN vira 1; evita divisão por zero e laço infinito). */
export function metaSegura(meta: unknown, padrao = META_DIA_PADRAO): number {
  const n = Math.floor(Number(meta));
  if (!Number.isFinite(n)) return padrao;
  return Math.max(1, Math.min(n, 100000));
}

export function configLeitura(reg: Record<string, unknown> | undefined): ConfigLeitura {
  return { metaDia: metaSegura(reg?.metaDia, META_DIA_PADRAO), metaAno: metaSegura(reg?.metaAno, META_ANO_PADRAO) };
}

/** Páginas somadas por dia. Ignora registros inválidos. */
export function paginasPorDia(leituras: Leitura[]): Record<string, number> {
  const m: Record<string, number> = {};
  for (const l of leituras) {
    const p = Number(l.paginas);
    if (!ehDia(l.dia) || !Number.isFinite(p) || p <= 0) continue;
    m[l.dia] = (m[l.dia] ?? 0) + p;
  }
  return m;
}

/**
 * Ofensiva de leitura: dias seguidos em que a soma das páginas foi >= meta, terminando hoje.
 * Se hoje ainda não bateu a meta mas ontem sim, a ofensiva de ontem continua viva até o fim de hoje.
 * `hoje` = "YYYY-MM-DD" (use hojeSP()). `meta` < 1 é tratada como 1.
 */
export function ofensiva(leituras: Leitura[], meta: number, hoje: string): ResultadoOfensiva {
  const m = paginasPorDia(leituras);
  const alvo = metaSegura(meta);
  const bateu = (d: string) => (m[d] ?? 0) >= alvo;
  let atual = 0;
  let d = bateu(hoje) ? hoje : somarDias(hoje, -1);
  while (bateu(d)) {
    atual++;
    d = somarDias(d, -1);
  }
  const dias = Object.keys(m).filter(bateu).sort();
  let recorde = 0;
  let seq = 0;
  let ant: string | null = null;
  for (const k of dias) {
    seq = ant && somarDias(ant, 1) === k ? seq + 1 : 1;
    recorde = Math.max(recorde, seq);
    ant = k;
  }
  return { atual, recorde: Math.max(recorde, atual), hojeOk: bateu(hoje), hoje: m[hoje] ?? 0 };
}

/** Percentual 0-100 sem dividir por zero. */
export function percentual(parte: number, total: number): number {
  if (!Number.isFinite(parte) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.max(0, Math.min(100, (parte / total) * 100));
}

/** Aceita "12", "1.234", "1 234" (só inteiros positivos). Devolve null se inválido. */
export function lerPaginas(texto: string): number | null {
  const s = texto.trim().replace(/[.\s]/g, "");
  if (!/^\d{1,6}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 ? n : null;
}

export type PatchLivro = { lidas: number; status?: string; fim?: string };
export type ResultadoRegistro = { paginas: number; patch: PatchLivro; terminou: boolean };

/**
 * Registra `n` páginas lidas num livro. `lidas` nunca passa de `paginas` (se o livro tem total).
 * `paginas` do resultado é o que realmente foi contado (use-o no registro, para desfazer exato).
 * Ao chegar na última página o livro vira "lido" com `fim` = hoje.
 * Devolve null se não há nada a contar.
 */
export function registrarPaginas(livro: Pick<Livro, "paginas" | "lidas" | "status">, n: number, hoje: string): ResultadoRegistro | null {
  if (!Number.isFinite(n) || n < 1) return null;
  const total = Math.max(0, Math.floor(Number(livro.paginas) || 0));
  const lidas = Math.max(0, Math.floor(Number(livro.lidas) || 0));
  const pedido = Math.floor(n);
  const efetivo = total > 0 ? Math.min(pedido, total - lidas) : pedido;
  if (efetivo < 1) return null;
  const novas = lidas + efetivo;
  if (total > 0 && novas >= total) return { paginas: efetivo, terminou: true, patch: { lidas: total, status: "lido", fim: hoje } };
  return { paginas: efetivo, terminou: false, patch: { lidas: novas } };
}

/** Apagar um registro de leitura desfaz as páginas; se o livro estava 'lido' e deixou de estar completo, volta para 'lendo'. */
export function desfazerPaginas(livro: Pick<Livro, "paginas" | "lidas" | "status">, n: number): PatchLivro {
  const total = Math.max(0, Math.floor(Number(livro.paginas) || 0));
  const lidas = Math.max(0, Math.floor(Number(livro.lidas) || 0));
  const novas = Math.max(0, lidas - Math.max(0, Math.floor(Number(n) || 0)));
  if (livro.status === "lido" && total > 0 && novas < total) return { lidas: novas, status: "lendo", fim: "" };
  return { lidas: novas };
}

/** Só aceita URL http(s) (nada de javascript:, data: etc.). Devolve a URL normalizada ou null. */
export function capaValida(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const s = url.trim();
  if (!s || s.length > 500) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Matiz estável (0-359) a partir do título. */
export function matizCapa(titulo: string): number {
  let h = 0;
  for (const c of titulo) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return h % 360;
}

export function inicialCapa(titulo: string): string {
  const c = [...titulo.trim()][0];
  return c ? c.toLocaleUpperCase("pt-BR") : "?";
}

/** Livros 'lido' cujo `fim` cai no ano informado. */
export function livrosLidosNoAno(livros: Livro[], ano: number): number {
  return livros.filter((l) => l.status === "lido" && String(l.fim ?? "").startsWith(String(ano))).length;
}

export const STATUS_LIVRO: readonly (readonly [string, string])[] = [
  ["lendo", "Lendo"],
  ["quero", "Quero ler"],
  ["lido", "Lidos"],
];
