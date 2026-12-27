-- Botão "Excluir conta" do app: apaga só a conta de quem chama. As linhas do diário (public.kv) saem junto, pela chave estrangeira com on delete cascade.
create or replace function public.htcs_excluir_conta() returns void language plpgsql security definer set search_path='' as $f$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Entre na conta primeiro.'; end if;
  delete from auth.users where id=u;
end $f$;
revoke all on function public.htcs_excluir_conta() from public, anon;
grant execute on function public.htcs_excluir_conta() to authenticated;
