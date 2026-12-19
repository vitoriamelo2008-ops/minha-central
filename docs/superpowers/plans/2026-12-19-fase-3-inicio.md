# Fase 3, pedaço 1: Início com dados reais — Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tarefas, "Pra ver depois", cartões do Resumo e frase do dia do Início funcionam com dados salvos no Supabase.

**Architecture:** Um `DadosProvider` (client) entrega o objeto `Dados` já existente (`criarDados`) às telas; sem Supabase configurado usa uma versão em memória (a prévia e os testes de layout continuam abrindo). Telas pequenas e client (`Tarefas`, `VerDepois`, `Resumo`) leem com `useColecao(col)` e gravam com `put/del`. Lógica pura (ordenar, frase do dia) fica em `src/lib/inicio.ts`.

**Tech Stack:** Next.js 16 (client components onde precisar), `@supabase/ssr`, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-fase-3-inicio-design.md`

## Global Constraints
- Português simples nos textos; erros: "Não consegui salvar agora" / "Não consegui apagar agora" / "Não consegui carregar agora".
- Tarefa: texto com `trim()`, 1 a 140 caracteres. "Pra ver depois": 1 a 500.
- Coleções: `tarefas` `{texto, feito, criado}`; `verdepois` `{texto, criado}` (campo `criado` = `Date.now()`).
- Alvos de toque ≥ 44 px; Enter adiciona; animações só com `translate/rotate/scale` e respeitando `prefers-reduced-motion` (regra já no fim do CSS).
- Classes CSS existentes a reaproveitar: `.card .hd .list .item .item.done .tx .ib .ib.add .row .grow .empty .tile`.
- Nunca guardar dados pessoais no GitHub; testes usam clientes falsos.

## Review Focus
- Texto só com espaços ou vazio: não cria tarefa.
- Texto com mais de 140 caracteres (colado): é recusado/cortado com aviso, não quebra o layout; texto sem espaços longo não estoura o cartão (`overflow-wrap:anywhere`).
- Falha do banco ao salvar/apagar/marcar: o item volta ao estado anterior e aparece o aviso em `role="alert"`.
- Toque duplo rápido em "adicionar": cria uma só tarefa (botão desabilitado enquanto salva).
- Lista vazia e carregando: mensagens próprias, sem pular layout.
- Texto com `<script>`/HTML aparece como texto puro.

---

### Task 1: Lógica pura do Início

**Files:**
- Create: `src/lib/inicio.ts`
- Test: `tests/unit/inicio.test.ts`

**Interfaces:**
- Produces:
  - `type Tarefa = { id: string; texto: string; feito: boolean; criado: number }`
  - `ordenarTarefas(l: Tarefa[]): Tarefa[]` — abertas antes de feitas; dentro de cada grupo, mais antigas primeiro (`criado`). Não muda o array recebido.
  - `limparTexto(v: string, max: number): string | null` — `trim`; `null` se vazio; senão corta em `max`.
  - `fraseDoDia(hoje: Date): string` — escolhe de `FRASES` (10 frases, tom de amiga) por `(dia do ano) % FRASES.length`; mesma data → mesma frase.
  - `abertas(l: Tarefa[]): number`
  - `FRASES: readonly string[]`

- [ ] **Step 1: Testes** (`inicio.test.ts`): `ordenarTarefas` põe feita no fim e respeita `criado`, sem mutar; `limparTexto("   ", 140)` → `null`, `limparTexto(" oi ", 140)` → `"oi"`, `limparTexto("a".repeat(200), 140)?.length` → `140`; `fraseDoDia(new Date(2026,11,19))` é igual em duas chamadas e diferente de `fraseDoDia(new Date(2026,11,20))`; `abertas` conta só `feito:false`; `FRASES.length` ≥ 10 e nenhuma vazia.
- [ ] **Step 2:** `npx vitest run tests/unit/inicio.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3:** Implementar `src/lib/inicio.ts` com as assinaturas acima.
- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5:** `git add src/lib/inicio.ts tests/unit/inicio.test.ts && git commit -m "Início: lógica pura (ordenar, limpar texto, frase do dia)"`

