"use client";
import { useRef, useState } from "react";

/** Evita toque duplo: enquanto uma ação está salvando, outra igual é ignorada (trava imediata via ref). */
export function useOcupado() {
  const trava = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  async function rodar<T>(fn: () => Promise<T>): Promise<T | undefined> {
    if (trava.current) return undefined;
    trava.current = true;
    setOcupado(true);
    try {
      return await fn();
    } finally {
      trava.current = false;
      setOcupado(false);
    }
  }
  return { ocupado, rodar };
}
