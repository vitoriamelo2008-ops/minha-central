import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { caminhoInterno } from "@/lib/acesso";
import { configSupabase } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

const TIPOS: EmailOtpType[] = ["magiclink", "email", "signup"];

/** Destino do link mágico: troca o código do e-mail por uma sessão. Funciona mesmo se o e-mail abrir em outro navegador. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;
  const proximo = caminhoInterno(searchParams.get("next"));

  if (configSupabase() && tokenHash && tipo && TIPOS.includes(tipo)) {
    try {
      const supabase = await criarClienteServidor();
      const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash });
      if (!error) return NextResponse.redirect(new URL(proximo, origin));
    } catch { /* cai no aviso abaixo */ }
  }
  return NextResponse.redirect(new URL("/entrar?erro=link", origin));
}
