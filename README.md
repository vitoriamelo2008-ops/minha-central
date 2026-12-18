# Meu cantinho (Minha central)

Central pessoal da Vic: planner + painel de vida e negócios, em lilás, papel creme e adesivos vintage.
Desenho e plano: `docs/superpowers/`. Material de referência (protótipo, adesivos, imagens): `referencia/`.

**Estado:** fase 1 (esqueleto visual) pronta; fase 2 (login por link mágico + banco com RLS) pronta no código, falta a Vic ligar o Supabase (`docs/SUPABASE.md`). Ainda sem dados reais.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint + tipos + testes unitários + build
npm run build && npm run e2e   # testes de tela (Playwright), em 3 tamanhos, claro e escuro
npm run test:db                # migration + segurança (RLS) num PostgreSQL local descartável
npm run e2e:login              # bloqueio de login e mensagens, com Supabase falso
```
Atalhos: Alt+1 a Alt+7 trocam de aba. Segredos ficam só em `.env.local` (nunca no Git).
