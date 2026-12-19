// Gera os ícones do app (PNG) a partir de um adesivo sobre fundo lilás/creme.
// Uso: node scripts/gerar-icones.mjs
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const saida = join(raiz, "public", "icons");
const adesivo = readFileSync(join(raiz, "public", "adesivos", "estrela.svg"));
const href = `data:image/svg+xml;base64,${adesivo.toString("base64")}`;

const LILAS = "#C9BBEE";
const CREME = "#FFF3E8";

/** tam = lado do PNG; proporcao = quanto do lado o adesivo ocupa (maskable usa menos: zona segura). */
function svg(tam, proporcao) {
  const s = tam * proporcao;
  const o = (tam - s) / 2;
  const r = tam * 0.34;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}">
<rect width="${tam}" height="${tam}" fill="${LILAS}"/>
<circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="${CREME}"/>
<image href="${href}" x="${o}" y="${o}" width="${s}" height="${s}"/></svg>`;
}

const alvos = [
  ["icon-192.png", 192, 0.62],
  ["icon-512.png", 512, 0.62],
  ["icon-maskable-512.png", 512, 0.5],
  ["apple-touch-icon.png", 180, 0.62],
];

mkdirSync(saida, { recursive: true });
for (const [nome, tam, prop] of alvos) {
  await sharp(Buffer.from(svg(tam, prop)), { density: 144 }).resize(tam, tam).flatten({ background: LILAS }).png().toFile(join(saida, nome));
  console.log("ok", nome);
}
