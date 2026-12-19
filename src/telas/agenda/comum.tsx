"use client";
import { useState } from "react";
import { hojeSP, type Evento, type ItemSemana } from "@/lib/agenda";
import { useColecao } from "@/components/DadosProvider";
import type { Registro } from "@/lib/dados";

export function useHoje(): string {
  const [h] = useState(() => hojeSP());
  return h;
}

/** Roda uma gravação e guarda a mensagem de erro simples para mostrar em p[role=alert]. */
export function useAviso() {
  const [aviso, setAviso] = useState("");
  async function tentar(fn: () => Promise<unknown>): Promise<boolean> {
    setAviso("");
    try {
      await fn();
      return true;
    } catch (e) {
      setAviso(e instanceof Error && e.message ? e.message : "Não consegui salvar agora");
      return false;
    }
  }
  return { aviso, setAviso, tentar };
}

export const comoEventos = (l: Registro[]) => l.filter((x) => typeof x.texto === "string" && typeof x.dia === "string") as unknown as Evento[];
export const comoItens = (l: Registro[]) => l.filter((x) => typeof x.texto === "string" && typeof x.dia === "string") as unknown as ItemSemana[];

export function useAgenda() {
  const ev = useColecao("eventos");
  const it = useColecao("semana");
  return { eventos: comoEventos(ev.lista), itens: comoItens(it.lista), carregando: ev.carregando || it.carregando };
}

export function Aviso({ texto }: { texto: string }) {
  return texto ? <p role="alert" className="aviso">{texto}</p> : null;
}
