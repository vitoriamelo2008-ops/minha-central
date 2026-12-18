import type { NextConfig } from "next";

// App pessoal, renderizado por pedido: o gerador ligava cacheComponents, que exige envolver
// cada leitura de URL em Suspense. Desligado de propósito (decisão da fase 1).
const nextConfig: NextConfig = {
  // Os testes de login usam outra pasta de build para não pisar na principal.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
