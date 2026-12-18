# BRIEFING PARA O CLAUDE CODE: "Minha central" da Vic

> Leia este arquivo inteiro antes de escrever qualquer código. Depois abra `prototipo/minha-central.html` no navegador e navegue por todas as abas. A prévia é a **especificação visual e de comportamento**. Este texto explica o que ela não mostra: o porquê, os dados, o que falta e o que precisa ficar ainda melhor.

---

## 0. Como trabalhar com a Vic (importante)

- A Vic tem 18 anos, estuda Psicologia (2º semestre, Unisanta, bolsista PROUNI) e toca vários negócios digitais pequenos. **Ela é iniciante em programação.** Explique cada passo em português simples, um de cada vez, e diga o que ela vai ver na tela quando der certo.
- Ela usa **tablet**, em pé (retrato) **e** no "modo notebook" com teclado. O modelo do tablet ainda não foi informado: pergunte logo no começo.
- Tom: amiga sincera. Não concorde com tudo, não fale como robô. Se uma ideia dela for ruim ou arriscada, diga com gentileza.
- **Antes de qualquer ação irreversível** (apagar dados, publicar na internet, conectar conta, gastar dinheiro), pare e peça confirmação.
- **Segredos:** chaves de API, senhas e tokens ficam só em `.env` (que entra no `.gitignore`) e nunca aparecem em tela, log ou commit. Nunca guarde CPF, agência, número de conta ou de cartão em lugar nenhum do sistema. Se um extrato trouxer isso, ignore esses campos.
- Esta é a primeira versão que vai pra produção. Ela só quer começar a construir depois de **aprovar tudo**, e já aprovou o que está descrito aqui.

---

## 1. O que é

Uma "central" pessoal (planner + painel) que reúne a vida e os negócios da Vic num site só, no estilo **toldo rosa listrado + papel creme + adesivos vintage** das referências em `referencias/`. É inspirada no vídeo "Minha central feita com Claude" da @techwithcamilly, mas **adaptada pra Vic**, com a identidade dela. Em `referencias/01` a `13` estão as imagens-guia. **Os adesivos de rosto das referências são arte de outra pessoa: não copie.** Use só os adesivos próprios da Vic em `adesivos/`.

**Regra de ouro visual:** tudo no toldo rosa, em todas as abas, inclusive Finanças e Vision board. Muitas partes clicáveis, abas e sub-abas, como nas referências.

---

## 2. Negócios e contas da Vic

| Marca | Rede | Papel |
|---|---|---|
| **Mente em Cena** | TikTok @menteemcenaa | dela (psicologia e comportamento humano) |
| **Prisma Digital** | Instagram @prismadigital.tec | dela (criação de sites e serviços digitais) |
| **Mvic** (Mvic Plus Size) | Instagram @mvic.saovicente | **cliente** (moda plus size, São Vicente) |
| **Shopee** | 2 contas de afiliada | 12 a 15 vídeos por dia em cada conta; a conta 2 também administra um grupo de ofertas no WhatsApp |

Renda extra: ~R$ 700/mês fazendo suporte de um curso de Shopee.

---

## 3. Estrutura de abas (decidida pela Vic, não mude)

Menu principal (barra lateral flutuante no tablet largo, barra inferior no celular):

**Início · Agentes · Digital · Agenda · Leituras · Finanças · Vision board**

- **Início:** subs Resumo / Tarefas / Pra ver depois. Cards coloridos, "precisa de você", grade de agentes, clientes, meta de 2027 e afirmação do dia.
- **Agentes:** "empresa de agentes" em órbita oval com a **chefe** (sol, "você + claude") ao centro e 4 setores (Conteúdo, Clientes, Vendas, Números), 10 agentes. **Todos em stand-by** (ver seção 8).
- **Digital** (contém sub-abas): **Pauta · Novo post · Números · Clientes · Shopee**
  - **Pauta:** radar de tendências com uma aba por fonte (TikTok, Instagram, Shopee, Psicologia, Nichos) mais "Minhas ideias". Botão "vira post".
  - **Novo post:** roteiro / carrossel / legenda; funil kanban ideia → roteiro → gravado → postado.
  - **Números:** um bloco por marca (Mente em Cena, Prisma, Mvic) com sparkline.
  - **Clientes:** hoje só a Mvic; estrutura pronta para mais.
  - **Shopee:** Conta 1, Conta 2, Grupo de ofertas, Suporte do curso, Comissões.
