"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { criarDados, type Dados, type Registro } from "@/lib/dados";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { configSupabase } from "@/lib/supabase/config";

const Ctx = createContext<Dados | null>(null);

export function DadosProvider({ children, dados }: { children: ReactNode; dados?: Dados }) {
  const [d] = useState<Dados>(() => dados ?? (configSupabase() ? criarDados(criarClienteNavegador()) : criarDadosMemoria()));
  return <Ctx.Provider value={d}>{children}</Ctx.Provider>;
}

export function useDados(): Dados {
  const d = useContext(Ctx);
  if (!d) throw new Error("useDados fora do DadosProvider");
  return d;
}

export function useColecao(col: string): { lista: Registro[]; carregando: boolean } {
  const d = useDados();
  const [estado, setEstado] = useState<{ lista: Registro[]; carregando: boolean }>({ lista: [], carregando: true });
  useEffect(() => d.listen(col, (lista) => setEstado({ lista, carregando: false })), [d, col]);
  return estado;
}
