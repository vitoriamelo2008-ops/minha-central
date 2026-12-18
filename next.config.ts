import type { NextConfig } from "next";

// App pessoal, renderizado por pedido: o gerador ligava cacheComponents, que exige envolver
// cada leitura de URL em Suspense. Desligado de propósito (decisão da fase 1).
const nextConfig: NextConfig = {};

export default nextConfig;