- **Agenda:** Semana, Mês, Compromissos, Resumo, Fechar a semana.
- **Leituras:** ofensiva estilo Duolingo (chama), estante com **espaço para título e foto da capa**, histórico.
- **Finanças** (a mais importante, "dashboard COMPLETO e BEM GIRLY"): alterna **Pessoal / Negócios**; subs Geral, Dia a dia, Cartões, Dívidas, Metas, Investir, Milhas, Marcas.
- **Vision board:** mural de polaroids com fotos que ela sobe do Pinterest, áreas, filme, afirmações, contagem "rumo a 2027".

Atalhos de teclado: Alt+1..7 troca de aba (os rótulos mostram o atalho). Ela vai usar teclado no modo notebook, então pense em navegação por teclado completa.

---

## 4. Design: a prévia é a fonte da verdade

Tudo que está em `prototipo/fonte/style.css` vale: tokens de cor (claro e escuro), toldo arredondado, etiqueta de papel com fita e franja, adesivos com contorno branco recortado, números em pixel-dot (matriz 5×7 feita em SVG), cards `t-butter/lilac/rose/cream/mint`, grades `.g2/.g3/.g4`, kanban, calendário, órbita oval, polaroids.

Fontes: Bricolage Grotesque, DM Sans, Instrument Serif.

**Para ficar "ainda mais perfeito" que a prévia** (o que a Vic pediu):
1. Comparar tela a tela com `referencias/` e fechar as diferenças de acabamento (sombras, bordas, espaçamento, ritmo dos adesivos).
2. Dar vida: micro-animações suaves (adesivo balança no hover, chama pulsa, confete leve ao bater meta). Respeitar `prefers-reduced-motion`.
3. "Jeitinho dela": **perguntar** cor favorita, uma frase ou nome pro título, e quais adesivos ela quer onde. Ainda não foram respondidos.
4. Modo escuro bonito (existe, mas **nunca foi testado visualmente**: revisar).
5. Testar de verdade em tablet retrato (~820 px), tablet paisagem/notebook (~1180 a 1366 px) e celular. Sem rolagem horizontal, alvos de toque de pelo menos 44 px.
6. Instalar como **PWA** (ícone na tela do tablet, abre em tela cheia, funciona offline com o que já foi carregado).
7. Acessibilidade: foco visível, rótulos, contraste mínimo AA.

---

## 5. Modelo de dados (copiado da prévia)

A prévia usa uma camada simples: `put(col, id, data, merge)`, `del(col, id)`, `get(col)`, `byId(col,id)`, `listen`. **Mantenha essa interface** e troque o que fica por trás por um banco real (ver seção 7). Coleções e campos:

| Coleção | Campos |
|---|---|
| tarefas | texto, feito, criado, projeto |
| projetos | nome, cor, proximo, ordem |
| ideias | titulo, gancho, marca, formato, criado |
| posts | marca, titulo, formato, status (ideia/roteiro/gravado/postado), texto, criado |
| eventos | texto, dia, hora (compromissos) |
| semana | dia, texto, tipo, ref, feito, criado (itens colocados em cada dia) |
| semanas | texto (resumo gerado), nota, em (fechamento da semana) |
| numeros | `<marca>_<campo>` (seguidores, visualizações etc.) com data |
| shopee | `<conta>_<data>` (vídeos postados, cliques, comissão) |
| lancamentos | tipo (entrada/saida), valor, data, cat, desc, conta, modo (pessoal/negocios), criado |
| cartoes | nome, tipo (cartao/conta), limite, fatura, venc, nota |
| parcelas | nome, valor, total, pagas, cartao |
| dividas | nome, valor, parcelas, pagas, **falta** (sobrescreve o cálculo), nota |
| metas | nome, alvo, guardado, prazo |
| investimentos | nome, valor |
| milhas | programa, pontos, validade |
| visao | asset (foto), area, nota, criado |
| filme / afirmacoes / verdepois | texto, criado |
| notas / radar | anotações por chave (ex.: `notas/leitura`, `radar/<fonte>`) |
| livros | titulo, autor, paginas, lidas, status (lendo/quero/lido), tipo (lazer/faculdade), capa, inicio, fim, nota |
| leituras | dia, livro, paginas, criado. Config em `notas/leitura`: metaDia (10), metaAno (12) |

