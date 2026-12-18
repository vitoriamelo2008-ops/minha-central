import { describe, it, expect } from "vitest";
import { ABAS, acharAba, acharSub } from "@/config/abas";

describe("abas", () => {
  it("tem as 7 abas na ordem do briefing", () => {
    expect(ABAS.map((a) => a.id)).toEqual([
      "inicio", "agentes", "digital", "agenda", "leituras", "financas", "vision-board",
    ]);
  });
  it("tem as sub-abas combinadas", () => {
    const n = (id: string) => acharAba(id).subs?.length;
    expect(n("inicio")).toBe(3);
    expect(n("digital")).toBe(5);
    expect(n("agenda")).toBe(5);
    expect(n("financas")).toBe(8);
    expect(acharAba("agentes").subs).toBeUndefined();
  });
  it("aba inexistente cai em Início", () => {
    expect(acharAba("xyz").id).toBe("inicio");
    expect(acharAba(undefined).id).toBe("inicio");
  });
  it("sub-aba inválida cai na primeira", () => {
    expect(acharSub(acharAba("digital"), "nada")).toBe("pauta");
    expect(acharSub(acharAba("digital"), "shopee")).toBe("shopee");
    expect(acharSub(acharAba("agentes"), "x")).toBeUndefined();
  });
});
