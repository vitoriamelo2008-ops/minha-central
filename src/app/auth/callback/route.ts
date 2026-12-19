import { NextResponse, type NextRequest } from "next/server";
import { caminhoInterno } from "@/lib/acesso";
import { configSupabase } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Destino do link do e-mail PADRÃO do Supabase (sem modelo personalizado): troca o `code` por uma sessão.
 * Exige abrir o link no mesmo navegador em que o e-mail foi pedido; se não der, o aviso manda pedir outro.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const codigo = searchParams.get("code");
  const proximo = caminhoInterno(searchParams.get("next"));

  if (configSupabase() && codigo) {
    try {
      const supabase = await criarClienteServidor();
      const { error } = await supabase.auth.exchangeCodeForSession(codigo);
      if (!error) return NextResponse.redirect(new URL(proximo, origin));
    } catch { /* cai no aviso abaixo */ }
  }
  return NextResponse.redirect(new URL("/entrar?erro=link", origin));
}
