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

export function useColecao(col: string): { lista: Registro[]; carregando: boolean; erro: boolean } {
  const d = useDados();
  const [estado, setEstado] = useState<{ lista: Registro[]; carregando: boolean; erro: boolean }>({ lista: [], carregando: true, erro: false });
  useEffect(() => d.listen(col, (lista, erro) => setEstado({ lista, carregando: false, erro: !!erro })), [d, col]);
  return estado;
}
