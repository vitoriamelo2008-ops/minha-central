import { describe, it, expect } from "vitest";
import { parseNumero, restante, abater, pagarParcela, definirPagas, planoMeta, jurosCompostos, sementeDisponivel, carregarSemente, moeda } from "@/lib/patrimonio";
import { SEMENTE } from "@/telas/financas/semente-dados";
import { criarDadosMemoria } from "@/lib/dados-memoria";

describe("parseNumero", () => {
  it("aceita vírgula brasileira e milhar", () => {
    expect(parseNumero("1.234,56")).toBe(1234.56);
    expect(parseNumero("91,49")).toBe(91.49);
    expect(parseNumero("R$ 10")).toBe(10);
    expect(parseNumero("1.234")).toBe(1234);
    expect(parseNumero("0.37")).toBe(0.37);
  });
  it("recusa lixo e negativos", () => {
    for (const v of ["", "abc", "-5", "1,2,3", "NaN", null, undefined]) expect(parseNumero(v as string)).toBeNull();
  });
});

describe("dívida", () => {
  it("restante usa falta quando existe", () => {
    expect(restante({ valor: 91.49, parcelas: 5, pagas: 1, falta: 365.96 })).toBe(365.96);
    expect(restante({ valor: 10, parcelas: 3, pagas: 1, falta: 0 })).toBe(0);
  });
  it("sem falta usa (parcelas − pagas) × valor", () => {
    expect(restante({ valor: 91.49, parcelas: 5, pagas: 1 })).toBe(365.96);
    expect(restante({ valor: 10, parcelas: 2, pagas: 5 })).toBe(0);
  });
  it("abater reduz e nunca fica negativo", () => {
    expect(abater({ falta: 100 }, 30)).toEqual({ falta: 70 });
    expect(abater({ falta: 100 }, 500)).toEqual({ falta: 0 });
    expect(abater({ valor: 50, parcelas: 2, pagas: 0 }, 30)).toEqual({ falta: 70 });
    expect(abater({ falta: 100 }, NaN)).toEqual({});
    expect(abater({ falta: 100 }, -3)).toEqual({});
  });
  it("pagarParcela marca paga e desconta da falta sem passar do total", () => {
    expect(pagarParcela({ valor: 10, parcelas: 3, pagas: 1 })).toEqual({ pagas: 2 });
    expect(pagarParcela({ valor: 10, parcelas: 3, pagas: 3 })).toEqual({ pagas: 3 });
    expect(definirPagas({ valor: 10, parcelas: 5, pagas: 1, falta: 40 }, 3)).toEqual({ pagas: 3, falta: 20 });
    expect(definirPagas({ valor: 10, parcelas: 5, pagas: 3, falta: 20 }, 2)).toEqual({ pagas: 2, falta: 30 });
    expect(definirPagas({ valor: 10, parcelas: 5, pagas: 0 }, 99)).toEqual({ pagas: 5 });
    expect(pagarParcela({ valor: 91.49, parcelas: 5, pagas: 1, falta: 365.96 })).toEqual({ pagas: 2, falta: 274.47 });
    expect(pagarParcela({ valor: 91.49, parcelas: 5, pagas: 4, falta: 50 })).toEqual({ pagas: 5, falta: 0 });
  });
});

describe("meta", () => {
  const hoje = new Date(2026, 11, 19);
  it("calcula por mês e por semana até o prazo", () => {
    const p = planoMeta({ alvo: 5000, guardado: 0, prazo: "2027-03-31" }, hoje);
    expect(p.falta).toBe(5000);
    expect(p.dias).toBe(102);
    expect(p.porMes).toBeCloseTo(5000 / (102 / 30.4), 1);
    expect(p.porSemana).toBeCloseTo(5000 / (102 / 7), 1);
    expect(p.vencida).toBe(false);
  });
  it("prazo vencido ou hoje não divide por zero", () => {
    for (const prazo of ["2026-12-19", "2026-01-01"]) {
      const p = planoMeta({ alvo: 100, guardado: 10, prazo }, hoje);
      expect(p.vencida).toBe(true);
      expect(p.porMes).toBeNull();
      expect(p.porSemana).toBeNull();
    }
  });
  it("sem prazo, prazo ruim ou meta batida não calcula", () => {
    expect(planoMeta({ alvo: 100, guardado: 0 }, hoje).porMes).toBeNull();
    expect(planoMeta({ alvo: 100, guardado: 0, prazo: "xx" }, hoje).porMes).toBeNull();
    const ok = planoMeta({ alvo: 100, guardado: 150, prazo: "2027-03-31" }, hoje);
    expect(ok.falta).toBe(0);
    expect(ok.porMes).toBeNull();
    expect(ok.pct).toBe(100);
  });
  it("prazo de poucos dias não infla a divisão", () => {
    const p = planoMeta({ alvo: 70, guardado: 0, prazo: "2026-12-26" }, hoje);
    expect(p.porSemana).toBe(70);
    expect(p.porMes).toBe(70);
  });
});

