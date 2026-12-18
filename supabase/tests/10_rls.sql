-- Testes de segurança da Minha central: isolamento por usuário, visitante sem acesso,
-- só e-mail liberado cria conta, fotos em pasta própria. Rodam num PostgreSQL local descartável.

-- Preparação (como dono do banco)
insert into public.acesso_permitido (email) values ('vic@exemplo.com'), ('b@exemplo.com');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'Vic@Exemplo.com'),
  ('00000000-0000-0000-0000-00000000000b', ' b@exemplo.com ');

-- 1. Gatilho: e-mail fora da lista não cria conta; com maiúsculas e espaços casa
do $$ begin
  begin
    insert into auth.users (email) values ('intruso@exemplo.com');
    raise exception 'FALHA: e-mail não liberado conseguiu criar conta';
  exception when others then
    if sqlerrm like 'FALHA%' then raise; end if;
  end;
  assert (select count(*) from auth.users) = 2, 'maiúsculas/espaços devem casar com a lista';
end $$;

-- 2. A grava e lê os próprios dados
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  insert into public.registros (col, id, data) values ('tarefas', 't1', '{"texto":"estudar"}');
  assert (select count(*) from public.registros) = 1, 'A deve ver a própria linha';
  assert (select user_id from public.registros) = '00000000-0000-0000-0000-00000000000a', 'user_id vem de auth.uid()';
end $$;
reset role;

-- 3. B não vê, não altera, não apaga e não forja linha de A
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$
declare n int;
begin
  assert (select count(*) from public.registros) = 0, 'B não pode ver linhas de A';
  update public.registros set data = '{"texto":"hackeado"}'; get diagnostics n = row_count;
  assert n = 0, 'B não pode alterar linhas de A';
  delete from public.registros; get diagnostics n = row_count;
  assert n = 0, 'B não pode apagar linhas de A';
  begin
    insert into public.registros (user_id, col, id, data) values ('00000000-0000-0000-0000-00000000000a', 'tarefas', 't2', '{}');
    raise exception 'FALHA: B inseriu linha em nome de A';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;
reset role;
do $$ begin
  assert (select data->>'texto' from public.registros where id='t1') = 'estudar', 'a linha de A deve estar intacta';
end $$;

-- 4. Visitante (anon) não lê nem grava
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  begin
    perform count(*) from public.registros;
    assert (select count(*) from public.registros) = 0, 'visitante não pode ver nada';
    insert into public.registros (col, id, data) values ('tarefas', 'x', '{}');
    raise exception 'FALHA: visitante gravou';
  exception when others then
    if sqlerrm like 'FALHA%' then raise; end if;
  end;
end $$;
reset role;

-- 5. Lista de e-mails liberados não é legível por usuários logados
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  begin
    assert (select count(*) from public.acesso_permitido) = 0, 'a lista de e-mails não deve vazar';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 6. Fotos: só na própria pasta (<uid>/...)
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  insert into storage.objects (bucket_id, name) values ('fotos', '00000000-0000-0000-0000-00000000000a/vision/1.jpg');
  begin
    insert into storage.objects (bucket_id, name) values ('fotos', '00000000-0000-0000-0000-00000000000b/vision/2.jpg');
    raise exception 'FALHA: A gravou na pasta de B';
  exception when insufficient_privilege or check_violation then null;
  end;
  assert (select count(*) from storage.objects where bucket_id='fotos') = 1, 'A só vê as próprias fotos';
end $$;
reset role;
do $$ begin
  assert (select public from storage.buckets where id='fotos') = false, 'bucket fotos deve ser privado';
end $$;

select 'RLS ok' as resultado;
