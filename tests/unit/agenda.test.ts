import { describe, it, expect } from "vitest";
import {
  inicioDaSemana, diasDaSemana, gradeDoMes, podeEncaixar, candidatos, ordenarEventos, separarEventos,
  resumoSemana, textoFechamento, normalizarHora, validarEvento, hojeSP, somarDias, limparTexto,
} from "@/lib/agenda";

describe("início da semana (segunda)", () => {
  it("domingo volta para a segunda anterior", () => expect(inicioDaSemana("2026-12-20")).toBe("2026-12-14"));
  it("segunda fica nela mesma", () => expect(inicioDaSemana("2026-12-14")).toBe("2026-12-14"));
  it("virada de ano", () => {
    expect(inicioDaSemana("2027-01-01")).toBe("2026-12-28");
    expect(inicioDaSemana("2026-12-31")).toBe("2026-12-28");
    expect(diasDaSemana("2026-12-28")).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  });
  it("dia inválido dá erro", () => expect(() => inicioDaSemana("abc")).toThrow());
  it("somarDias atravessa fevereiro bissexto", () => expect(somarDias("2028-02-28", 1)).toBe("2028-02-29"));
});

describe("hojeSP", () => {
  it("usa o fuso de São Paulo (02:00 UTC ainda é o dia anterior)", () => {
    expect(hojeSP(new Date("2026-03-10T02:00:00Z"))).toBe("2026-03-09");
    expect(hojeSP(new Date("2026-03-10T12:00:00Z"))).toBe("2026-03-10");
  });
});

describe("grade do mês", () => {
  it("fevereiro bissexto tem 29 dias", () => {
    const g = gradeDoMes(2028, 1).filter(Boolean);
    expect(g).toHaveLength(29);
    expect(g[28]).toBe("2028-02-29");
  });
  it("fevereiro comum tem 28", () => expect(gradeDoMes(2027, 1).filter(Boolean)).toHaveLength(28));
  it("mês que começa no domingo tem 6 vazios antes", () => {
    const g = gradeDoMes(2026, 2); // 1º de março de 2026 é domingo
    expect(g.slice(0, 6)).toEqual([null, null, null, null, null, null]);
    expect(g[6]).toBe("2026-03-01");
  });
  it("mês que começa na segunda não tem vazios antes", () => expect(gradeDoMes(2026, 5)[0]).toBe("2026-06-01"));
  it("sempre múltiplo de 7", () => { for (let m = 0; m < 12; m++) expect(gradeDoMes(2026, m).length % 7).toBe(0); });
});

describe("encaixar", () => {
  const tarefas = [{ id: "1", texto: "estudar", feito: false }, { id: "2", texto: "feita", feito: true }];
  const posts = [{ id: "9", titulo: "Reels", status: "ideia" }, { id: "8", titulo: "velho", status: "postado" }, { id: "7", status: "roteiro" }];
  it("lista só abertas e não postados", () => {
    expect(candidatos(tarefas, posts, []).map((c) => c.ref)).toEqual(["t1", "p9", "p7"]);
    expect(candidatos(tarefas, posts, []).find((c) => c.ref === "p7")?.texto).toBe("post");
  });
  it("item não pode ser encaixado duas vezes", () => {
    const col = [{ ref: "t1" }];
    expect(podeEncaixar("t1", col)).toBe(false);
    expect(podeEncaixar("p9", col)).toBe(true);
    expect(candidatos(tarefas, posts, col).map((c) => c.ref)).toEqual(["p9", "p7"]);
  });
  it("tolera coleções vazias", () => expect(candidatos([], [], [])).toEqual([]));
});

describe("compromissos", () => {
  const ev = [
    { id: "a", texto: "c", dia: "2026-03-10", hora: "15:00" },
    { id: "b", texto: "b", dia: "2026-03-10", hora: "09:00" },
    { id: "c", texto: "a", dia: "2026-03-09" },
    { id: "d", texto: "d", dia: "2026-03-10" },
  ];
  it("ordena por dia e hora, sem hora primeiro", () => expect(ordenarEventos(ev).map((e) => e.id)).toEqual(["c", "d", "b", "a"]));
  it("separa próximos e passados (hoje conta como próximo)", () => {
    const r = separarEventos(ev, "2026-03-10");
    expect(r.proximos.map((e) => e.id)).toEqual(["d", "b", "a"]);
    expect(r.passados.map((e) => e.id)).toEqual(["c"]);
  });
  it("ignora evento sem dia válido", () => expect(separarEventos([{ dia: "x" }], "2026-03-10")).toEqual({ proximos: [], passados: [] }));
});

describe("hora e validação", () => {
  it("aceita vazia e válidas", () => { expect(normalizarHora("")).toBe(""); expect(normalizarHora("00:00")).toBe("00:00"); expect(normalizarHora("23:59")).toBe("23:59"); });
  it("rejeita inválidas", () => { for (const h of ["24:00", "12:60", "9:30", "ab:cd", "12:3"]) expect(normalizarHora(h)).toBeNull(); });
  it("evento com hora inválida é rejeitado", () => {
    const r = validarEvento({ texto: "dentista", dia: "2026-03-10", hora: "25:00" });
    expect(r.ok).toBe(false);
  });
  it("evento sem texto ou com dia inválido é rejeitado", () => {
    expect(validarEvento({ texto: "  ", dia: "2026-03-10" }).ok).toBe(false);
    expect(validarEvento({ texto: "x", dia: "2026-02-30" }).ok).toBe(false);
  });
  it("evento válido sai limpo", () => expect(validarEvento({ texto: "  dentista  ", dia: "2026-03-10", hora: "14:30" })).toEqual({ ok: true, evento: { texto: "dentista", dia: "2026-03-10", hora: "14:30" } }));
  it("corta texto longo", () => expect(limparTexto("a".repeat(300))?.length).toBe(140));
});

describe("resumo e fechamento", () => {
  it("semana vazia não divide por zero", () => {
    const r = resumoSemana([]);
    expect(r).toMatchObject({ total: 0, feitos: 0, pct: 0 });
    expect(r.porTipo.every((t) => t.total === 0)).toBe(true);
  });
  it("conta por tipo; tipo desconhecido vira outro", () => {
    const r = resumoSemana([{ tipo: "post", feito: true }, { tipo: "tarefa" }, { tipo: "x", feito: true }]);
    expect(r.pct).toBe(67);
    expect(r.porTipo.find((t) => t.tipo === "outro")).toEqual({ tipo: "outro", total: 1, feitos: 1 });
  });
  it("texto do fechamento é honesto", () => {
    const t = textoFechamento([
      { texto: "Reels", tipo: "post", feito: true },
      { texto: "estudar", tipo: "tarefa", feito: false },
    ], "foi corrida");
    expect(t).toContain("Você concluiu 1 de 2 itens (50%).");
    expect(t).toContain("Posts: 1 de 1 feitos.");
    expect(t).toContain("Tarefas: 0 de 1 feitos.");
    expect(t).toContain("Ficou para trás: estudar.");
    expect(t).toContain("Seu resumo: foi corrida");
    expect(t).not.toContain("Shopee");
  });
  it("fechamento de semana vazia", () => expect(textoFechamento([])).toBe("Nenhum item foi planejado nesta semana."));
  it("tudo feito", () => expect(textoFechamento([{ texto: "a", tipo: "tarefa", feito: true }])).toContain("Tudo o que você planejou foi concluído."));
});
