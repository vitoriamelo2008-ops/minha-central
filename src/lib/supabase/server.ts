import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { configSupabase } from "./config";

/** Cliente do servidor com a sessão da Vic. Todas as consultas passam pelo RLS. */
export async function criarClienteServidor() {
  const cfg = configSupabase();
  if (!cfg) throw new Error("Supabase não configurado");
  const jar = await cookies();
  return createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(lista) {
        try { lista.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* Server Component: o proxy renova a sessão */ }
      },
    },
  });
}
