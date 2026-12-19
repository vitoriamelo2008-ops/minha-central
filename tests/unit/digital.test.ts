import { describe, it, expect } from "vitest";
import {
  MARCAS, STATUS, avancar, voltar, validarIdeia, ideiaParaPost, parseNumero,
  sparkline, ultimosDias, chaveDia, totalMes, idShopee,
} from "@/lib/digital";

describe("MARCAS", () => {
  it("tem as 3 marcas e só a Mvic é cliente", () => {
    expect(MARCAS.map((m) => m.nome)).toEqual(["Mente em Cena", "Prisma", "Mvic"]);
    expect(MARCAS.filter((m) => m.cliente).map((m) => m.id)).toEqual(["mvic"]);
  });
});

describe("funil", () => {
  it("avança e volta respeitando os limites", () => {
    expect(STATUS).toEqual(["ideia", "roteiro", "gravado", "postado"]);
    expect(avancar("ideia")).toBe("roteiro");
    expect(avancar("gravado")).toBe("postado");
    expect(avancar("postado")).toBe("postado");
    expect(voltar("postado")).toBe("gravado");
    expect(voltar("roteiro")).toBe("ideia");
    expect(voltar("ideia")).toBe("ideia");
  });
  it("status desconhecido cai em ideia", () => {
    expect(avancar("xyz")).toBe("roteiro");
    expect(voltar("xyz")).toBe("ideia");
  });
});

describe("ideias", () => {
  it("rejeita vazia e só espaços; corta em 140", () => {
    expect(validarIdeia("")).toBeNull();
    expect(validarIdeia("   ")).toBeNull();
    expect(validarIdeia("  oi  ")).toBe("oi");
    expect(validarIdeia("a".repeat(300))).toHaveLength(140);
  });
  it("vira post em status ideia", () => {
    const p = ideiaParaPost({ titulo: "Ansiedade", marca: "mente", formato: "video" }, 5);
    expect(p).toEqual({ marca: "mente", titulo: "Ansiedade", formato: "video", status: "ideia", texto: "", criado: 5 });
  });
  it("vira post com marca/formato inválidos usa padrão", () => {
    const p = ideiaParaPost({ titulo: "x", marca: "zzz", formato: "??" }, 1);
    expect(p?.marca).toBe("mente");
    expect(p?.formato).toBe("video");
  });
  it("ideia sem título não vira post", () => {
    expect(ideiaParaPost({ titulo: "  " }, 1)).toBeNull();
  });
});

describe("parseNumero", () => {
  it("aceita vírgula brasileira", () => {
    expect(parseNumero("1.234,56")).toBe(1234.56);
    expect(parseNumero("12,5")).toBe(12.5);
    expect(parseNumero("300")).toBe(300);
  });
  it("rejeita vazio, texto, negativo", () => {
    expect(parseNumero("")).toBeNull();
    expect(parseNumero("abc")).toBeNull();
    expect(parseNumero("-3")).toBeNull();
    expect(parseNumero("1e999")).toBeNull();
  });
});

describe("sparkline", () => {
  it("0 pontos: vazio", () => {
    const s = sparkline([], 100, 20);
    expect(s.d).toBe("");
    expect(s.pontos).toEqual([]);
  });
  it("só nulos: vazio", () => {
    expect(sparkline([null, null], 100, 20).d).toBe("");
  });
  it("1 ponto: um ponto no meio, sem NaN", () => {
    const s = sparkline([5], 100, 20);
    expect(s.pontos).toHaveLength(1);
    expect(s.d).not.toMatch(/NaN/);
    expect(s.pontos[0].x).toBe(50);
  });
  it("14 pontos: caminho com 14 vértices e sem NaN", () => {
    const v = Array.from({ length: 14 }, (_, i) => i * 3);
    const s = sparkline(v, 140, 40);
    expect(s.pontos).toHaveLength(14);
    expect(s.d).not.toMatch(/NaN/);
    expect(s.d.match(/[ML]/g)).toHaveLength(14);
    expect(s.pontos[13].y).toBeLessThan(s.pontos[0].y);
  });
  it("valores iguais: linha reta no meio, sem NaN", () => {
    const s = sparkline([7, 7, 7], 100, 20);
    expect(s.d).not.toMatch(/NaN/);
    expect(new Set(s.pontos.map((p) => p.y)).size).toBe(1);
  });
  it("dias sem dado quebram a linha", () => {
    const s = sparkline([1, null, 3], 100, 20);
    expect(s.pontos).toHaveLength(2);
    expect(s.d.match(/M/g)).toHaveLength(2);
  });
});

describe("ultimosDias", () => {
  it("14 dias terminando hoje, com null onde não há dado", () => {
    const hoje = new Date(2026, 11, 19);
    const docs = [{ id: "mente_2026-12-19", seguidores: 10 }, { id: "mente_2026-12-18", seguidores: 8 }, { id: "prisma_2026-12-19", seguidores: 99 }];
    const r = ultimosDias(docs, "mente", "seguidores", 14, hoje);
    expect(r).toHaveLength(14);
    expect(r[13]).toEqual({ dia: "2026-12-19", valor: 10 });
    expect(r[12].valor).toBe(8);
    expect(r[0].valor).toBeNull();
    expect(r[0].dia).toBe("2026-12-06");
  });
  it("atravessa o mês/ano", () => {
    const r = ultimosDias([], "mente", "seguidores", 3, new Date(2027, 0, 1));
    expect(r.map((x) => x.dia)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });
});

describe("shopee: total do mês", () => {
  const docs = [
    { id: idShopee("conta1", "2026-12-31"), comissao: 10.5 },
    { id: idShopee("conta1", "2026-12-01"), comissao: 4.5 },
    { id: idShopee("conta1", "2027-01-01"), comissao: 100 },
    { id: idShopee("conta2", "2026-12-15"), comissao: 7 },
    { id: idShopee("conta1", "2026-11-30"), comissao: 50 },
    { id: idShopee("conta1", "2026-12-10") },
  ];
  it("soma só a conta e o mês", () => {
    expect(totalMes(docs, "conta1", 2026, 12)).toBe(15);
    expect(totalMes(docs, "conta2", 2026, 12)).toBe(7);
  });
  it("virada de mês", () => {
    expect(totalMes(docs, "conta1", 2027, 1)).toBe(100);
    expect(totalMes(docs, "conta1", 2026, 11)).toBe(50);
  });
  it("sem registros dá 0", () => {
    expect(totalMes([], "conta1", 2026, 12)).toBe(0);
  });
  it("chaveDia usa dia local com zeros", () => {
    expect(chaveDia(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("parseNumero (ponto como decimal)", () => {
  it("'91.49' é 91,49 e não 9149; '12.5' é 12,5; '1.234,56' continua certo", async () => {
    const { parseNumero } = await import("@/lib/digital");
    expect(parseNumero("91.49")).toBe(91.49);
    expect(parseNumero("12.5")).toBe(12.5);
    expect(parseNumero("1.234,56")).toBe(1234.56);
    expect(parseNumero("1.234")).toBe(1234);
    expect(parseNumero("-3")).toBeNull();
    expect(parseNumero("abc")).toBeNull();
  });
});