### Task 2: Provedor de dados e hook

**Files:**
- Create: `src/lib/dados-memoria.ts`, `src/components/DadosProvider.tsx`
- Modify: `src/components/Casca.tsx` (envolver o conteúdo com `<DadosProvider>`)
- Test: `tests/unit/dados-memoria.test.ts`, `tests/unit/colecao.test.tsx`

**Interfaces:**
- Consumes: `criarDados`, `Dados`, `Registro` de `src/lib/dados.ts`; `criarClienteNavegador`; `configSupabase`.
- Produces:
  - `criarDadosMemoria(): Dados` — mesma interface (`get, byId, put, del, carregar, listen`) guardando em `Map`; `listen` entrega a lista atual de imediato e a cada mudança.
  - `DadosProvider({ children, dados? }: { children: ReactNode; dados?: Dados })` — usa `dados` se vier (testes); senão `criarDados(criarClienteNavegador())` quando `configSupabase()`, senão `criarDadosMemoria()`. Cria uma única vez (`useState`/`useRef`).
  - `useDados(): Dados`
  - `useColecao(col: string): { lista: Registro[]; carregando: boolean }` — `carregando` é `true` até a primeira entrega do `listen`; cancela o `listen` ao desmontar.

- [ ] **Step 1: Testes:** memória — `put(null)` devolve id, `get` mostra, `put(...,merge=true)` mescla, `del` remove, `listen` avisa após `put`. `useColecao` (renderizar um componente de teste dentro de `DadosProvider dados={criarDadosMemoria()}`): começa `carregando`, depois mostra a lista, e atualiza após `put`.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar. Em `Casca.tsx` o provider envolve só `{children}` (o menu continua fora).
- [ ] **Step 4:** `npx vitest run` → PASS; `npm run typecheck` limpo.
- [ ] **Step 5:** commit "Provedor de dados e useColecao".

### Task 3: Tarefas

**Files:**
- Create: `src/components/Tarefas.tsx`
- Modify: `src/app/[aba]/page.tsx` (sub `tarefas` do Início renderiza `<Tarefas />` num `.card` com título "suas *tarefas*")
- Modify: `src/app/globals.css` (checkbox, item entrando/saindo, `.aviso`)
- Test: `tests/unit/tarefas.test.tsx`

**Interfaces:**
- Consumes: `useColecao`, `useDados`, `ordenarTarefas`, `limparTexto`, `Tarefa`.
- Produces: `Tarefas({ limite?: number })` (client). `limite` opcional limita as linhas mostradas (usado no "precisa de você"). Estrutura de teste: campo `aria-label="Nova tarefa"`, botão `aria-label="Adicionar tarefa"`, por item um botão `role="checkbox"` com `aria-label="Concluir <texto>"` e `aria-checked`, botão `aria-label="Apagar <texto>"`, erro em `p[role=alert]`.

- [ ] **Step 1: Testes** (provider com `Dados` de memória; um segundo caso com `Dados` cujo `put` rejeita): adicionar por clique e por Enter mostra a tarefa e esvazia o campo; texto de espaços não cria nada; 200 caracteres grava 140; marcar vira `aria-checked=true` e vai para o fim; apagar remove; duplo clique rápido cria 1 só; `put` rejeitando → item não aparece (ou volta) e `role=alert` com "Não consegui salvar agora"; lista vazia mostra "Nada por aqui. Adicione a primeira tarefa."; `<b>x</b>` aparece literal.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar com atualização otimista (estado local por id pendente; desfaz e mostra aviso se a promessa rejeitar). Botão de adicionar `disabled` enquanto salva. Classes: `.item`, `.item.done`, `.tx` com `overflow-wrap:anywhere`, `.ib`, `.ib.add`. Checkbox ≥ 44 px de área de toque. Entrada do item com `animation: subir`, saída curta antes de remover.
- [ ] **Step 4:** `npx vitest run tests/unit/tarefas.test.tsx` → PASS.
- [ ] **Step 5:** commit "Início: Tarefas".

