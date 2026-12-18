import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NumeroPix } from "@/components/NumeroPix";

describe("NumeroPix", () => {
  it("desenha pontos e expõe o texto para leitor de tela", () => {
    const html = renderToStaticMarkup(<NumeroPix texto="12" />);
    expect(html).toContain('aria-label="12"');
    expect(html).toContain('role="img"');
    // "1" tem 10 pontos e "2" tem 14 na matriz 5x7
    expect((html.match(/<circle/g) ?? []).length).toBe(24);
  });
  it("caractere desconhecido vira espaço, sem quebrar", () => {
    const html = renderToStaticMarkup(<NumeroPix texto="?" />);
    expect((html.match(/<circle/g) ?? []).length).toBe(0);
  });
});
