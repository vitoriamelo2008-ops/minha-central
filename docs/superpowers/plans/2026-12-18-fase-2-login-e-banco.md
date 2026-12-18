# Fase 2: login por link mágico e banco — plano

> **Para quem executa:** superpowers:executing-plans. Passos com `- [ ]`.

**Meta:** só a Vic entra (link mágico por e-mail) e a camada `put/del/get/byId/listen` do protótipo grava no Supabase protegida por RLS. Nada de telas de dados ainda (fase 3).

**Arquitetura:** uma tabela genérica `registros(user_id, col, id, data jsonb)` com RLS `user_id = auth.uid()`, o que mantém a interface do protótipo e as 25 coleções do briefing sem 25 tabelas. Lista de e-mails permitidos + gatilho em `auth.users` impedem que qualquer outra pessoa crie conta. Bucket privado `fotos` com pasta por usuário. Login: link com `token_hash` (funciona se o e-mail abrir em outro navegador, caso comum no Android).

**Stack:** `@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL 16 local descartável para testar migration e RLS.

**Spec:** `docs/superpowers/specs/2026-12-18-minha-central-design.md`

## Restrições globais
- Sem chave secreta no código; só `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `.env*` fora do Git.
- Sem as variáveis, o app continua abrindo como na fase 1 (a prévia já publicada não pode quebrar).
- Nunca gravar CPF, agência, conta ou cartão.
- Quem aplica SQL no Supabase é a Vic (SQL Editor), com passo a passo; este plano nunca toca o projeto dela.

## Review Focus
- E-mail com maiúsculas/espaços no login ainda casa com a lista permitida.
- Usuário logado A não lê, altera, apaga nem cria linha com `user_id` de B.
- Visitante sem login não lê nada (tabela e fotos).
- `put` com `merge` não apaga campos que já existiam.
- Link expirado ou já usado leva a `/entrar` com mensagem amigável, sem erro técnico.
- `next=` no login só aceita caminho interno (sem redirecionar para outro site).

### Tarefa 1: Migration e testes de RLS
**Arquivos:** `supabase/migrations/0001_central.sql`, `supabase/tests/00_stub_supabase.sql` (cópia do stub), `supabase/tests/10_rls.sql`, `scripts/test-db.sh`, `supabase/producao/liberar-meu-email.sql`.
**Produz:** `acesso_permitido(email)`, `registros`, função/gatilho `checar_email_permitido`, bucket `fotos`, políticas. `npm run test:db` verde.
- [ ] Escrever `10_rls.sql` primeiro (isolamento A/B, anônimo, gatilho de e-mail, fotos); rodar e ver falhar.
- [ ] Escrever a migration (idempotente); `npm run test:db` passa, também reaplicando.
- [ ] Commit.

### Tarefa 2: Camada de dados
**Arquivos:** `src/lib/dados.ts`, `tests/unit/dados.test.ts`.
**Produz:** `criarDados(sb: ClienteDados): Dados` com `get(col): Registro[]`, `byId(col,id)`, `put(col, id|null, data, merge?): Promise<string>`, `del(col,id): Promise<void>`, `carregar(col): Promise<void>`, `listen(col, fn): () => void`.
- [ ] Testes com cliente falso: put cria id, put com merge preserva campos, del remove, listen avisa na mudança e o retorno cancela.
- [ ] Implementar; commit.

### Tarefa 3: Login e proteção de rotas
**Arquivos:** `src/lib/acesso.ts` (`rotaPublica`, `caminhoInterno`), `src/lib/supabase/{config,client,server,sessao}.ts`, `src/proxy.ts`, `src/app/entrar/page.tsx`, `src/app/auth/confirmar/route.ts`, `src/app/sair/route.ts`, botão Sair no menu.
- [ ] Teste unitário de `rotaPublica` e `caminhoInterno` (`//evil.com`, `https://x`, `/inicio?a=1`).
- [ ] Teste e2e (`playwright.login.config.ts`, servidor com URL de Supabase falsa): sem sessão, `/inicio` redireciona para `/entrar`; `/entrar` mostra o campo de e-mail; link inválido em `/auth/confirmar` volta a `/entrar` com aviso.
- [ ] Implementar; sem variáveis de ambiente nada é protegido; `npm run check` e e2e da fase 1 seguem verdes; commit.

### Tarefa 4: Guia para a Vic
**Arquivos:** `docs/SUPABASE.md`, `.env.example`, `README.md`.
- [ ] Passo a passo: criar projeto, URL e chaves, SQL das migrations e do e-mail, modelo do e-mail do link mágico, URLs permitidas, variáveis na Vercel, primeiro login, depois desligar novos cadastros.
- [ ] Commit e push.
