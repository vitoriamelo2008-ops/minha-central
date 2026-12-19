export const AREAS = ["Estudos", "Saúde", "Dinheiro", "Amor", "Viagens", "Casa", "Diversão", "Outra"] as const;
export type Area = (typeof AREAS)[number];

export function areaValida(a: unknown): Area {
  return (AREAS as readonly string[]).includes(String(a)) ? (a as Area) : "Outra";
}

/** Rotação leve (-3° a 3°) sempre igual para o mesmo id. */
export function rotacaoDe(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return ((h % 61) - 30) / 10;
}

/** Afirmação do dia: muda a cada dia do mês, como no protótipo. */
export function fraseDaVic(afirmacoes: { texto: string }[], hoje: Date): string | null {
  const ok = afirmacoes.filter((a) => a && typeof a.texto === "string" && a.texto.trim());
  return ok.length ? ok[hoje.getDate() % ok.length].texto.trim() : null;
}
