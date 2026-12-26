-- Conta de 4 números (@htcs.app) ganha e-mail e senha nova de uma vez: ou muda tudo, ou nada. Só vale para a conta de quem chama.
create function public.htcs_por_email(novo text, senha text) returns text language plpgsql security definer set search_path='' as $f$
declare u uuid := auth.uid();
begin
  novo := lower(btrim(novo));
  if u is null or not exists(select 1 from auth.users where id=u and email like '%@htcs.app') then raise exception 'Esta conta não precisa trocar.'; end if;
  if novo !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(novo)>254 or novo like '%@htcs.app' then raise exception 'Confira o e-mail digitado.'; end if;
  if senha !~ '^[0-9a-f]{64}$' then raise exception 'Senha inválida.'; end if;
  if exists(select 1 from auth.users where lower(email)=novo) then raise exception 'Esse e-mail já está em uso em outro diário.'; end if;
  update auth.users set email=novo, encrypted_password=extensions.crypt(senha, extensions.gen_salt('bf',10)), updated_at=now() where id=u;
  update auth.identities set identity_data=identity_data||jsonb_build_object('email',novo), updated_at=now() where user_id=u and provider='email';
  return novo;
end $f$;
revoke all on function public.htcs_por_email(text,text) from public, anon;
grant execute on function public.htcs_por_email(text,text) to authenticated;
-- Depois da passagem: drop function public.htcs_por_email(text,text);
