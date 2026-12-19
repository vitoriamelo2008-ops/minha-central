import { describe, it, expect, vi } from "vitest";
import { criarFotosSupabase, criarFotosMemoria, validarFoto, reduzirImagem, LIMITE_FOTO, type ClienteFotos } from "@/lib/fotos";

const UID = "11111111-2222-3333-4444-555555555555";
function falso(opcoes: { erroUpload?: boolean } = {}) {
  const guardados = new Map<string, Blob>();
  const bucket = {
    upload: vi.fn(async (caminho: string, b: Blob) => {
      if (opcoes.erroUpload) return { data: null, error: { message: "x" } };
      guardados.set(caminho, b);
      return { data: { path: caminho }, error: null };
    }),
    createSignedUrl: vi.fn(async (c: string) => ({ data: { signedUrl: "https://x/" + c + "?t=1" }, error: null })),
    remove: vi.fn(async (cs: string[]) => { cs.forEach((c) => guardados.delete(c)); return { data: [], error: null }; }),
  };
  const sb = { storage: { from: vi.fn(() => bucket) }, auth: { getUser: async () => ({ data: { user: { id: UID } }, error: null }) } } as unknown as ClienteFotos;
  return { sb, bucket, guardados };
}
const img = (tipo = "image/png", tam = 10) => new Blob([new Uint8Array(tam)], { type: tipo });

describe("fotos (Supabase)", () => {
  it("caminho começa com o id do usuário e usa só uuid + extensão", async () => {
    const { sb, guardados } = falso();
    const c = await criarFotosSupabase(sb).enviar(img("image/jpeg"), "../../etc/passwd.png");
    expect(c).toMatch(new RegExp("^" + UID + "/[0-9a-f-]{36}\\.jpg$"));
    expect(c).not.toContain("passwd");
    expect(guardados.has(c)).toBe(true);
  });
  it("recusa extensão inválida e arquivo grande", async () => {
    const f = criarFotosSupabase(falso().sb);
    await expect(f.enviar(img("image/svg+xml"), "a.svg")).rejects.toThrow();
    await expect(f.enviar(img("application/pdf"), "a.png")).rejects.toThrow();
    await expect(f.enviar(img("image/png", LIMITE_FOTO + 1), "a.png")).rejects.toThrow(/5 MB/);
    expect(() => validarFoto(img("image/heic"))).toThrow();
  });
  it("falha do upload vira erro simples", async () => {
    await expect(criarFotosSupabase(falso({ erroUpload: true }).sb).enviar(img(), "a.png")).rejects.toThrow("Não consegui enviar a foto agora");
  });
  it("apagar remove o arquivo; urlDe usa cache", async () => {
    const { sb, bucket, guardados } = falso();
    const f = criarFotosSupabase(sb);
    const c = await f.enviar(img(), "a.png");
    await f.urlDe(c); await f.urlDe(c);
    expect(bucket.createSignedUrl).toHaveBeenCalledTimes(1);
    await f.apagar(c);
    expect(guardados.has(c)).toBe(false);
    await expect(f.apagar("../x.png")).rejects.toThrow();
    await expect(f.urlDe("../x.png")).rejects.toThrow();
  });
});

describe("fotos (memória)", () => {
  it("envia, devolve url e apaga", async () => {
    URL.createObjectURL = vi.fn(() => "blob:x"); URL.revokeObjectURL = vi.fn();
    const f = criarFotosMemoria();
    const c = await f.enviar(img(), "a.png");
    expect(await f.urlDe(c)).toBe("blob:x");
    await f.apagar(c);
    await expect(f.urlDe(c)).rejects.toThrow();
  });
});

describe("reduzirImagem", () => {
  it("devolve o original se a imagem não carrega", async () => {
    URL.createObjectURL = vi.fn(() => "blob:x"); URL.revokeObjectURL = vi.fn();
    class Falha { onload: (() => void) | null = null; onerror: (() => void) | null = null; set src(_: string) { queueMicrotask(() => this.onerror?.()); } }
    vi.stubGlobal("Image", Falha);
    const original = img();
    expect(await reduzirImagem(original)).toBe(original);
    vi.unstubAllGlobals();
  });
});
