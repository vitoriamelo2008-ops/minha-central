// Dados só de desenho: os agentes ficam em stand-by (nada roda de verdade).
export type Agente = { emoji: string; nome: string; descricao: string };
export type Setor = { id: string; nome: string; cor: "butter" | "lilac" | "rose" | "mint"; adesivo: string; agentes: Agente[] };
const ag = (a: string[]): Agente => ({ emoji: a[0], nome: a[1], descricao: a[2] });
export const CHEFE: Agente = ag(["👑","A chefe","Recebe seu pedido, decide quem resolve e junta tudo num resultado só"]);
export const SETORES: Setor[] = [
  { id: "conteudo", nome: "Conteúdo", cor: "butter", adesivo: "estrela", agentes: [["🔎","Pesquisadora de tendências","Acha o que está em alta no TikTok, Instagram e na psicologia"],["✍️","Roteirista","Escreve roteiros com gancho nos primeiros 3 segundos"],["🎠","Designer de carrossel","Monta os slides e o texto de cada um"],["💬","Legendas e hashtags","Fecha o post com legenda no seu tom"]].map(ag) },
  { id: "clientes", nome: "Clientes", cor: "lilac", adesivo: "borboleta-azul", agentes: [["🛍️","Atendimento Mvic","Rascunha respostas e avisos da loja"],["📋","Relatório do cliente","Resume o mês de cada cliente em uma página"]].map(ag) },
  { id: "vendas", nome: "Vendas", cor: "rose", adesivo: "laco", agentes: [["🧺","Garimpeira Shopee","Separa produtos pros 12–15 vídeos do dia"],["📣","Postadora de ofertas","Prepara as mensagens do grupo de ofertas"]].map(ag) },
  { id: "numeros", nome: "Números", cor: "mint", adesivo: "brilho-dourado", agentes: [["📈","Analista de redes","Lê os números de cada conta e diz o que mudou"],["💰","Contadora","Organiza gastos, faturas e metas (vem do Porquim IA e dos extratos)"]].map(ag) },
];
