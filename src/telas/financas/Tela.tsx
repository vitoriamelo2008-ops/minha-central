"use client";
import type { PropsTela } from "@/telas/tipos";
import { Geral } from "./Geral";
import { DiaADia } from "./DiaADia";
import { Marcas } from "./Marcas";
import { Cartoes } from "./Cartoes";
import { Dividas } from "./Dividas";
import { Metas } from "./Metas";
import { Investir } from "./Investir";
import { Milhas } from "./Milhas";

export function Tela({ sub, modo }: PropsTela) {
  switch (sub) {
    case "dia-a-dia": return <DiaADia modo={modo} />;
    case "cartoes": return <Cartoes modo={modo} />;
    case "dividas": return <Dividas modo={modo} />;
    case "metas": return <Metas modo={modo} />;
    case "investir": return <Investir modo={modo} />;
    case "milhas": return <Milhas modo={modo} />;
    case "marcas": return <Marcas modo={modo} />;
    default: return <Geral modo={modo} />;
  }
}