**Regras de negócio já implementadas (reproduza):**
- Ofensiva de leitura: o dia conta se as páginas somadas ≥ metaDia. Ao chegar na última página, o livro vai pra "lido" sozinho.
- Dívida: restante = `falta` se existir, senão `(parcelas − pagas) × valor`. Botão "abater" reduz `falta`.
- Categoria **transferência** (entre contas dela) **não entra** em totais nem no gráfico por categoria.
- Meta com prazo calcula "por mês" e "por semana" até lá.
- Importar extrato CSV (categoria "outros" por padrão, depois ela ajusta).

---

## 6. Dados reais iniciais (Finanças)

Arquivo `dados-iniciais.json`. **Não inclui** lançamentos linha a linha (têm nomes de terceiros): o caminho é importar extratos. Resumo, fechado em 18/12/2026:

- **Cartões/contas:** Mercado Pago (cartão + conta, saldo R$ 0,89), Nubank (a fatura de janeiro dela é só a 2ª parcela da renegociação), C6 (conta Pix, saldo 0, 0,37 pontos C6 Átomos).
- **Dívidas:** empréstimo do Mercado Pago (o app mostra R$ 365,96 faltando; **confirmar com ela** quantas parcelas e de quanto); **fatura do Nubank do Theus, R$ 915,84**, gastos dos dois, que ela vai pagar e abater quando ele devolver; renegociação de pendências do Nubank, 2 × R$ 296,22 (1 já paga).
- **Guardado:** Mercado Pago "Cofrinho da virada" R$ 1.157,21 (130% do CDI) é **para o celular dela em janeiro** (valor do celular ainda não informado); "Emergências" R$ 168,76 (115% do CDI).
- **Meta grande:** R$ 5.000 **junto com o namorado (Theus)** nos primeiros meses de 2027 (prazo na prévia: 31/03/2027). Hoje R$ 0 guardado.
- **Milhas:** programas Livelo, Esfera, Smiles, Latam e C6 Átomos, com 0 pontos. Ela **quer aprender** a juntar: crie um mini-guia (como funciona, qual programa vale mais pra ela).
- **Investimentos:** ela quer começar. Já tem os cofrinhos. Guia + calculadora de juros compostos já existem na prévia.
- Fonte dos gastos do dia a dia: **Porquim IA** (o bot de finanças dela no WhatsApp) + extratos importados.

Pendências de classificação para perguntar a ela: Pix recebidos de Rhanielle Viana Daniel e de Michele Alves da Silva Lima Melo (clientes, reembolso ou outra coisa?) e se o Mvic entra em Negócios como "cliente".

---

## 7. Stack e arquitetura (recomendação: confirmar com a Vic em linguagem simples)

Precisa de **login só dela** (as finanças são sensíveis), banco de dados, upload de fotos (vision board e capas), e chamadas a APIs com chaves secretas. Isso exige um backend, e uma página estática não resolve.

Recomendação inicial:
- **Vite + React + TypeScript** (ou manter JS puro se for mais simples de ela entender; a camada `put/get/listen` é pequena).
- **Supabase** (Postgres + login + armazenamento de fotos + tempo real). Tudo com RLS: só o usuário logado lê e escreve.
- Hospedagem: Vercel ou Cloudflare Pages. Chamadas com chave secreta ficam em funções de servidor (Edge Functions/serverless), **nunca no navegador**.
- Login por e-mail com link mágico ou passkey (digital do tablet).
- Backup automático semanal exportado em JSON.