### Task 4: Pra ver depois

**Files:**
- Create: `src/components/VerDepois.tsx`
- Modify: `src/app/[aba]/page.tsx` (sub `ver`)
- Test: `tests/unit/verdepois.test.tsx`

**Interfaces:**
- Consumes: `useColecao`, `useDados`, `limparTexto`.
- Produces: `VerDepois()` (client). Campo `aria-label="Pra ver depois"`, botão `aria-label="Adicionar"`, apagar `aria-label="Apagar <texto>"`.

- [ ] **Step 1: Testes:** adiciona (máx 500), mais nova primeiro, apaga, vazio mostra "Guarde aqui o que você não quer perder.", falha do banco mostra aviso, URL longa sem espaços não tem `scrollWidth` > largura do cartão (verificado no e2e da Task 6).
- [ ] **Step 2:** FAIL. **Step 3:** implementar reaproveitando o padrão de `Tarefas` (extrair o mínimo comum só se houver duplicação real). **Step 4:** PASS. **Step 5:** commit "Início: Pra ver depois".

### Task 5: Resumo com dados reais

**Files:**
- Modify: `src/app/[aba]/page.tsx` (trocar `Resumo` estático por import de `src/components/ResumoInicio.tsx`)
- Create: `src/components/ResumoInicio.tsx`
- Test: `tests/unit/resumo.test.tsx`

**Interfaces:**
- Consumes: `useColecao("tarefas")`, `abertas`, `fraseDoDia`, `NumeroPix`, `Tarefas`.
- Produces: `ResumoInicio()` (client): 4 tiles — "tarefas abertas" = `abertas(...)` (legenda "toque pra ver", link para `/inicio?aba=tarefas`), "ofensiva de leitura" = 0 com legenda "em breve", "rumo a 2027" (cálculo existente, mover `diasPara2027` para `src/lib/inicio.ts` com teste) e "precisa de você" = nº de tarefas abertas; abaixo, cartão "precisa de você" com `<Tarefas limite={5} />` e cartão "pra hoje" com `fraseDoDia(new Date())` entre aspas curvas.

- [ ] **Step 1: Testes:** com 3 tarefas (1 feita) o tile mostra "2"; sem tarefas mostra "0" e a lista vazia; a frase do dia aparece; `diasPara2027(new Date(2026,11,19))` = 13.
- [ ] **Step 2:** FAIL. **Step 3:** implementar; `NumeroPix` recebe o número como string. **Step 4:** PASS. **Step 5:** commit "Início: Resumo com números reais".

### Task 6: Testes de ponta a ponta e verificação final

**Files:**
- Create: `tests/e2e/inicio.spec.ts`
- Modify: `tests/e2e/layout.spec.ts` apenas se algum teste antigo quebrar (ajustar o texto esperado, nunca enfraquecer medidas)

- [ ] **Step 1:** Em `inicio.spec.ts` (sem Supabase → memória): adicionar tarefa por Enter, marcar, apagar; "Pra ver depois" com URL de 300 caracteres sem estourar o cartão (`scrollWidth <= clientWidth`) nos 3 tamanhos já usados; botão adicionar com ≥ 44 px; com `reducedMotion: "reduce"` os itens aparecem sem animação.
- [ ] **Step 2:** `npm run check` → lint, tsc, testes unitários e build passam.
- [ ] **Step 3:** `npx playwright test --trace off` → tudo verde (58 antigos + novos).
- [ ] **Step 4:** `npm run e2e:login` → 7 passam.
- [ ] **Step 5:** Verificação com o Supabase real (a Vic já entrou): descrever à Vic o que ela deve ver na prévia; não gravar nada com a conta dela daqui.
- [ ] **Step 6:** commit "Início: testes e2e" e `git push`.
