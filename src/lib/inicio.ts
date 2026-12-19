export type Tarefa = { id: string; texto: string; feito: boolean; criado: number };

export const FRASES: readonly string[] = [
  "Você não precisa fazer tudo hoje. Só o próximo passo.",
  "Devagar também é caminho. Continue.",
  "Seu cérebro merece descanso tanto quanto merece estudo.",
  "Você já chegou mais longe do que a Vic de um ano atrás imaginava.",
  "Organizar a cabeça também é trabalho. Respira.",
  "Pequeno e feito vale mais que perfeito e adiado.",
  "Você é uma pessoa em construção, e isso é lindo.",
  "Hoje basta ser gentil com você mesma.",
  "Cada tarefa riscada é uma vitória, mesmo a pequenininha.",
  "O que é seu vai florescer no tempo certo.",
  "Descansar não é desistir. É recarregar.",
  "Você sabe mais do que acha que sabe.",
];

export function ordenarTarefas(l: Tarefa[]): Tarefa[] {
  return [...l].sort((a, b) => Number(a.feito) - Number(b.feito) || a.criado - b.criado);
}

export function limparTexto(v: string, max: number): string | null {
  const s = v.trim();
  return s ? s.slice(0, max) : null;
}

export const abertas = (l: Tarefa[]): number => l.filter((t) => !t.feito).length;

export function fraseDoDia(hoje: Date): string {
  const inicio = Date.UTC(hoje.getFullYear(), 0, 0);
  const dia = Math.floor((Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) - inicio) / 86400000);
  return FRASES[dia % FRASES.length];
}

export function diasPara2027(hoje: Date = new Date()): number {
  const a = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return Math.max(0, Math.round((Date.UTC(2027, 0, 1) - a) / 86400000));
}
