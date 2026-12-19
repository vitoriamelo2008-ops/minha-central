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

describe("caminhoInterno: caracteres de controle", () => {
  it("recusa tab, quebra de linha e barra invertida escondendo outro site", async () => {
    const { caminhoInterno } = await import("@/lib/acesso");
    for (const n of ["/\t/evil.com", "/\n/evil.com", "/\r/evil.com", "/a\\b", "/\\/evil.com"]) {
      expect(caminhoInterno(n)).toBe("/inicio");
    }
    expect(caminhoInterno("/financas?aba=dividas")).toBe("/financas?aba=dividas");
  });
  it("o resultado sempre aponta para a própria origem", async () => {
    const { caminhoInterno } = await import("@/lib/acesso");
    for (const n of ["/\t/evil.com", "/%09/evil.com", "//evil.com", "/ok"]) {
      expect(new URL(caminhoInterno(n), "https://meu.site").origin).toBe("https://meu.site");
    }
  });
});
