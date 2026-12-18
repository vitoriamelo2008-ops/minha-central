"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Cliente do navegador (sessão em cookies). Só chame onde já se sabe que o Supabase está configurado. */
export function criarClienteNavegador() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
