"use client";
import type { PropsTela } from "@/telas/tipos";

// Esqueleto: será substituído pelo ajudante responsável (mantenha o nome e as props).
export function Tela({ sub }: PropsTela) {
  return <section className="card"><div className="hd"><h2>Vision board <i>{sub}</i></h2></div><p className="empty">Em construção.</p></section>;
}
