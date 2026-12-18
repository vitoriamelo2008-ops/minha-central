import type { CSSProperties } from "react";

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
      style={{ width: tam, height: tam, transform: giro ? `rotate(${giro}deg)` : undefined, ...style }}
    />
  );
}
