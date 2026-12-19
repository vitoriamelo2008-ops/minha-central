import { describe, it, expect } from "vitest";
import { abertas, diasPara2027, fraseDoDia, FRASES, limparTexto, ordenarTarefas, type Tarefa } from "@/lib/inicio";

const t = (id: string, feito: boolean, criado: number): Tarefa => ({ id, texto: id, feito, criado });

describe("inicio", () => {
  it("ordena abertas antes de feitas, mais antigas primeiro, sem mudar o original", () => {
    const l = [t("c", true, 1), t("b", false, 3), t("a", false, 2)];
    expect(ordenarTarefas(l).map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(l.map((x) => x.id)).toEqual(["c", "b", "a"]);
  });
  it("limparTexto", () => {
    expect(limparTexto("   ", 140)).toBeNull();
    expect(limparTexto(" oi ", 140)).toBe("oi");
    expect(limparTexto("a".repeat(200), 140)?.length).toBe(140);
  });
  it("fraseDoDia é estável no dia e muda no outro", () => {
    expect(fraseDoDia(new Date(2026, 11, 19))).toBe(fraseDoDia(new Date(2026, 11, 19)));
    expect(fraseDoDia(new Date(2026, 11, 19))).not.toBe(fraseDoDia(new Date(2026, 11, 20)));
  });
  it("abertas conta só as não feitas", () => {
    expect(abertas([t("a", false, 1), t("b", true, 2), t("c", false, 3)])).toBe(2);
  });
  it("FRASES tem pelo menos 10 e nenhuma vazia", () => {
    expect(FRASES.length).toBeGreaterThanOrEqual(10);
    expect(FRASES.every((f) => f.trim().length > 0)).toBe(true);
  });
  it("diasPara2027", () => {
    expect(diasPara2027(new Date(2026, 11, 19))).toBe(13);
    expect(diasPara2027(new Date(2027, 5, 1))).toBe(0);
  });
});

describe("agoraSP", () => {
  it("devolve um Date cujos campos locais são a hora de São Paulo", async () => {
    const { agoraSP } = await import("@/lib/inicio");
    const ref = new Date("2026-12-20T02:30:00Z"); // 23:30 de 19/12 em São Paulo (UTC-3)
    const d = agoraSP(ref);
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 19, 23]);
  });
});
