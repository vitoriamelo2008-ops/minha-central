"use client";
import type { PropsTela } from "@/telas/tipos";
import { Semana } from "./Semana";
import { Mes } from "./Mes";
import { Compromissos } from "./Compromissos";
import { Resumo } from "./Resumo";
import { Fechar } from "./Fechar";
import "./tela.css";

export function Tela({ sub }: PropsTela) {
  switch (sub) {
    case "mes": return <Mes />;
    case "compromissos": return <Compromissos />;
    case "resumo": return <Resumo />;
    case "fechar": return <Fechar />;
    default: return <Semana />;
  }
}
