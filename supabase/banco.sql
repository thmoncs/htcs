-- O banco do htcs, como está no Supabase (copiado em 26/12/2026). Serve para recriar tudo num projeto novo e para conferir a proteção.
-- No projeto atual isto já existe: não precisa rodar. Não há dados nem senhas aqui. Depois deste, rode excluir-conta.sql.

-- Cada linha é um item do diário de uma pessoa. Apagar a conta apaga as linhas dela
create table if not exists public.kv (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  store      text        not null,
  k          text        not null,
  v          jsonb,
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, store, k)
);
create index if not exists kv_user_updated on public.kv using btree (user_id, updated_at);

-- PROTEÇÃO: cada conta só lê, cria, muda e apaga as próprias linhas. Sem isto, qualquer pessoa leria o diário de todos
alter table public.kv enable row level security;
drop policy if exists dono on public.kv;
create policy dono on public.kv for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- A hora de cada mudança é a do servidor, não a do aparelho
create or replace function public.kv_touch() returns trigger language plpgsql as $f$ begin new.updated_at = now(); return new; end $f$;
create or replace trigger kv_touch before insert or update on public.kv for each row execute function public.kv_touch();

-- O projeto também tem o gatilho ensure_rls (função rls_auto_enable): liga a proteção sozinho em toda tabela nova de public.
create or replace function public.rls_auto_enable() returns event_trigger language plpgsql security definer set search_path to 'pg_catalog' as $f$
declare cmd record; tbl name;
begin
  for cmd in select * from pg_event_trigger_ddl_commands()
    where command_tag in ('CREATE TABLE','CREATE TABLE AS','SELECT INTO') and object_type in ('table','partitioned table') and schema_name='public'
  loop
    begin
      select c.relname into tbl from pg_catalog.pg_class c where c.oid=cmd.objid;
      execute format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
    exception when others then raise log 'rls_auto_enable: falhou em %', cmd.object_identity;
    end;
  end loop;
end $f$;
drop event trigger if exists ensure_rls;
create event trigger ensure_rls on ddl_command_end when tag in ('CREATE TABLE','CREATE TABLE AS','SELECT INTO') execute function public.rls_auto_enable();
