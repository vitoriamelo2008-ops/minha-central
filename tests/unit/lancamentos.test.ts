import { describe, it, expect } from "vitest";
import { limparDescricao } from "@/lib/lancamentos";
import {
  parseValor, formatarBRL, totais, porCategoria, receitaPorMarca, parseExtratoCSV, removerDuplicadas, filtrarModo, filtrarMes,
  somarMes, nomeMes, parseData, hojeEhDia, montarLancamento, ordenarRecentes, chaveDedupe, type NovoLancamento,
} from "@/lib/lancamentos";

const L = (tipo: "entrada" | "saida", valor: number, cat = "outros", extra = {}) => ({ tipo, valor, cat, ...extra });

describe("parseValor", () => {
  it("aceita formatos brasileiros", () => {
    expect(parseValor("1.234,56")).toBe(1234.56);
    expect(parseValor("12,5")).toBe(12.5);
    expect(parseValor("R$ 10")).toBe(10);
    expect(parseValor("1.234")).toBe(1234);
    expect(parseValor("12.5")).toBe(12.5);
    expect(parseValor("-45,90")).toBe(-45.9);
  });
  it("rejeita lixo", () => {
    for (const x of ["abc", "", "1,2,3", "12,345", "--", "1e5", "NaN"]) expect(parseValor(x)).toBeNull();
  });
});

describe("soma e totais", () => {
  it("sem erro de ponto flutuante", () => {
    const l = [L("entrada", 0.1), L("entrada", 0.2), L("saida", 0.3)];
    expect(totais(l)).toEqual({ entradas: 0.3, saidas: 0.3, saldo: 0 });
    expect(totais([L("saida", 19.99), L("saida", 0.01)]).saidas).toBe(20);
  });
  it("transferência fica fora dos totais e do gráfico", () => {
    const l = [L("entrada", 100, "transferencia"), L("saida", 50, "transferência"), L("entrada", 10), L("saida", 4, "mercado")];
    expect(totais(l)).toEqual({ entradas: 10, saidas: 4, saldo: 6 });
    expect(porCategoria(l)).toEqual([{ cat: "mercado", valor: 4 }]);
  });
  it("por categoria ordena do maior e soma em centavos", () => {
    const l = [L("saida", 0.1, "a"), L("saida", 0.2, "a"), L("saida", 5, "b"), L("entrada", 99, "a")];
    expect(porCategoria(l)).toEqual([{ cat: "b", valor: 5 }, { cat: "a", valor: 0.3 }]);
  });
  it("receita por marca ignora saídas e transferências", () => {
    const l = [L("entrada", 10, "x", { marca: "mvic" }), L("entrada", 5, "x", { marca: "mvic" }), L("entrada", 3, "x"), L("saida", 9, "x", { marca: "mvic" }), L("entrada", 8, "transferencia", { marca: "mvic" })];
    expect(receitaPorMarca(l)).toEqual([{ marca: "mvic", valor: 15 }, { marca: "sem", valor: 3 }]);
  });
  it("formata em reais", () => {
    expect(formatarBRL(1234.5)).toBe("R$ 1.234,50");
    expect(formatarBRL(-0.05)).toBe("-R$ 0,05");
  });
});

describe("filtros e meses", () => {
  const l = [{ modo: "pessoal", data: "2026-12-31" }, { modo: "negocios", data: "2026-12-01" }, { data: "2027-01-01" }, { modo: "pessoal", data: "2026-11-30" }];
  it("filtra por modo (sem modo = pessoal)", () => {
    expect(filtrarModo(l, "pessoal")).toHaveLength(3);
    expect(filtrarModo(l, "negocios")).toHaveLength(1);
  });
  it("filtra por mês", () => {
    expect(filtrarMes(l, "2026-12")).toHaveLength(2);
    expect(filtrarMes(l, "2027-01")).toHaveLength(1);
  });
  it("virada de ano", () => {
    expect(somarMes("2026-12", 1)).toBe("2027-01");
    expect(somarMes("2027-01", -1)).toBe("2026-12");
    expect(somarMes("2026-01", -13)).toBe("2024-12");
    expect(nomeMes("2027-01")).toBe("janeiro de 2027");
  });
});

describe("datas", () => {
  it("dd/mm/aaaa e aaaa-mm-dd", () => {
    expect(parseData("05/03/2026")).toBe("2026-03-05");
    expect(parseData("2026-03-05")).toBe("2026-03-05");
    expect(parseData("31/02/2026")).toBeNull();
    expect(parseData("xx")).toBeNull();
  });
});

