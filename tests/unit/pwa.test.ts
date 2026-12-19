import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import manifest from "@/app/manifest";
import { config } from "@/proxy";

const raiz = process.cwd();
const ler = (p: string) => readFileSync(join(raiz, p), "utf8");

describe("manifest", () => {
  const m = manifest();
  it("tem os campos de app instalável", () => {
    expect(m.name).toBe("Minha central");
    expect(m.short_name).toBe("Meu cantinho");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/inicio");
    expect(m.lang).toBe("pt-BR");
    expect(m.orientation).toBe("any");
    expect(m.theme_color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(m.background_color).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
  it("tem ícones 192, 512 e maskable", () => {
    const i = m.icons ?? [];
    expect(i.some((x) => x.sizes === "192x192")).toBe(true);
    expect(i.some((x) => x.sizes === "512x512" && x.purpose === "any")).toBe(true);
    expect(i.some((x) => x.sizes === "512x512" && x.purpose === "maskable")).toBe(true);
  });
});

describe("ícones", () => {
  const casos: [string, number][] = [
    ["public/icons/icon-192.png", 192],
    ["public/icons/icon-512.png", 512],
    ["public/icons/icon-maskable-512.png", 512],
    ["public/icons/apple-touch-icon.png", 180],
  ];
  it.each(casos)("%s tem %i px", async (arq, lado) => {
    const meta = await sharp(join(raiz, arq)).metadata();
    expect(meta.format).toBe("png");
    expect(meta.width).toBe(lado);
    expect(meta.height).toBe(lado);
  });
});

describe("service worker", () => {
  const sw = ler("public/sw.js");
  it("não menciona supabase nem guarda dados de sessão", () => {
    expect(sw.toLowerCase()).not.toContain("supabase");
  });
  it("exclui /auth, /entrar, /sair e /api do cache", () => {
    expect(sw).toMatch(/startsWith\("\/auth"\)/);
    expect(sw).toContain('"/entrar"');
    expect(sw).toContain('"/sair"');
    expect(sw).toMatch(/startsWith\("\/api"\)/);
  });
  it("só deixa estáticos entrarem no cache e ignora outras origens", () => {
    expect(sw).toContain("/_next/static/");
    expect(sw).toContain("/adesivos/");
    expect(sw).toContain("self.location.origin");
    expect(sw).toContain("/offline.html");
  });
  it("versiona o cache e apaga os antigos", () => {
    expect(sw).toMatch(/const VERSAO = "v\d+"/);
    expect(sw).toContain("caches.delete");
  });
  it("página offline em português", () => {
    expect(ler("public/offline.html")).toContain("Sem internet agora. Seus dados estão salvos; tente de novo quando voltar.");
  });
});

describe("proxy deixa os arquivos do app abertos", () => {
  const re = new RegExp("^" + config.matcher[0] + "$");
  it.each(["/manifest.webmanifest", "/sw.js", "/offline.html", "/icons/icon-192.png", "/adesivos/estrela.svg"])("%s não passa pelo proxy", (p) => {
    expect(re.test(p)).toBe(false);
  });
  it.each(["/inicio", "/financas", "/entrar", "/"])("%s continua passando pelo proxy", (p) => {
    expect(re.test(p)).toBe(true);
  });
});
