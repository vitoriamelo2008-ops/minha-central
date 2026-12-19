"use client";
import type { PropsTela } from "@/telas/tipos";
import "./tela.css";
import { Pauta } from "./Pauta";
import { NovoPost } from "./NovoPost";
import { Numeros } from "./Numeros";
import { Clientes } from "./Clientes";
import { Shopee } from "./Shopee";

export function Tela({ sub }: PropsTela) {
  switch (sub) {
    case "novo-post": return <NovoPost />;
    case "numeros": return <Numeros />;
    case "clientes": return <Clientes />;
    case "shopee": return <Shopee />;
    default: return <Pauta />;
  }
}
