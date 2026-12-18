import type { CSSProperties } from "react";

/** Fase estável (0 a 4) por nome, para os adesivos não se mexerem todos juntos. */
const fase = (nome: string) => [...nome].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;

type Props = { nome: string; tam?: number; giro?: number; className?: string; style?: CSSProperties };

/** Adesivo da Vic (SVG em /public/adesivos) com contorno branco recortado (classe .st). */
export function Adesivo({ nome, tam = 64, giro = 0, className = "", style }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/adesivos/${nome}.svg`}
      alt=""
      aria-hidden="true"
      width={tam}
      height={tam}
      className={`st ${className}`}
      style={{ width: tam, height: tam, transform: giro ? `rotate(${giro}deg)` : undefined, ["--fase" as string]: fase(nome), ...style }}
    />
  );
}
