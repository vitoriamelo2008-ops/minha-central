/** Devolve as chaves públicas do Supabase, ou null quando ainda não foram configuradas (app abre sem login). */
export function configSupabase(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}
