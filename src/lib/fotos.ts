import type { SupabaseClient } from "@supabase/supabase-js";

export interface Fotos {
  enviar(arquivo: Blob, nome: string): Promise<string>;
  urlDe(caminho: string): Promise<string>;
  apagar(caminho: string): Promise<void>;
}

export const LIMITE_FOTO = 5 * 1024 * 1024;
export const LADO_MAXIMO = 1600;
const EXTENSOES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Extensão segura a partir do tipo (nunca do nome do arquivo). Lança erro simples se não puder. */
export function extensaoDe(tipo: string): string {
  const e = EXTENSOES[String(tipo).toLowerCase()];
  if (!e) throw new Error("Use uma foto JPG, PNG ou WEBP");
  return e;
}

/** Valida tipo e tamanho; devolve a extensão. */
export function validarFoto(arquivo: Blob): string {
  const ext = extensaoDe(arquivo.type);
  if (arquivo.size > LIMITE_FOTO) throw new Error("Essa foto passa de 5 MB");
  if (arquivo.size === 0) throw new Error("Essa foto está vazia");
  return ext;
}

/** Só aceita caminhos no formato <pasta>/<uuid>.<ext> (protege contra '..' e barras). */
const CAMINHO_OK = /^[A-Za-z0-9_-]{1,64}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export type ClienteFotos = Pick<SupabaseClient, "storage" | "auth">;

const VALIDADE_S = 300; // link assinado: 5 minutos
const CACHE_MS = 240_000; // reaproveitado por 4 minutos

export function criarFotosSupabase(sb: ClienteFotos): Fotos {
  const bucket = () => sb.storage.from("fotos");
  const cache = new Map<string, { url: string; ate: number }>();
  return {
    async enviar(arquivo, _nome) {
      void _nome; // o nome nunca entra no caminho
      const ext = validarFoto(arquivo);
      const { data } = await sb.auth.getUser();
      const uid = data?.user?.id;
      if (!uid) throw new Error("Entre na sua conta para subir fotos");
      const caminho = `${uid}/${crypto.randomUUID()}.${ext}`;
      const { error } = await bucket().upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
      if (error) throw new Error("Não consegui enviar a foto agora");
      return caminho;
    },
    async urlDe(caminho) {
      const c = cache.get(caminho);
      if (c && c.ate > Date.now()) return c.url;
      if (!CAMINHO_OK.test(caminho)) throw new Error("Foto inválida");
      const { data, error } = await bucket().createSignedUrl(caminho, VALIDADE_S);
      if (error || !data?.signedUrl) throw new Error("Não consegui abrir a foto");
      cache.set(caminho, { url: data.signedUrl, ate: Date.now() + CACHE_MS });
      return data.signedUrl;
    },
    async apagar(caminho) {
      if (!CAMINHO_OK.test(caminho)) throw new Error("Foto inválida");
      const { error } = await bucket().remove([caminho]);
      if (error) throw new Error("Não consegui apagar a foto agora");
      cache.delete(caminho);
    },
  };
}

/** Versão só na memória (prévia sem Supabase e testes). */
export function criarFotosMemoria(): Fotos {
  const guardadas = new Map<string, Blob>();
  const urls = new Map<string, string>();
  return {
    async enviar(arquivo, _nome) {
      void _nome;
      const ext = validarFoto(arquivo);
      const caminho = `memoria/${crypto.randomUUID()}.${ext}`;
      guardadas.set(caminho, arquivo);
      return caminho;
    },
    async urlDe(caminho) {
      const b = guardadas.get(caminho);
      if (!b) throw new Error("Não achei a foto");
      let u = urls.get(caminho);
      if (!u) urls.set(caminho, (u = URL.createObjectURL(b)));
      return u;
    },
    async apagar(caminho) {
      guardadas.delete(caminho);
      const u = urls.get(caminho);
      if (u) URL.revokeObjectURL(u);
      urls.delete(caminho);
    },
  };
}

/** Reduz para no máximo `max` px de lado (JPEG). Se qualquer coisa falhar, devolve o arquivo original. */
export async function reduzirImagem(arquivo: Blob, max = LADO_MAXIMO): Promise<Blob> {
  let url = "";
  try {
    url = URL.createObjectURL(arquivo);
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => erro(new Error("imagem"));
      im.src = url;
    });
    const maior = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
    if (!maior || maior <= max) return arquivo;
    const k = max / maior;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round((img.naturalWidth || img.width) * k));
    c.height = Math.max(1, Math.round((img.naturalHeight || img.height) * k));
    const ctx = c.getContext("2d");
    if (!ctx) return arquivo;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const saida = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    return saida && saida.size > 0 ? saida : arquivo;
  } catch {
    return arquivo;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
