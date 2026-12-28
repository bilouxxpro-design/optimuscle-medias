-- Rôles attendus par Supabase (hébergement sur ton serveur). Sur supabase.com ils existent déjà : passer directement au fichier 2.
do $$ begin
  if not exists (select from pg_roles where rolname='anon') then create role anon nologin noinherit; end if;
  if not exists (select from pg_roles where rolname='authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select from pg_roles where rolname='service_role') then create role service_role nologin noinherit bypassrls; end if;
  if not exists (select from pg_roles where rolname='authenticator') then create role authenticator noinherit login; end if;
  if not exists (select from pg_roles where rolname='supabase_auth_admin') then create role supabase_auth_admin noinherit createrole login; end if;
  if not exists (select from pg_roles where rolname='postgres') then create role postgres superuser; end if;
end $$;
grant anon, authenticated, service_role to authenticator;
create schema if not exists auth authorization supabase_auth_admin;
grant usage on schema auth to anon, authenticated, service_role;
alter role supabase_auth_admin set search_path = auth;
do $$ begin execute format('grant create on database %I to supabase_auth_admin', current_database()); end $$;
