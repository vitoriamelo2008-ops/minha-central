import "server-only";
import { createHash, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { configSupabase } from "@/lib/supabase/config";

export async function clienteSupabaseServidor() {
  const cfg = configSupabase();
  if (!cfg) throw new Error("Supabase não configurado.");
  const jar = await cookies();
  return createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items) => {
        try { items.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
      },
    },
  });
}

function chaveCriptografia(): Buffer {
  const raw = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("Falta configurar GOOGLE_TOKEN_ENCRYPTION_KEY na Vercel.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY precisa representar 32 bytes em base64.");
  return key;
}

export function criptografarToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", chaveCriptografia(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((b) => b.toString("base64url")).join(".");
}

export function descriptografarToken(valor: string): string {
  const [iv, tag, encrypted] = valor.split(".").map((v) => Buffer.from(v, "base64url"));
  if (!iv || !tag || !encrypted) throw new Error("Token armazenado inválido.");
  const decipher = createDecipheriv("aes-256-gcm", chaveCriptografia(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export function idEventoGoogle(id: string): string {
  return "gcal_" + createHash("sha256").update(id).digest("hex").slice(0, 48);
}

export function dataEmSaoPaulo(valor: string): { dia: string; hora?: string } {
  const d = new Date(valor);
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => partes.find((p) => p.type === t)?.value ?? "";
  return { dia: get("year") + "-" + get("month") + "-" + get("day"), hora: get("hour") + ":" + get("minute") };
}
