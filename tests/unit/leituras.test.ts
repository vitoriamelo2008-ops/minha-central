import { describe, it, expect } from "vitest";
import { ofensiva, registrarPaginas, desfazerPaginas, capaValida, matizCapa, inicialCapa, metaSegura, percentual, lerPaginas, hojeSP, somarDias, paginasPorDia, configLeitura, livrosLidosNoAno } from "@/lib/leituras";

const L = (dia: string, paginas: number) => ({ dia, paginas });

describe("ofensiva", () => {
  it("vazia", () => expect(ofensiva([], 10, "2026-03-10")).toEqual({ atual: 0, recorde: 0, hojeOk: false, hoje: 0 }));
  it("hoje bateu", () => {
    const o = ofensiva([L("2026-03-09", 10), L("2026-03-10", 6), L("2026-03-10", 5)], 10, "2026-03-10");
    expect(o).toMatchObject({ atual: 2, hojeOk: true, hoje: 11 });
  });
  it("hoje não bateu mas ontem sim: segue viva", () => {
    const o = ofensiva([L("2026-03-08", 10), L("2026-03-09", 12), L("2026-03-10", 3)], 10, "2026-03-10");
    expect(o).toMatchObject({ atual: 2, hojeOk: false, hoje: 3 });
  });
  it("ontem não bateu: zera", () => {
    expect(ofensiva([L("2026-03-08", 10), L("2026-03-09", 4)], 10, "2026-03-10").atual).toBe(0);
  });
  it("buraco no meio quebra a sequência e guarda o recorde", () => {
    const o = ofensiva([L("2026-03-01", 10), L("2026-03-02", 10), L("2026-03-03", 10), L("2026-03-05", 10), L("2026-03-06", 10)], 10, "2026-03-06");
    expect(o.atual).toBe(2);
    expect(o.recorde).toBe(3);
  });
  it("vira o mês e o ano", () => {
    const o = ofensiva([L("2026-12-30", 10), L("2026-12-31", 10), L("2027-01-01", 10), L("2027-01-02", 10)], 10, "2027-01-02");
    expect(o.atual).toBe(4);
    const f = ofensiva([L("2026-02-27", 10), L("2026-02-28", 10), L("2026-03-01", 10)], 10, "2026-03-01");
    expect(f.atual).toBe(3);
  });
  it("ano bissexto", () => expect(ofensiva([L("2028-02-28", 10), L("2028-02-29", 10), L("2028-03-01", 10)], 10, "2028-03-01").atual).toBe(3));
  it("meta 0 não trava nem divide por zero", () => {
    expect(ofensiva([], 0, "2026-03-10").atual).toBe(0);
    expect(ofensiva([L("2026-03-10", 1)], 0, "2026-03-10").atual).toBe(1);
    expect(percentual(5, 0)).toBe(0);
    expect(metaSegura(0)).toBe(1);
    expect(metaSegura(NaN)).toBe(10);
  });
  it("ignora registros inválidos", () => {
    expect(paginasPorDia([L("lixo", 5), L("2026-03-10", -3), L("2026-03-10", NaN), L("2026-03-10", 4)])).toEqual({ "2026-03-10": 4 });
  });
});

describe("registrarPaginas / desfazerPaginas", () => {
  it("soma páginas", () => {
    expect(registrarPaginas({ paginas: 100, lidas: 10, status: "lendo" }, 20, "2026-03-10")).toEqual({ paginas: 20, terminou: false, patch: { lidas: 30 } });
  });
  it("na última página vira lido com fim", () => {
    const r = registrarPaginas({ paginas: 100, lidas: 90, status: "lendo" }, 10, "2026-03-10");
    expect(r).toEqual({ paginas: 10, terminou: true, patch: { lidas: 100, status: "lido", fim: "2026-03-10" } });
  });
  it("páginas acima do total são limitadas", () => {
    const r = registrarPaginas({ paginas: 100, lidas: 95, status: "lendo" }, 50, "2026-03-10");
    expect(r?.paginas).toBe(5);
    expect(r?.patch.lidas).toBe(100);
  });
  it("livro já completo ou entrada ruim não registra", () => {
    expect(registrarPaginas({ paginas: 100, lidas: 100 }, 5, "2026-03-10")).toBeNull();
    expect(registrarPaginas({ paginas: 100, lidas: 0 }, 0, "2026-03-10")).toBeNull();
    expect(registrarPaginas({ paginas: 100, lidas: 0 }, NaN, "2026-03-10")).toBeNull();
  });
  it("livro sem total nunca termina sozinho", () => {
    expect(registrarPaginas({ lidas: 5 }, 7, "2026-03-10")).toEqual({ paginas: 7, terminou: false, patch: { lidas: 12 } });
  });
  it("desfazer devolve as páginas e reabre livro lido", () => {
    expect(desfazerPaginas({ paginas: 100, lidas: 30, status: "lendo" }, 20)).toEqual({ lidas: 10 });
    expect(desfazerPaginas({ paginas: 100, lidas: 100, status: "lido" }, 10)).toEqual({ lidas: 90, status: "lendo", fim: "" });
    expect(desfazerPaginas({ paginas: 100, lidas: 5, status: "lendo" }, 50)).toEqual({ lidas: 0 });
  });
});

describe("capa e utilidades", () => {
  it("só http(s)", () => {
    expect(capaValida("https://exemplo.com/a.jpg")).toBe("https://exemplo.com/a.jpg");
    expect(capaValida("http://exemplo.com/a.jpg")).toBeNull();
    expect(capaValida("https://exemplo.com/a.jpg")).toBeTruthy();
    for (const ruim of ["javascript:alert(1)", "data:text/html,<b>", "ftp://x.com/a", "//x.com/a", "abc", "", "  ", 5, null, "https://" + "a".repeat(600) + ".com"]) expect(capaValida(ruim)).toBeNull();
  });
  it("cor e inicial estáveis", () => {
    expect(matizCapa("Dom Casmurro")).toBe(matizCapa("Dom Casmurro"));
    expect(matizCapa("Dom Casmurro")).toBeGreaterThanOrEqual(0);
    expect(matizCapa("Dom Casmurro")).toBeLessThan(360);
    expect(inicialCapa("  água")).toBe("Á");
    expect(inicialCapa("")).toBe("?");
  });
  it("lerPaginas", () => {
    expect(lerPaginas("12")).toBe(12);
    expect(lerPaginas("1.234")).toBe(1234);
    for (const r of ["0", "-3", "abc", "", "1,5", "1e3"]) expect(lerPaginas(r)).toBeNull();
  });
  it("datas e config", () => {
    expect(hojeSP(new Date("2026-03-10T02:30:00Z"))).toBe("2026-03-09");
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(configLeitura(undefined)).toEqual({ metaDia: 10, metaAno: 12 });
    expect(configLeitura({ metaDia: 0, metaAno: 20 })).toEqual({ metaDia: 1, metaAno: 20 });
  });
  it("livros lidos no ano", () => {
    expect(livrosLidosNoAno([{ id: "1", titulo: "a", status: "lido", fim: "2026-02-01" }, { id: "2", titulo: "b", status: "lido", fim: "2025-02-01" }, { id: "3", titulo: "c", status: "lendo", fim: "2026-01-01" }], 2026)).toBe(1);
  });
});
