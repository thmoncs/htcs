-- SÓ LEITURA: nada aqui altera o banco nem mostra dados pessoais.
-- Rode uma consulta de cada vez no SQL Editor do Supabase (ele mostra só o resultado da última).

-- 1) A proteção por linha (RLS) está ligada em public.kv? "rls_ligada" tem que ser true.
select c.relname as tabela, c.relrowsecurity as rls_ligada, c.relforcerowsecurity as rls_forcada
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname = 'kv';

-- 2) Regras de acesso. Cada uma deve comparar auth.uid() com a coluna do dono da linha.
--    Alerta: qual ou with_check igual a "true" (deixa qualquer um passar).
select policyname, permissive, roles, cmd, qual, with_check
from pg_catalog.pg_policies
where schemaname = 'public' and tablename = 'kv'
order by policyname;

-- 3) O que quem não entrou (anon) pode fazer na tabela. O ideal é tudo false;
--    se algum for true, só a RLS está protegendo.
select has_table_privilege('anon', 'public.kv', 'select') as anon_le,
       has_table_privilege('anon', 'public.kv', 'insert') as anon_insere,
       has_table_privilege('anon', 'public.kv', 'update') as anon_altera,
       has_table_privilege('anon', 'public.kv', 'delete') as anon_apaga;

-- 4) Quantas contas ainda usam o código antigo de 4 números (só a contagem).
select count(*) filter (where email like '%@htcs.app') as contas_antigas,
       count(*) filter (where email not like '%@htcs.app') as contas_com_email,
       count(*) as total
from auth.users;