describe("extrato CSV", () => {
  const modo = "pessoal" as const;
  it("aceita ; com datas dd/mm/aaaa e valor com vírgula", () => {
    const r = parseExtratoCSV("Data;Descrição;Valor\n05/12/2026;Padaria;-12,50\n06/12/2026;Pix recebido;1.200,00\n\nlixo;aqui;ok", modo, 1);
    expect(r.ignoradas).toBe(1);
    expect(r.linhas).toHaveLength(2);
    expect(r.linhas[0]).toMatchObject({ tipo: "saida", valor: 12.5, data: "2026-12-05", cat: "outros", desc: "Padaria", modo });
    expect(r.linhas[1]).toMatchObject({ tipo: "entrada", valor: 1200 });
  });
  it("aceita , com datas ISO e sem cabeçalho", () => {
    const r = parseExtratoCSV('2026-12-05,Mercado,"-30,00"\n2026-12-06,Salário,100.50', modo);
    expect(r.linhas.map((x) => [x.data, x.valor, x.tipo])).toEqual([["2026-12-05", 30, "saida"], ["2026-12-06", 100.5, "entrada"]]);
  });
  it("nunca devolve colunas sensíveis (com cabeçalho)", () => {
    const csv = "Data;CPF;Agência;Conta;Cartão;Descrição;Valor\n05/12/2026;123.456.789-09;0001;98765-4;5502 0912 3456 7890;Padaria;-12,50";
    const r = parseExtratoCSV(csv, modo);
    const json = JSON.stringify(r);
    for (const s of ["123.456.789-09", "12345678909", "0001", "98765", "5502", "7890"]) expect(json).not.toContain(s);
    expect(r.linhas[0].desc).toBe("Padaria");
  });
  it("nunca devolve CPF/conta/cartão (sem cabeçalho, no meio da descrição)", () => {
    const r = parseExtratoCSV("05/12/2026;Pix 123.456.789-09 Fulano;0001;98765-4;**** **** **** 7890;-12,50", modo);
    const json = JSON.stringify(r);
    for (const s of ["123.456.789-09", "98765", "7890"]) expect(json).not.toContain(s);
    expect(r.linhas).toHaveLength(1);
  });
  it("vazio e valor zero", () => {
    expect(parseExtratoCSV("", modo)).toEqual({ linhas: [], ignoradas: 0 });
    expect(parseExtratoCSV("05/12/2026;x;0,00", modo).ignoradas).toBe(1);
  });
});

describe("dedupe", () => {
  const n = (data: string, valor: number, desc: string): NovoLancamento => ({ tipo: "saida", valor, data, cat: "outros", desc, conta: "extrato", modo: "pessoal", criado: 1 });
  it("importar o mesmo arquivo duas vezes não duplica", () => {
    const csv = "Data;Descrição;Valor\n05/12/2026;Padaria;-12,50\n06/12/2026;Café;-5,00";
    const primeira = removerDuplicadas(parseExtratoCSV(csv, "pessoal").linhas, []);
    expect(primeira.novas).toHaveLength(2);
    const segunda = removerDuplicadas(parseExtratoCSV(csv, "pessoal").linhas, primeira.novas);
    expect(segunda).toMatchObject({ duplicadas: 2, novas: [] });
  });
  it("chave ignora maiúsculas e espaços; repetição legítima no mesmo arquivo vale", () => {
    expect(chaveDedupe(n("2026-12-05", 5, " CAFÉ "))).toBe(chaveDedupe(n("2026-12-05", 5, "café")));
    expect(removerDuplicadas([n("2026-12-05", 5, "café"), n("2026-12-05", 5, "café")], []).novas).toHaveLength(2);
    expect(removerDuplicadas([n("2026-12-05", 5, "café"), n("2026-12-05", 5, "café")], [n("2026-12-05", 5, "café")])).toMatchObject({ duplicadas: 1 });
  });
});

describe("formulário e recorrentes", () => {
  const base = { tipo: "saida", valor: "1.234,56", data: "2026-12-05", cat: "casa", desc: "  luz  ", conta: "Pix", modo: "pessoal" as const };
  it("monta lançamento com centavos corretos", () => {
    const r = montarLancamento(base, 9);
    expect(r.ok && r.lanc).toMatchObject({ valor: 1234.56, desc: "luz", criado: 9 });
  });
  it("recusa valor inválido, zero, negativo e data impossível", () => {
    for (const v of ["abc", "0", "-5", ""]) expect(montarLancamento({ ...base, valor: v }).ok).toBe(false);
    expect(montarLancamento({ ...base, data: "2026-02-31" }).ok).toBe(false);
  });
  it("hoje é dia de receber (semanal e mensal, fim de mês)", () => {
    const sab = new Date(2026, 11, 19); // sábado
    expect(hojeEhDia({ freq: "semanal", diaSemana: 6 }, sab)).toBe(true);
    expect(hojeEhDia({ freq: "semanal", diaSemana: 5 }, sab)).toBe(false);
    expect(hojeEhDia({ freq: "mensal", diaMes: 19 }, sab)).toBe(true);
    expect(hojeEhDia({ freq: "mensal", diaMes: 31 }, new Date(2026, 1, 28))).toBe(true);
    expect(hojeEhDia({ freq: "mensal" }, sab)).toBe(false);
  });
  it("ordena do mais recente", () => {
    expect(ordenarRecentes([{ data: "2026-12-01", criado: 1 }, { data: "2026-12-02", criado: 1 }, { data: "2026-12-02", criado: 5 }]).map((x) => x.criado)).toEqual([5, 1, 1]);
  });
});

describe("extrato: dados sensíveis e transferências (revisão)", () => {
  it("limparDescricao tira CPF mascarado com • e Agência/Conta", () => {
    const d = limparDescricao("Pix - FULANO - •••.123.456-•• - BANCO (0260) Agência: 1 Conta: 12345-6");
    expect(d).not.toMatch(/123\.456|12345|Agência|Conta/i);
  });
  it("sem cabeçalho reconhecido, colunas de agência/conta/CPF não entram na descrição", () => {
    const r = parseExtratoCSV("05/12/2026;Mercado;Ag 0001;Conta 12345-6;-25,90", "pessoal");
    expect(r.linhas).toHaveLength(1);
    expect(r.linhas[0].desc).not.toMatch(/0001|12345|Ag |Conta/i);
  });
  it("transferência entre contas e pagamento de fatura viram categoria transferencia", () => {
    const r = parseExtratoCSV("data;descricao;valor\n05/12/2026;Transferência enviada;-100,00\n06/12/2026;Pagamento de fatura;-200,00\n07/12/2026;Padaria;-10,00", "pessoal");
    expect(r.linhas.map((l) => l.cat)).toEqual(["transferencia", "transferencia", "outros"]);
  });
});
