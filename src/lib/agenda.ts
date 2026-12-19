/** Lógica pura da Agenda. Dias são textos "YYYY-MM-DD"; a conta usa UTC para não depender do fuso do aparelho. */

export const TIPOS = ["post", "tarefa", "shopee", "outro"] as const;
export type Tipo = (typeof TIPOS)[number];
export type Evento = { id: string; texto: string; dia: string; hora?: string };
export type ItemSemana = { id: string; dia: string; texto: string; tipo: Tipo | string; ref?: string; feito?: boolean; criado?: number };
export type Candidato = { ref: string; texto: string; tipo: "tarefa" | "post" };

export const DIAS_CURTOS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
export const NOMES_TIPO: Record<string, string> = { post: "Posts", tarefa: "Tarefas", shopee: "Shopee", outro: "Outros" };

const p2 = (n: number) => String(n).padStart(2, "0");
const RE_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

function paraUTC(dia: string): Date | null {
  const m = RE_DIA.exec(dia);
  if (!m) return null;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(a, mes - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === d ? dt : null;
}
const deUTC = (d: Date) => `${String(d.getUTCFullYear()).padStart(4, "0")}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;

export const diaValido = (dia: unknown): dia is string => typeof dia === "string" && paraUTC(dia) !== null;

/** Hoje no fuso de São Paulo, como "YYYY-MM-DD". */
export function hojeSP(agora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(agora);
  const g = (t: string) => partes.find((p) => p.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")}`;
}

export function somarDias(dia: string, n: number): string {
  const d = paraUTC(dia);
  if (!d) throw new Error("Dia inválido");
  d.setUTCDate(d.getUTCDate() + n);
  return deUTC(d);
}

/** Segunda-feira da semana do dia dado (a semana começa na segunda). */
export function inicioDaSemana(dia: string): string {
  const d = paraUTC(dia);
  if (!d) throw new Error("Dia inválido");
  return somarDias(dia, -((d.getUTCDay() + 6) % 7));
}

export const diasDaSemana = (inicio: string): string[] => Array.from({ length: 7 }, (_, i) => somarDias(inicio, i));

/** "2026-03-09" → "09/03" */
export function rotuloDia(dia: string): string {
  const m = RE_DIA.exec(dia);
  return m ? `${m[3]}/${m[2]}` : dia;
}

/** Células do mês começando na segunda: vazios (null) antes do dia 1 e depois do último dia, completando semanas. */
export function gradeDoMes(ano: number, mes: number): (string | null)[] {
  const primeiro = new Date(Date.UTC(ano, mes, 1));
  const n = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const antes = (primeiro.getUTCDay() + 6) % 7;
  const cel: (string | null)[] = Array(antes).fill(null);
  for (let d = 1; d <= n; d++) cel.push(`${String(ano).padStart(4, "0")}-${p2(mes + 1)}-${p2(d)}`);
  while (cel.length % 7) cel.push(null);
  return cel;
}

/** Hora opcional "HH:MM" (00:00 a 23:59). Devolve "" se vazia, null se inválida. */
export function normalizarHora(h: string | undefined | null): string | null {
  const v = (h ?? "").trim();
  if (!v) return "";
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  if (!m) return null;
  return Number(m[1]) <= 23 && Number(m[2]) <= 59 ? v : null;
}

export const TEXTO_MAX = 140;

export function limparTexto(v: string, max = TEXTO_MAX): string | null {
  const s = v.trim().replace(/\s+/g, " ");
  return s ? s.slice(0, max) : null;
}

export type ResultadoEvento = { ok: true; evento: { texto: string; dia: string; hora: string } } | { ok: false; erro: string };

export function validarEvento(e: { texto: string; dia: string; hora?: string }): ResultadoEvento {
  const texto = limparTexto(e.texto);
  if (!texto) return { ok: false, erro: "Escreva o compromisso." };
  if (!diaValido(e.dia)) return { ok: false, erro: "Escolha um dia válido." };
  const hora = normalizarHora(e.hora);
  if (hora === null) return { ok: false, erro: "Hora inválida. Use o formato 14:30." };
  return { ok: true, evento: { texto, dia: e.dia, hora } };
}

