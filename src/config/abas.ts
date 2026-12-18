export type SubAba = { id: string; nome: string };
export type Aba = {
  id: string;
  nome: string;
  /** Conteúdo SVG (24x24, traço) do ícone do menu. */
  icone: string;
  /** Título da etiqueta: [parte reta, parte em itálico serifado]. */
  titulo: [string, string];
  subs?: SubAba[];
  vazio: string;
  adesivos: { nome: string; x: string; y: string; tam: number; giro: number }[];
};

export const ABAS: Aba[] = [
  {
    id: "inicio", nome: "Início", titulo: ["meu", "cantinho"],
    icone: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    subs: [{ id: "resumo", nome: "Resumo" }, { id: "tarefas", nome: "Tarefas" }, { id: "ver-depois", nome: "Pra ver depois" }],
    vazio: "Aqui vai ficar o resumo do seu dia: o que precisa de você, tarefas e a afirmação do dia.",
    adesivos: [{ nome: "borboleta-rosa", x: "88%", y: "6px", tam: 70, giro: 12 }, { nome: "lua", x: "2%", y: "70px", tam: 58, giro: -10 }],
  },
  {
    id: "agentes", nome: "Agentes", titulo: ["sua empresa de", "agentes"],
    icone: '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="17" r="3"/><path d="M9.5 9.5l1.5 5M14.5 9.5L13 14.5"/>',
    subs: [{ id: "mapa", nome: "Mapa" }, { id: "lista", nome: "Quem faz o quê" }, { id: "pedir", nome: "Pedir algo" }],
    vazio: "Os agentes ficam em stand-by por enquanto. Quando você liberar, a chefe distribui o trabalho e pede a sua aprovação.",
    adesivos: [{ nome: "laco", x: "90%", y: "8px", tam: 62, giro: 14 }],
  },
  {
    id: "digital", nome: "Digital", titulo: ["seu mundo", "digital"],
    icone: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
    subs: [{ id: "pauta", nome: "Pauta" }, { id: "novo-post", nome: "Novo post" }, { id: "numeros", nome: "Números" }, { id: "clientes", nome: "Clientes" }, { id: "shopee", nome: "Shopee" }],
    vazio: "Aqui vão ficar a pauta de tendências, os posts, os números das redes, os clientes e a Shopee.",
    adesivos: [{ nome: "margarida", x: "89%", y: "4px", tam: 66, giro: 10 }],
  },
  {
    id: "agenda", nome: "Agenda", titulo: ["sua", "agenda"],
    icone: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    subs: [{ id: "semana", nome: "Semana" }, { id: "mes", nome: "Mês" }, { id: "compromissos", nome: "Compromissos" }, { id: "resumo", nome: "Resumo" }, { id: "fechar", nome: "Fechar a semana" }],
    vazio: "Aqui vai ficar a sua semana, o mês, os compromissos e o fechamento da semana.",
    adesivos: [{ nome: "lua", x: "90%", y: "6px", tam: 62, giro: -8 }],
  },
  {
    id: "leituras", nome: "Leituras", titulo: ["minhas", "leituras"],
    icone: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v13"/>',
    vazio: "Aqui vão ficar a sua ofensiva de leitura, a estante com as capas e o histórico.",
    adesivos: [{ nome: "livro", x: "88%", y: "6px", tam: 64, giro: 8 }, { nome: "borboleta-rosa", x: "2%", y: "74px", tam: 54, giro: -14 }],
  },
  {
    id: "financas", nome: "Finanças", titulo: ["suas", "finanças"],
    icone: '<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7zM3 7l2-3h12M16 14h2"/>',
    subs: [{ id: "geral", nome: "Geral" }, { id: "dia-a-dia", nome: "Dia a dia" }, { id: "cartoes", nome: "Cartões" }, { id: "dividas", nome: "Dívidas" }, { id: "metas", nome: "Metas" }, { id: "investir", nome: "Investir" }, { id: "milhas", nome: "Milhas" }, { id: "marcas", nome: "Marcas" }],
    vazio: "Aqui vão ficar o dinheiro do mês, os gastos, cartões, dívidas, metas, investimentos e milhas.",
    adesivos: [{ nome: "laco", x: "89%", y: "6px", tam: 64, giro: 12 }, { nome: "margarida", x: "2%", y: "72px", tam: 52, giro: -10 }],
  },
  {
    id: "vision-board", nome: "Vision board", titulo: ["vision", "board"],
    icone: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    vazio: "Aqui vai ficar o mural de polaroids, as áreas da vida, os filmes e as afirmações rumo a 2027.",
    adesivos: [{ nome: "lua", x: "90%", y: "4px", tam: 66, giro: 10 }, { nome: "borboleta-rosa", x: "2%", y: "70px", tam: 54, giro: -12 }],
  },
];

export function acharAba(id?: string): Aba {
  return ABAS.find((a) => a.id === id) ?? ABAS[0];
}

export function acharSub(aba: Aba, sub?: string): string | undefined {
  if (!aba.subs) return undefined;
  return aba.subs.find((s) => s.id === sub)?.id ?? aba.subs[0].id;
}