Explique a escolha pra ela antes de começar e deixe-a decidir.

---

## 8. Agentes ("empresa de agentes"): fica em **stand-by**

A Vic pediu explicitamente **não** implementar o briefing dos agentes agora: eles ficam na interface como cartões "stand-by" e entram depois. Faça apenas:
- Manter a tela Agentes como na prévia (chefe ao centro + 4 setores + 10 agentes, todos "stand-by").
- Preparar o encaixe: tabela `agentes` (nome, setor, descricao, status) e uma tela "dar tarefa", mas **sem rodar nada de verdade**. Deixe claro na interface que é simulação, como na prévia.
- A **chefe** coordena as outras (ela distribui trabalho, junta resultados e pede aprovação da Vic). Quando a Vic liberar, o briefing dos agentes vem num arquivo separado.

---

## 9. Integrações (em fases, nunca tudo de uma vez)

1. **Números das redes** (TikTok Mente em Cena, Instagram Prisma, Instagram Mvic): via **Windsor.ai**. Hoje é preenchimento manual. Passo a passo pra iniciante, e **pergunte antes de conectar qualquer conta**.
2. **Google Agenda**: ler e criar eventos na aba Agenda (e usar junto com o Claude Duet que ela já usa).
3. **Shopee**: API de afiliados de **cada uma das 2 contas** para puxar comissões automaticamente. Chaves em `.env`.
4. **Porquim IA** (WhatsApp): ponte para os gastos entrarem em Finanças. Só uso pessoal.
5. **Claude dentro do app** (pauta de tendências, roteiros, "fechar a semana"): o protótipo usa a capacidade `sample` do claude.ai. No app real, chame a API da Anthropic **no servidor**, com limite de gasto configurado.

---

## 10. O que a prévia **não** provou (testar de verdade)

Na prévia, estes caminhos nunca foram exercitados: botões que chamam o Claude (pauta, roteiro/carrossel/legenda, agentes, fechar a semana), upload de fotos (vision board e capas), tema escuro, atalhos com teclado físico e persistência real além dos dados semeados. Escreva testes (Playwright) para os fluxos: adicionar tarefa, lançar gasto, registrar leitura e ofensiva, abater dívida, subir foto, trocar de aba por atalho.

---

## 11. Backlog adiado (a Vic disse "deixa pra depois"; **não construir agora**, só deixar espaço)

- Aba **Faculdade** (provas, entregas, iniciação científica).
- Aba **Rotina/Hábitos**.
- Botão "+" de captura rápida, "meu dia" (checklist) em Início, revisão mensal.
- Novos clientes além da Mvic.

---

## 12. Ordem sugerida de trabalho

0. Ler tudo, abrir a prévia, perguntar o modelo do tablet, a cor favorita, nome/frase do título.
1. Criar projeto, login, banco, tema, menu e as 7 abas vazias já com o visual final.
2. Portar aba por aba (ordem: Início, Finanças, Leituras, Agenda, Digital, Vision board, Agentes), com dados reais e testes.
3. PWA, acessibilidade, modo escuro, testes em retrato e paisagem.
4. Importar `dados-iniciais.json`.
5. Integrações, uma por vez, cada uma só depois de ela aprovar.
6. Agentes quando ela entregar o briefing.

**Critério de pronto:** a Vic abre no tablet, em pé e com teclado, e reconhece o visual das referências **com o jeitinho dela**; os dados persistem depois de fechar e reabrir; nada de segredo exposto; e ela consegue usar sozinha.

---

## 13. Conteúdo desta pasta

- `prototipo/minha-central.html`: a prévia funcional (abrir no navegador).
- `prototipo/fonte/`: código-fonte da prévia (`core.js`, `views1-3.js`, `shell.js`, `style.css`, `build.py`).
- `adesivos/`: 22 adesivos próprios da Vic (SVG).
- `referencias/`: 13 imagens-guia de estilo.
- `dados-iniciais.json`: dados reais das Finanças para importar.
