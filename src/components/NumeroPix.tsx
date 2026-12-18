import { PIXFONT } from "./pixfont";

/** Número pontilhado (matriz 5x7), como nos cartões do protótipo. */
export function NumeroPix({ texto, className = "" }: { texto: string; className?: string }) {
  const chars = String(texto).split("");
  const passo = 6;
  const w = chars.length * passo - 1;
  const pontos: React.ReactElement[] = [];
  chars.forEach((c, i) => {
    (PIXFONT[c] ?? PIXFONT[" "]).split(" ").forEach((linha, y) =>
      [...linha].forEach((b, x) => {
        if (b === "1") pontos.push(<circle key={`${i}-${x}-${y}`} cx={i * passo + x + 0.5} cy={y + 0.5} r={0.42} fill="currentColor" style={{ animationDelay: `${300 + i * 90 + (x + y) * 14}ms` }} />);
      }),
    );
  });
  return (
    <svg viewBox={`0 0 ${w} 7`} className={`pix ${className}`} role="img" aria-label={String(texto)} style={{ aspectRatio: `${w}/7` }}>
      {pontos}
    </svg>
  );
}
