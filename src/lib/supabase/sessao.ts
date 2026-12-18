import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { rotaPublica } from "@/lib/acesso";
import { configSupabase } from "./config";

/** Renova a sessão e manda quem não entrou para /entrar. Sem Supabase configurado, não bloqueia nada. */
export async function atualizarSessao(request: NextRequest) {
  const cfg = configSupabase();
  let resposta = NextResponse.next({ request });
  if (!cfg) return resposta;

  const supabase = createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, cabecalhos) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        Object.entries(cabecalhos ?? {}).forEach(([k, v]) => resposta.headers.set(k, v));
      },
    },
  });

  let logada = false;
  try {
    const { data } = await supabase.auth.getClaims();
    logada = Boolean(data?.claims?.sub);
  } catch {
    logada = false; // Supabase fora do ar ou sessão inválida: trata como não entrou
  }

  const { pathname, search } = request.nextUrl;
  if (!logada && !rotaPublica(pathname)) {
    const alvo = request.nextUrl.clone();
    alvo.pathname = "/entrar";
    alvo.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    const redirecionar = NextResponse.redirect(alvo);
    resposta.cookies.getAll().forEach((c) => redirecionar.cookies.set(c));
    return redirecionar;
  }
  if (logada && pathname === "/entrar") {
    const alvo = request.nextUrl.clone();
    alvo.pathname = "/inicio";
    alvo.search = "";
    return NextResponse.redirect(alvo);
  }
  return resposta;
}