/** Por dia e depois por hora; sem hora vem antes das com hora. */
export function ordenarEventos<T extends { dia: string; hora?: string; texto?: string }>(l: T[]): T[] {
  return [...l].sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora ?? "").localeCompare(b.hora ?? "") || (a.texto ?? "").localeCompare(b.texto ?? ""));
}

/** Próximos (hoje em diante, em ordem) e passados (do mais recente para o mais antigo). Eventos sem dia válido são ignorados. */
export function separarEventos<T extends { dia: string; hora?: string }>(l: T[], hoje: string): { proximos: T[]; passados: T[] } {
  const bons = l.filter((e) => diaValido(e.dia));
  const ord = ordenarEventos(bons);
  return { proximos: ord.filter((e) => e.dia >= hoje), passados: ord.filter((e) => e.dia < hoje).reverse() };
}

export const refTarefa = (id: string) => "t" + id;
export const refPost = (id: string) => "p" + id;

type Reg = Record<string, unknown> & { id: string };

/** Tarefas abertas e posts não postados que ainda não foram colocados em nenhum dia. */
export function candidatos(tarefas: Reg[], posts: Reg[], colocados: { ref?: string }[]): Candidato[] {
  const usados = new Set(colocados.map((x) => x.ref).filter(Boolean));
  const t: Candidato[] = tarefas
    .filter((x) => !x.feito && typeof x.texto === "string" && x.texto)
    .map((x) => ({ ref: refTarefa(x.id), texto: String(x.texto), tipo: "tarefa" as const }));
  const p: Candidato[] = posts
    .filter((x) => x.status !== "postado")
    .map((x) => ({ ref: refPost(x.id), texto: (typeof x.titulo === "string" && x.titulo.trim()) || "post", tipo: "post" as const }));
  return [...t, ...p].filter((c) => !usados.has(c.ref));
}

export const podeEncaixar = (ref: string, colocados: { ref?: string }[]): boolean => !colocados.some((x) => x.ref === ref);

export type ResumoSemana = { total: number; feitos: number; pct: number; porTipo: { tipo: string; total: number; feitos: number }[] };

export function resumoSemana(itens: { tipo?: string; feito?: boolean }[]): ResumoSemana {
  const total = itens.length;
  const feitos = itens.filter((i) => i.feito).length;
  const porTipo = TIPOS.map((tipo) => {
    const dele = itens.filter((i) => (TIPOS as readonly string[]).includes(i.tipo ?? "") ? i.tipo === tipo : tipo === "outro");
    return { tipo, total: dele.length, feitos: dele.filter((i) => i.feito).length };
  });
  return { total, feitos, pct: total === 0 ? 0 : Math.round((feitos / total) * 100), porTipo };
}

/** Texto local e honesto do fechamento, só com o que está nos dados. Sem IA. */
export function textoFechamento(itens: { texto: string; tipo?: string; feito?: boolean }[], nota = ""): string {
  const r = resumoSemana(itens);
  if (r.total === 0) {
    const base = "Nenhum item foi planejado nesta semana.";
    return nota.trim() ? `${base}\nSeu resumo: ${nota.trim()}` : base;
  }
  const linhas = [`Você concluiu ${r.feitos} de ${r.total} ${r.total === 1 ? "item" : "itens"} (${r.pct}%).`];
  for (const t of r.porTipo) if (t.total > 0) linhas.push(`${NOMES_TIPO[t.tipo]}: ${t.feitos} de ${t.total} feitos.`);
  const pendentes = itens.filter((i) => !i.feito).map((i) => i.texto);
  if (pendentes.length) linhas.push(`Ficou para trás: ${pendentes.join("; ")}.`);
  else linhas.push("Tudo o que você planejou foi concluído.");
  if (nota.trim()) linhas.push(`Seu resumo: ${nota.trim()}`);
  return linhas.join("\n");
}
