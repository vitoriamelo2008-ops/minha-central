import { NextRequest, NextResponse } from "next/server";
import { clienteSupabaseServidor, criptografarToken } from "@/lib/google-calendar/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const esperado = request.cookies.get("google_oauth_state")?.value;
  const destino = new URL("/integracoes/google", request.url);
  const limpar = (r: NextResponse) => { r.cookies.delete("google_oauth_state"); return r; };

  if (!state || !esperado || state !== esperado || !code) {
    destino.searchParams.set("erro", "A autorização expirou ou não pôde ser validada. Tente conectar novamente.");
    return limpar(NextResponse.redirect(destino));
  }

  try {
    const sb = await clienteSupabaseServidor();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return limpar(NextResponse.redirect(new URL("/entrar", request.url)));

    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) throw new Error("As credenciais Google ainda não foram configuradas na Vercel.");

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, redirect_uri: GOOGLE_REDIRECT_URI, grant_type: "authorization_code" }),
      cache: "no-store",
    });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok || !tokens.refresh_token) throw new Error("O Google não retornou a autorização necessária. Revogue o acesso da Minha Central na sua Conta Google e tente conectar novamente.");

    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { authorization: "Bearer " + tokens.access_token }, cache: "no-store" });
    const profile = profileResponse.ok ? await profileResponse.json() : {};
    const { error } = await sb.from("registros").upsert({
      col: "integracoes", id: "google_calendar",
      data: { provedor: "google_calendar", email: typeof profile.email === "string" ? profile.email : "", refresh_token: criptografarToken(tokens.refresh_token), conectado_em: new Date().toISOString() },
    }, { onConflict: "user_id,col,id" });
    if (error) throw new Error("Não foi possível salvar a conexão no banco.");
    destino.searchParams.set("conectado", "1");
  } catch (e) {
    destino.searchParams.set("erro", e instanceof Error ? e.message : "Falha ao conectar ao Google.");
  }
  return limpar(NextResponse.redirect(destino));
}
