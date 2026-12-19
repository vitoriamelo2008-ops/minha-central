/** Rotas que abrem sem login. Todo o resto exige sessão. */
export function rotaPublica(pathname: string): boolean {
  return pathname === "/entrar" || pathname === "/sair" || pathname === "/auth" || pathname.startsWith("/auth/");
}

/** Evita redirecionar para outro site: só caminhos internos, nunca a própria tela de entrada. */
export function caminhoInterno(next: string | null | undefined, padrao = "/inicio"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return padrao;
  // tab, quebra de linha e barra invertida são "limpos" pelo navegador e podem virar "//outro-site"
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return padrao;
  if (next === "/entrar" || next.startsWith("/entrar?") || next.startsWith("/entrar/")) return padrao;
  return next;
}

export const normalizarEmail = (e: string) => e.trim().toLowerCase();
