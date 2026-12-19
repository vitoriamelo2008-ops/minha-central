"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { criarFotosMemoria, criarFotosSupabase, reduzirImagem, type Fotos } from "@/lib/fotos";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { configSupabase } from "@/lib/supabase/config";

type Ctx = { fotos: Fotos; reduzir: (b: Blob) => Promise<Blob> };
const C = createContext<Ctx | null>(null);

export function FotosProvider({ children, fotos, reduzir }: { children: ReactNode; fotos?: Fotos; reduzir?: (b: Blob) => Promise<Blob> }) {
  const [v] = useState<Ctx>(() => ({
    fotos: fotos ?? (configSupabase() ? criarFotosSupabase(criarClienteNavegador()) : criarFotosMemoria()),
    reduzir: reduzir ?? ((b) => reduzirImagem(b)),
  }));
  return <C.Provider value={v}>{children}</C.Provider>;
}

function useCtx(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useFotos fora do FotosProvider");
  return v;
}
export const useFotos = (): Fotos => useCtx().fotos;
export const useReduzir = (): ((b: Blob) => Promise<Blob>) => useCtx().reduzir;
