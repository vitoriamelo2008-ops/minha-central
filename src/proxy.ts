import type { NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/sessao";

export async function proxy(request: NextRequest) {
  return atualizarSessao(request);
}

export const config = {
  // Ignora arquivos estáticos (adesivos, imagens, ícones).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|icons/|adesivos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