describe("juros compostos", () => {
  it("valores conhecidos", () => {
    expect(jurosCompostos({ inicial: 1000, mensal: 0, taxa: 1, tipoTaxa: "mes", meses: 12 }).total).toBe(1126.83);
    expect(jurosCompostos({ inicial: 0, mensal: 100, taxa: 0, tipoTaxa: "mes", meses: 12 })).toEqual({ investido: 1200, total: 1200, juros: 0 });
    const a = jurosCompostos({ inicial: 1000, mensal: 0, taxa: 12.682503, tipoTaxa: "ano", meses: 12 });
    expect(a.total).toBeCloseTo(1126.83, 1);
    expect(jurosCompostos({ inicial: 100, mensal: 100, taxa: 1, tipoTaxa: "mes", meses: 2 }).total).toBe(Math.round(((100 + 100) * 1.01 + 100) * 1.01 * 100) / 100);
  });
  it("entradas 0, negativas ou NaN não geram NaN", () => {
    const sujas = [0, -5, NaN, Infinity];
    for (const x of sujas) {
      const r = jurosCompostos({ inicial: x, mensal: x, taxa: x, tipoTaxa: "ano", meses: x });
      expect(Number.isFinite(r.total) && Number.isFinite(r.investido) && Number.isFinite(r.juros)).toBe(true);
    }
    expect(jurosCompostos({ inicial: 100, mensal: 0, taxa: -3, tipoTaxa: "mes", meses: 6 }).total).toBe(100);
    expect(jurosCompostos({ inicial: 100, mensal: 0, taxa: 5, tipoTaxa: "mes", meses: -6 }).total).toBe(100);
  });
  it("taxa e prazo enormes continuam finitos", () => {
    const r = jurosCompostos({ inicial: 1e12, mensal: 1e12, taxa: 1e9, tipoTaxa: "mes", meses: 1e9 });
    expect(Number.isFinite(r.total)).toBe(true);
  });
});

describe("moeda", () => {
  it("formata em reais", () => {
    expect(moeda(1234.5)).toBe("R$ 1.234,50");
    expect(moeda(NaN)).toBe("R$ 0,00");
  });
});

describe("semente", () => {
  it("só disponível quando as três coleções estão vazias", () => {
    expect(sementeDisponivel({ cartoes: 0, dividas: 0, metas: 0 })).toBe(true);
    expect(sementeDisponivel({ cartoes: 1, dividas: 0, metas: 0 })).toBe(false);
    expect(sementeDisponivel({ cartoes: 0, dividas: 0, metas: 2 })).toBe(false);
  });
  it("não repete nem sobrescreve: a segunda tentativa é recusada e nada muda", async () => {
    const d = criarDadosMemoria();
    await carregarSemente(d);
    const antes = Object.fromEntries(Object.keys(SEMENTE).map((c) => [c, d.get(c).length]));
    await d.put("dividas", "mp-emprestimo", { nome: "editada pela Vic" }, true);
    await expect(carregarSemente(d)).rejects.toThrow();
    expect(d.byId("dividas", "mp-emprestimo")?.nome).toBe("editada pela Vic");
    for (const c of Object.keys(SEMENTE)) expect(d.get(c)).toHaveLength(antes[c]);
    expect(d.get("cartoes")).toHaveLength(3);
    expect(d.get("dividas")).toHaveLength(2);
    expect(d.get("milhas")).toHaveLength(5);
  });
  it("traz os valores corrigidos", () => {
    const emp = SEMENTE.dividas.find((x) => x.id === "mp-emprestimo")!.data as { valor: number; parcelas: number; pagas: number; falta: number };
    expect(emp.valor).toBe(91.49);
    expect(emp.parcelas - emp.pagas).toBe(4);
    expect(restante(emp)).toBe(365.96);
    expect(restante(SEMENTE.dividas[1].data)).toBe(915.84);
    expect(SEMENTE.milhas.find((m) => m.id === "c6-atomos")!.data.pontos).toBe(0.37);
    expect(SEMENTE.metas[0].data).toMatchObject({ alvo: 5000, guardado: 0, prazo: "2027-03-31" });
  });
  it("não contém CPF, agência, número de conta nem nomes de terceiros", () => {
    const txt = JSON.stringify(SEMENTE);
    expect(txt).not.toMatch(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/);
    expect(txt).not.toMatch(/ag[eê]ncia|\bag\.?\s*\d|conta\s*(n[º°o]|corrente|:)\s*\d|\b\d{5,}-\d\b/i);
    expect(txt).not.toMatch(/theus|rhanielle|michele|viana|daniel|alves|melo/i);
  });
});
