# Ligar o banco e o login (Supabase) — passo a passo para a Vic

Tempo: uns 20 minutos. Você só precisa do tablet ou do notebook. **Nada aqui mexe no seu outro projeto da PM:** crie um projeto novo, só da central.

## 1. Criar o projeto
1. Entre em **supabase.com** → **Start your project** → entre com o GitHub.
2. **New project**. Nome: `minha-central`. Região: **South America (São Paulo)**. Crie uma senha do banco e **guarde no gerenciador de senhas** (não precisa colocar em lugar nenhum da central). Plano **Free**.
3. Espere uns 2 minutos até aparecer o painel.

## 2. Aplicar o banco (SQL)
No menu lateral: **SQL Editor** → **New query**.
1. Abra o arquivo `supabase/migrations/0001_central.sql` no GitHub, copie **todo** o texto, cole no editor e toque em **Run**. Deve aparecer "Success".
2. Nova query: abra `supabase/producao/liberar-meu-email.sql`, copie, **troque `SEU_EMAIL_AQUI` pelo seu e-mail** (mantenha as aspas) e rode. Só esse e-mail poderá criar conta. Não salve o seu e-mail real no arquivo do GitHub: edite só no editor do Supabase.

## 3. O e-mail do link mágico (não precisa editar nada)
O site já entende o link do **e-mail padrão** do Supabase. Você **não** precisa mexer no modelo do e-mail.
- O e-mail padrão do Supabase só chega para endereços que são **membros do time** da organização. Convide o seu e-mail em **Organization** → **Team** → **Invite** e aceite o convite.
- Abra o link **no mesmo navegador** em que pediu o e-mail (se o app do Gmail abrir o link por dentro, use "Abrir no navegador").
- Opcional (mais robusto): configurar um SMTP próprio (Gmail com senha de app ou Resend) em **Authentication** → **Emails** → **SMTP**. Só então o editor de modelos libera, e o link pode ser `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=magiclink`, que funciona em qualquer navegador.

## 4. Endereços do site
**Authentication** → **URL Configuration**:
- **Site URL:** o endereço da sua prévia na Vercel (ex.: `https://minha-central-xxxx.vercel.app`).
- **Redirect URLs:** adicione o mesmo endereço seguido de `/**` (isso já cobre `/auth/callback`).

## 5. Copiar as chaves (as duas públicas)
**Project Settings** → **API Keys** (ou **API**):
- **Project URL** (termina em `.supabase.co`)
- **Publishable key** (começa com `sb_publishable_…`). Se só aparecer a `anon` key, pode usar essa.

**Nunca copie a `secret` / `service_role`.** Ela não é usada na central.

## 6. Colocar as chaves na Vercel
**vercel.com** → seu projeto `minha-central` → **Settings** → **Environment Variables**. Adicione duas, marcando **Production**, **Preview** e **Development**:

| Nome | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | o Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | a Publishable key |

Depois: **Deployments** → no último, **⋯** → **Redeploy**.

## 7. Primeiro login
1. Abra o site. Ele deve mandar você para a tela **Meu cantinho / Mandar link**.
2. Digite o e-mail liberado, toque em **Mandar link**, abra o e-mail e toque em **Entrar no Meu cantinho**.
3. Você cai no **Início**. O botão de saída fica no menu, acima da lua.

## 8. Fechar a porta (depois do primeiro login funcionar)
**Authentication** → **Sign In / Providers** (ou **Settings**) → desligue **Allow new users to sign up**. Assim, mesmo que alguém descubra o endereço, ninguém novo consegue criar conta. (A lista de e-mails já bloqueia, isto é uma segunda trava.)

## Se algo der errado
- **O link diz que expirou:** peça outro e abra logo. Cada link serve uma vez.
- **O e-mail não chega:** olhe o spam. O plano gratuito manda poucos e-mails por hora; espere um pouco.
- **"Não consegui mandar o link":** confira se as duas variáveis estão na Vercel e se você fez o **Redeploy**.
- Me conte o que apareceu na tela (sem mandar chaves nem senhas).

## Para quem mantém o código
- `npm run test:db` valida migration e RLS num PostgreSQL local descartável, sem tocar o Supabase.
- `npm run e2e:login` testa o bloqueio e as mensagens com um Supabase falso.
- Sem as duas variáveis, o app abre sem login (como na fase 1).
