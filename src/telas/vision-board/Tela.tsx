"use client";
import type { PropsTela } from "@/telas/tipos";
import { FotosProvider } from "./FotosProvider";
import { Painel } from "./Painel";

export function Tela(_props: PropsTela) {
  void _props;
  return <FotosProvider><Painel /></FotosProvider>;
}
