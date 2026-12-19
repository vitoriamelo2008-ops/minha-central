# Minha central — desenho do projeto

Status: **aguardando aprovação da Vic** (escolhas de visual já feitas, abaixo). Fonte de verdade do conteúdo: `referencia/BRIEFING.md`. Fonte visual: `referencia/prototipo/` e `referencia/referencias/`.

## Intenção
Um planner + painel pessoal da Vic (18 anos, Psicologia, vários negócios digitais pequenos) em um site só, estilo toldo rosa listrado + papel creme + adesivos vintage, com o jeitinho dela. Uso diário no tablet (em pé e com teclado). Finanças é a parte mais importante.

## Metas
- Reproduzir as 7 abas do protótipo (Início, Agentes, Digital, Agenda, Leituras, Finanças, Vision board) com dados que persistem.
- Login só dela; dados financeiros protegidos.
- Instalável como PWA, funciona em tablet retrato (~820 px), paisagem/notebook (1180–1366 px) e celular, sem rolagem horizontal, alvos de toque ≥ 44 px.
- Acessibilidade: foco visível, rótulos, contraste AA, navegação completa por teclado (Alt+1..7).
- Modo escuro bonito; micro-animações respeitando `prefers-reduced-motion`.

## Não-metas
Rodar agentes de verdade (ficam em stand-by, só simulação visível); abas Faculdade e Rotina; botão "+" de captura rápida; novos clientes além da Mvic; qualquer integração antes da Vic aprovar cada uma.

## Anti-metas (seria falha mesmo funcionando)
Visual diferente das referências; segredos ou CPF/agência/conta/cartão em tela, log, commit ou banco; copiar os adesivos de rosto das referências (só os 22 próprios da Vic); publicar ou conectar conta sem confirmação.

## Abordagens consideradas
- **A. Next.js + Supabase + Vercel (escolhida pela Vic).** Login, banco, fotos e chaves no servidor num caminho só. Mais peças, mas é o que as integrações futuras pedem.
- B. Vite + React + Supabase + Cloudflare Pages: mais leve, mas chaves secretas exigem funções separadas.
- C. JS puro do protótipo + Supabase: simples de ler, difícil de crescer (PWA, testes, 7 abas).

## Decisões
- Repositório próprio e **separado** do PM-SP Aprova. Banco e login próprios (projeto Supabase novo, a Vic cria; eu guio).
- TypeScript + Tailwind **não** obrigatório: CSS do protótipo (`style.css`, tokens claro/escuro) é portado quase como está para `globals.css`, para manter fidelidade visual.
- Camada de dados mantém a interface do protótipo: `put(col,id,data,merge)`, `del`, `get`, `byId`, `listen`, agora sobre Supabase com RLS (só o usuário logado). Coleções e regras de negócio conforme seções 5 e 6 do briefing (ofensiva de leitura, dívida/falta, transferência fora dos totais, meta por mês/semana, import CSV).
- Login por link mágico por e-mail (passkey depois). Backup semanal em JSON (fase final).
- Chamadas à API da Anthropic só no servidor, com limite de gasto.
- Testes: Vitest para regras de negócio; Playwright para os fluxos (tarefa, gasto, leitura/ofensiva, abater dívida, subir foto, atalho de aba, retrato e paisagem).
- Mudanças de estado irreversíveis (criar projeto Supabase, deploy na Vercel, conectar contas, gastar dinheiro) só após confirmação explícita da Vic.

## Fases (cada uma termina com a Vic vendo e aprovando)
1. Esqueleto: Next.js, tema, toldo, menu, 7 abas vazias no visual final, modo escuro. (Sem banco ainda.)
2. Supabase + login + camada de dados + RLS + testes de acesso.
3. Portar aba por aba: Início, Finanças, Leituras, Agenda, Digital, Vision board, Agentes (stand-by).
4. PWA, acessibilidade, animações, testes em retrato/paisagem.
5. Importar `dados-iniciais.json` (cartões, dívidas, metas, milhas; sem lançamentos linha a linha).
6. Integrações, uma por vez: Windsor.ai, Google Agenda, Shopee, Porquim IA, Claude no app.
7. Agentes, quando a Vic entregar o briefing deles.

## Escolhas da Vic (18/12/2026)
- Cor principal: **lilás** (listra do toldo #C9BBEE). Minha decisão técnica: trocar as variáveis rosa do protótipo por lilás e escurecer o tom de destaque (botões e textos) até passar contraste AA; o modo escuro segue a mesma troca.
- Título: **Meu cantinho**.
- Adesivos favoritos: **borboleta, laço, lua, margarida** (usar com mais destaque; os outros 18 continuam disponíveis). Em que tela cada um aparece: decisão minha na fase 1, ela ajusta depois.

- Tablet: **Redmi Pad 2** (11", 2560x1600). Estimativa minha de tamanho útil em CSS: ~800 px em pé e ~1280 px deitado (a confirmar no aparelho). Alvos de teste: 800x1280, 1280x800 e celular ~390 px.

## Em aberto (só a Vic sabe)
- RESOLVIDO em 19/12: empréstimo do Mercado Pago = 5 × R$ 91,49, 1 paga, restam 4. Os dois Pix são das patroas (suporte da Shopee e a mãe, dona da Mvic, que paga aos sábados): entram em Negócios como entrada "cliente/patroa". Ainda falta: valor do celular.

## O que fica a cargo de quem constrói
Estrutura de pastas, nomes de componentes, esquema SQL exato das coleções (derivado da tabela do briefing), escolha de biblioteca de gráficos/sparklines.
