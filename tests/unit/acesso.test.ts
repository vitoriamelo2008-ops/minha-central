import { describe, it, expect } from "vitest";
import { config } from "@/proxy";
import { rotaPublica, caminhoInterno, normalizarEmail } from "@/lib/acesso";

describe("acesso", () => {
  it("só entrar, auth e sair são públicas", () => {
    expect(rotaPublica("/entrar")).toBe(true);
    expect(rotaPublica("/auth/confirmar")).toBe(true);
    expect(rotaPublica("/sair")).toBe(true);
    expect(rotaPublica("/inicio")).toBe(false);
    expect(rotaPublica("/financas")).toBe(false);
    expect(rotaPublica("/")).toBe(false);
    expect(rotaPublica("/entrarx")).toBe(false);
  });

  it("next só aceita caminho interno", () => {
    expect(caminhoInterno("/financas?aba=dividas")).toBe("/financas?aba=dividas");
    expect(caminhoInterno("//evil.com")).toBe("/inicio");
    expect(caminhoInterno("/\\evil.com")).toBe("/inicio");
    expect(caminhoInterno("https://evil.com")).toBe("/inicio");
    expect(caminhoInterno("javascript:alert(1)")).toBe("/inicio");
    expect(caminhoInterno(null)).toBe("/inicio");
    expect(caminhoInterno("")).toBe("/inicio");
    expect(caminhoInterno("/entrar")).toBe("/inicio");
  });

  it("e-mail é normalizado", () => {
    expect(normalizarEmail("  Vic@Exemplo.COM ")).toBe("vic@exemplo.com");
  });

  it("arquivos do PWA não passam pelo proxy (abrem sem login)", () => {
    const re = new RegExp("^" + config.matcher[0] + "$");
    for (const p of ["/manifest.webmanifest", "/sw.js", "/offline.html", "/icons/icon-512.png"]) expect(re.test(p)).toBe(false);
    expect(re.test("/inicio")).toBe(true);
  });
});
