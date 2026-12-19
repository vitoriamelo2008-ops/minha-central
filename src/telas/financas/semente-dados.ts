/**
 * Dados iniciais da Vic (posição de 18/12/2026, confirmada por ela).
 * Sem CPF, agência, número de conta/cartão nem nomes de terceiros. Os ids são fixos
 * para tocar duas vezes no botão nunca duplicar nada.
 */
export type ItemSemente = { id: string; data: Record<string, unknown> };

export const SEMENTE: Record<"cartoes" | "parcelas" | "dividas" | "metas" | "investimentos" | "milhas", ItemSemente[]> = {
  cartoes: [
    { id: "mp", data: { nome: "Mercado Pago", tipo: "cartao", limite: 0, fatura: 0, nota: "Conta com saldo R$ 0,89 e cofrinhos somando R$ 1.325,97." } },
    { id: "nu", data: { nome: "Nubank", tipo: "cartao", limite: 0, fatura: 296.22, venc: "26", nota: "Fatura de janeiro: só a 2ª parcela da renegociação." } },
    { id: "c6", data: { nome: "C6 (Pix)", tipo: "conta", limite: 0, fatura: 0, nota: "Saldo zerado. C6 Átomos: 0,37 pontos." } },
  ],
  dividas: [
    { id: "mp-emprestimo", data: { nome: "Empréstimo Mercado Pago", valor: 91.49, parcelas: 5, pagas: 1, falta: 365.96, nota: "5 parcelas de R$ 91,49, 1 já paga, restam 4." } },
    { id: "nubank-namorado", data: { nome: "Fatura do Nubank do namorado (gastos juntos)", valor: 915.84, parcelas: 1, pagas: 0, falta: 915.84, nota: "Abater quando ele devolver." } },
  ],
  parcelas: [{ id: "nu-renegociacao", data: { nome: "Renegociação de pendências", valor: 296.22, total: 2, pagas: 1, cartao: "Nubank" } }],
  investimentos: [
    { id: "mp-virada", data: { nome: "Cofrinho da virada (Mercado Pago, 130% do CDI): pro celular em janeiro", valor: 1157.21 } },
    { id: "mp-emergencias", data: { nome: "Emergências (115% do CDI)", valor: 168.76 } },
  ],
  metas: [{ id: "meta-5mil", data: { nome: "R$ 5 mil com o namorado", alvo: 5000, guardado: 0, prazo: "2027-03-31" } }],
  milhas: [
    { id: "livelo", data: { programa: "Livelo", pontos: 0 } },
    { id: "esfera", data: { programa: "Esfera", pontos: 0 } },
    { id: "smiles", data: { programa: "Smiles", pontos: 0 } },
    { id: "latam", data: { programa: "Latam Pass", pontos: 0 } },
    { id: "c6-atomos", data: { programa: "C6 Átomos", pontos: 0.37 } },
  ],
};
