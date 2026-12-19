export type Modo = "pessoal" | "negocios";
/** Props que a página entrega a cada tela de aba. `sub` já vem validado (existe em ABAS). */
export type PropsTela = { sub: string; modo: Modo };
