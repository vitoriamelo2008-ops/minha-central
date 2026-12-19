-- Minha central: banco da Vic. Seguro para rodar mais de uma vez.
-- Aplicada no projeto Supabase da central em 19/12/2026 (ref snmemslfyxswtrzjpaxv), mais um ajuste de search_path.

-- 1. Quem pode ter conta -------------------------------------------------------
create table if not exists public.acesso_permitido (
  email text primary key check (email = lower(btrim(email)))
);
alter table public.acesso_permitido enable row level security;      -- sem políticas: ninguém lê pela API
revoke all on public.acesso_permitido from anon, authenticated;

create or replace function public.checar_email_permitido() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.acesso_permitido where email = lower(btrim(new.email))) then
    raise exception 'Este e-mail não está liberado.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.checar_email_permitido() from public, anon, authenticated;

drop trigger if exists checar_email_permitido on auth.users;
create trigger checar_email_permitido before insert on auth.users
  for each row execute function public.checar_email_permitido();

-- 2. Dados: uma linha por item de cada coleção (tarefas, lancamentos, livros...) ---
create table if not exists public.registros (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  col           text not null check (col ~ '^[a-z0-9_/-]{1,40}$'),
  id            text not null check (char_length(id) between 1 and 120),
  data          jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, col, id)
);
create index if not exists registros_user_col on public.registros (user_id, col);

create or replace function public.registros_tocar() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists registros_tocar on public.registros;
create trigger registros_tocar before update on public.registros
  for each row execute function public.registros_tocar();

alter table public.registros enable row level security;
revoke all on public.registros from anon;
grant select, insert, update, delete on public.registros to authenticated;

drop policy if exists registros_dono_ler on public.registros;
drop policy if exists registros_dono_criar on public.registros;
drop policy if exists registros_dono_alterar on public.registros;
drop policy if exists registros_dono_apagar on public.registros;
create policy registros_dono_ler on public.registros for select to authenticated using (user_id = (select auth.uid()));
create policy registros_dono_criar on public.registros for insert to authenticated with check (user_id = (select auth.uid()));
create policy registros_dono_alterar on public.registros for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy registros_dono_apagar on public.registros for delete to authenticated using (user_id = (select auth.uid()));

-- tempo real (as telas se atualizam sozinhas)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'registros') then
    alter publication supabase_realtime add table public.registros;
  end if;
end $$;

-- 3. Fotos (vision board e capas de livros): bucket privado, uma pasta por usuária ----
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists fotos_dono_ler on storage.objects;
drop policy if exists fotos_dono_criar on storage.objects;
drop policy if exists fotos_dono_alterar on storage.objects;
drop policy if exists fotos_dono_apagar on storage.objects;
create policy fotos_dono_ler on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy fotos_dono_criar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy fotos_dono_alterar on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy fotos_dono_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
