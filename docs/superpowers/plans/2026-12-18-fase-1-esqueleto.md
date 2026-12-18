# Fase 1: esqueleto visual da "Meu cantinho" — plano

> **Para quem executa:** use superpowers:executing-plans. Passos com `- [ ]`.

**Meta:** site Next.js com o toldo, o menu e as 7 abas (com sub-abas) no visual final em lilás, claro e escuro, sem banco, sem login e sem dados reais.

**Arquitetura:** Next.js (App Router) + TypeScript. O CSS do protótipo (`referencia/prototipo/fonte/style.css`) é portado quase intacto para `src/app/globals.css`, trocando só os tokens de cor para lilás. Cada aba é uma rota (`/inicio`, `/agentes`, `/digital`, `/agenda`, `/leituras`, `/financas`, `/vision-board`); sub-abas são `?aba=`. Adesivos SVG ficam em `public/adesivos/` e saem por um componente `Adesivo`.

**Stack:** Next.js (versão que o `npm create` instalar; ler `node_modules/next/dist/docs/` antes de codar, pois pode diferir do que se conhece), React, TypeScript, Vitest, Playwright (Chromium já instalado no ambiente).

**Spec:** `docs/superpowers/specs/2026-12-18-minha-central-design.md`

## Restrições globais
- Cor principal lilás (listra #C9BBEE); tom de destaque escurecido para contraste AA com texto. Título: "Meu cantinho". Fontes: Bricolage Grotesque, DM Sans, Instrument Serif.
- Adesivos favoritos com destaque: borboleta-rosa, laço, lua, margarida. Só adesivos de `referencia/adesivos/`.
- Abas, na ordem e com atalhos Alt+1..7: Início, Agentes, Digital, Agenda, Leituras, Finanças, Vision board.
- Sub-abas: Início (Resumo, Tarefas, Pra ver depois); Digital (Pauta, Novo post, Números, Clientes, Shopee); Agenda (Semana, Mês, Compromissos, Resumo, Fechar a semana); Finanças (Geral, Dia a dia, Cartões, Dívidas, Metas, Investir, Milhas, Marcas) com alternador Pessoal/Negócios.
- Alvos de toque ≥ 44 px; sem rolagem horizontal em 390, 800 e 1280 px de largura; foco visível; `prefers-reduced-motion` respeitado.
- Nenhum segredo, nenhum dado pessoal real no código.

## Review Focus
- Rota inexistente ou `?aba=` inválido cai na primeira aba, sem erro.
- Alt+número dentro de campo de texto não troca de aba.
- Tema escuro salvo no navegador não pisca claro ao abrir.
- Menu em 390 px (barra inferior) não cobre o fim do conteúdo.
- Título longo não estoura a etiqueta em 390 px.

## Estrutura de arquivos
- `src/app/layout.tsx`, `globals.css` — fontes, tokens, casca.
- `src/app/(abas)/[aba]/page.tsx` — página de cada aba.
- `src/components/Casca.tsx` (toldo, etiqueta, menu), `Adesivo.tsx`, `NumeroPix.tsx`, `SubAbas.tsx`, `AlternarTema.tsx`.
- `src/config/abas.ts` — lista de abas e sub-abas (única fonte).
- `tests/unit/abas.test.ts`, `tests/e2e/layout.spec.ts`.

### Tarefa 1: Projeto base
**Arquivos:** criar projeto Next na raiz, `public/adesivos/*.svg` (copiar de `referencia/adesivos/`), `.env.example` vazio comentado.
**Produz:** `npm run dev`, `npm test` (Vitest), `npm run e2e` (Playwright) funcionando.
- [ ] Criar o projeto (TypeScript, App Router, sem Tailwind, `src/`), instalar Vitest e Playwright.
- [ ] Ler as notas de `node_modules/next/dist/docs/` sobre rotas dinâmicas e `params`.
- [ ] `npm run build` passa; commit.

### Tarefa 2: Mapa de abas (`src/config/abas.ts`)
**Produz:** `export const ABAS: Aba[]` com `{id,nome,icone,titulo:[string,string],subs?:{id,nome}[]}`; `export function acharAba(id?:string): Aba` (inválido → Início); `export function acharSub(aba:Aba, sub?:string): string|undefined`.
- [ ] Teste `abas.test.ts`: 7 abas na ordem do briefing; `acharAba('xyz').id==='inicio'`; `acharSub(digital,'nada')==='pauta'`; Finanças tem 8 subs; Agenda 5; Digital 5; Início 3.
- [ ] Rodar (falha), implementar, rodar (passa), commit.

### Tarefa 3: Tema e tokens
**Arquivos:** `src/app/globals.css`, `src/app/layout.tsx`.
- [ ] Portar `style.css` do protótipo; trocar `--rose*`/`--accent`/`--stripe*` por lilás (claro e escuro) mantendo o contraste de `--accent` com `--on-accent` ≥ 4.5:1.
- [ ] Fontes via `next/font/google`; script inline curto no `<head>` aplica o tema salvo antes da pintura.
- [ ] Commit.

### Tarefa 4: Componentes visuais
**Produz:** `Adesivo({nome,className,estilo})` (imagem de `/adesivos/<nome>.svg` com contorno branco recortado via CSS do protótipo), `NumeroPix({texto})` (matriz 5×7 em SVG, `role="img"` e `aria-label`), `SubAbas`, `AlternarTema`.
- [ ] Teste unitário de `NumeroPix`: "12" gera 2 glifos e `aria-label="12"`.
- [ ] Implementar, commit.

### Tarefa 5: Casca e as 7 abas
**Arquivos:** `Casca.tsx`, `(abas)/[aba]/page.tsx`, `app/page.tsx` (redireciona para `/inicio`).
- [ ] Toldo listrado, etiqueta de papel com "Meu cantinho" como marca e título da aba, menu lateral (≥761 px) e barra inferior (≤760 px), tooltip "Aba (Alt+N)", atalho Alt+1..7 ignorado dentro de campos.
- [ ] Cada aba mostra suas sub-abas e um cartão-modelo com estado vazio gentil ("Aqui vai ficar …") e adesivos nos cantos, usando os 4 favoritos com mais destaque.
- [ ] Finanças: alternador Pessoal/Negócios. Agentes: órbita oval com chefe e 4 setores, 10 agentes em "stand-by" (só visual).
- [ ] Commit.

### Tarefa 6: Testes de layout
**Arquivo:** `tests/e2e/layout.spec.ts` (Playwright, viewports 390×844, 800×1280, 1280×800, claro e escuro).
- [ ] Para cada aba: `document.documentElement.scrollWidth <= innerWidth`; todo `button`/`a` visível ≥ 44 px de altura; foco por Tab visível.
- [ ] `Alt+3` leva a `/digital`; `Alt+3` digitando num campo não navega; `/inexistente` e `?aba=xx` caem na primeira aba.
- [ ] Tirar uma captura por aba/viewport em `/tmp` (conferir lilás, toldo, adesivos); corrigir o que estiver quebrado.
- [ ] `npm run check` (lint, tipos, testes, build) passa; commit e push.

**Pronto da fase 1:** a Vic abre o site (prévia), vê as 7 abas em lilás com "Meu cantinho", troca por toque e por Alt+1..7, claro e escuro, sem rolagem lateral.
