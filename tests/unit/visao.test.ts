import { describe, it, expect } from "vitest";
import { rotacaoDe, fraseDaVic, areaValida, AREAS } from "@/lib/visao";

describe("visao", () => {
  it("rotação é estável e leve", () => {
    expect(rotacaoDe("abc")).toBe(rotacaoDe("abc"));
    for (const id of ["a", "b", "c", "uuid-1234", "x".repeat(50)]) expect(Math.abs(rotacaoDe(id))).toBeLessThanOrEqual(3);
  });
  it("área desconhecida vira Outra", () => {
    expect(areaValida("Viagens")).toBe("Viagens");
    expect(areaValida("<b>")).toBe("Outra");
    expect(AREAS).toContain("Outra");
  });
  it("frase da Vic: nula sem afirmações, muda por dia", () => {
    expect(fraseDaVic([], new Date(2026, 11, 19))).toBeNull();
    const l = [{ texto: "a" }, { texto: "b" }, { texto: "c" }];
    expect(fraseDaVic(l, new Date(2026, 11, 19))).toBe("b");
    expect(fraseDaVic(l, new Date(2026, 11, 20))).toBe("c");
    expect(fraseDaVic([{ texto: "  " }], new Date())).toBeNull();
  });
});
