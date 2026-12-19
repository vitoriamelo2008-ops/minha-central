import type { ComponentType } from "react";
import type { PropsTela } from "./tipos";
import { Tela as Financas } from "./financas/Tela";
import { Tela as Leituras } from "./leituras/Tela";
import { Tela as Agenda } from "./agenda/Tela";
import { Tela as Digital } from "./digital/Tela";
import { Tela as VisionBoard } from "./vision-board/Tela";

/** Telas por aba. Início e Agentes são feitas à parte em `app/[aba]/page.tsx`. */
export const TELAS: Record<string, ComponentType<PropsTela>> = {
  financas: Financas,
  leituras: Leituras,
  agenda: Agenda,
  digital: Digital,
  "vision-board": VisionBoard,
};
