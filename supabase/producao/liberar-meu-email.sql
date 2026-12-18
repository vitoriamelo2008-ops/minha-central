-- Rode DEPOIS da migration e ANTES do primeiro login.
-- Troque SEU_EMAIL_AQUI pelo e-mail que você vai usar para entrar (mantenha as aspas).
-- Não salve o seu e-mail real neste arquivo do Git.
insert into public.acesso_permitido (email)
values (lower(btrim('SEU_EMAIL_AQUI')))
on conflict do nothing;
