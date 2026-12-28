-- Tables de l'outil. Peut être relancé sans danger.
create or replace function public.cle_texte(t text) returns text language sql immutable parallel safe as $$
  select trim(both ' ' from regexp_replace(translate(lower(replace(replace(coalesce(t,''),'œ','oe'),'æ','ae')),
    'àâäáãçéèêëîïíìôöóòõùûüúÿñÀÂÄÇÉÈÊËÎÏÔÖÙÛÜ','aaaaaceeeeiiiiooooouuuuynaaaceeeeiioouuu'),'[^a-z0-9]+',' ','g')) $$;
create or replace function public.cle_tel(t text) returns text language sql immutable parallel safe as $$
  select case when d ~ '^0[1-9][0-9]{8}$' then d end from (select regexp_replace(regexp_replace(coalesce(t,''),'[^0-9]','','g'),'^(0033|33)(?=[1-9])','0') d) x $$;

create table if not exists public.prospects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 160),
  categorie text not null default 'autre',
  adresse text not null default '', cp text not null default '', ville text not null default '',
  lat double precision, lon double precision,
  tel text not null default '', email text not null default '', site text not null default '',
  reseaux jsonb not null default '{}', horaires text not null default '',
  siret text not null default '', reseau text not null default '', societe boolean, salaries boolean, cree_entreprise date,
  sources jsonb not null default '[]', place_id text not null default '',
  statut text not null default 'nouveau' check (statut in ('nouveau','a_analyser','a_contacter','contacte','en_attente','interesse','devis','gagne','refuse')),
  site_etat text not null default 'inconnu' check (site_etat in ('aucun','panne','ameliorer','pro','a_analyser','inconnu')),
  rapport jsonb, score_site int check (score_site between 0 and 100),
  potentiel int not null default 0 check (potentiel between 0 and 100), raisons jsonb not null default '[]',
  montant numeric(10,2) not null default 0 check (montant >= 0),
  textes jsonb not null default '{}',
  contacte_le timestamptz, dernier_contact timestamptz, canal text not null default '', nb_contacts int not null default 0,
  repondu_le timestamptz, gagne_le timestamptz,
  cree_le timestamptz not null default now(), maj_le timestamptz not null default now(),
  tel_cle text generated always as (public.cle_tel(tel)) stored,
  nom_cle text generated always as (public.cle_texte(nom)) stored,
  ville_cle text generated always as (public.cle_texte(ville)) stored
);
-- Pas de doublons : même SIRET, même numéro, même e-mail, ou même nom dans la même ville
create unique index if not exists prospects_siret on public.prospects(user_id, siret) where siret <> '';
create unique index if not exists prospects_tel on public.prospects(user_id, tel_cle) where tel_cle is not null;
create unique index if not exists prospects_email on public.prospects(user_id, lower(email)) where email <> '';
create unique index if not exists prospects_nom on public.prospects(user_id, nom_cle, ville_cle);
create index if not exists prospects_statut on public.prospects(user_id, statut);

create table if not exists public.activites (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  type text not null check (type in ('ajout','statut','note','message','reponse','analyse','rappel')),
  contenu text not null default '' check (length(contenu) <= 6000), detail jsonb not null default '{}',
  cree_le timestamptz not null default now()
);
create index if not exists activites_prospect on public.activites(prospect_id, cree_le desc);
create index if not exists activites_date on public.activites(user_id, type, cree_le);

create table if not exists public.rappels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  titre text not null check (length(titre) between 1 and 200), echeance timestamptz not null,
  relance boolean not null default false, fait_le timestamptz, cree_le timestamptz not null default now()
);
create index if not exists rappels_ouverts on public.rappels(user_id, echeance) where fait_le is null;

create table if not exists public.reglages (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  signature text not null default 'Bilal, CIVILAB', accent text not null default 'violet' check (accent in ('violet','bleu')),
  prix_site numeric(10,2) not null default 250, relance_jours int not null default 3 check (relance_jours between 1 and 30),
  objectif_jour int not null default 10 check (objectif_jour between 1 and 40), ville text not null default 'Montbéliard', maj_le timestamptz not null default now()
);
-- Clés et mots de passe d'application : chiffrés par le serveur, illisibles depuis le navigateur
create table if not exists public.cles (user_id uuid primary key references auth.users(id) on delete cascade, donnees text not null, maj_le timestamptz not null default now());
create table if not exists public.liens (code text primary key, user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, cible text not null, cree_le timestamptz not null default now());
create table if not exists public.compteurs (user_id uuid not null references auth.users(id) on delete cascade, cle text not null, n int not null default 0, primary key(user_id, cle));

-- Dates de contact, de réponse et de vente tenues par la base : les chiffres du tableau de bord ne dépendent pas d'un oubli
create or replace function public.suivre_statut() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.maj_le = now(); new.user_id = old.user_id; end if;
  if tg_op = 'INSERT' or new.statut is distinct from old.statut then
    if new.statut in ('contacte','en_attente','interesse','devis','gagne') and new.contacte_le is null then new.contacte_le = coalesce(new.dernier_contact, now()); end if;
    if new.contacte_le is not null and new.dernier_contact is null then new.dernier_contact = new.contacte_le; end if;
    if new.statut in ('interesse','devis','gagne') and new.repondu_le is null then new.repondu_le = now(); end if;
    if new.statut = 'refuse' and new.contacte_le is not null and new.repondu_le is null then new.repondu_le = now(); end if;
    if new.statut = 'gagne' and new.gagne_le is null then new.gagne_le = now(); end if;
    if new.statut <> 'gagne' then new.gagne_le = null; end if;
  end if;
  return new;
end $$;
create or replace trigger prospects_statut_avant before insert or update on public.prospects for each row execute function public.suivre_statut();
create or replace function public.journal_statut() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then insert into activites(user_id,prospect_id,type,contenu) values (new.user_id,new.id,'ajout','');
  elsif new.statut is distinct from old.statut then
    insert into activites(user_id,prospect_id,type,contenu,detail) values (new.user_id,new.id,'statut','',jsonb_build_object('de',old.statut,'a',new.statut));
    if new.statut in ('gagne','refuse','interesse','devis') then update rappels set fait_le = now() where prospect_id = new.id and relance and fait_le is null; end if;
  end if;
  return null;
end $$;
create or replace trigger prospects_statut_apres after insert or update on public.prospects for each row execute function public.journal_statut();

-- Ajout en lot : les doublons sont ignorés et comptés, jamais recopiés
create or replace function public.ajouter_prospects(lignes jsonb) returns jsonb language plpgsql security invoker set search_path = public as $$
declare l jsonb; i uuid; ids jsonb := '[]'; doubles int := 0;
begin
  if jsonb_typeof(lignes) <> 'array' or jsonb_array_length(lignes) > 1000 then raise exception 'liste incorrecte'; end if;
  for l in select * from jsonb_array_elements(lignes) loop
    i := null;
    insert into prospects(nom,categorie,adresse,cp,ville,lat,lon,tel,email,site,reseaux,horaires,siret,reseau,societe,salaries,cree_entreprise,sources,statut,site_etat,potentiel,raisons,montant,dernier_contact,canal,nb_contacts)
    values (left(l->>'nom',160),coalesce(l->>'categorie','autre'),coalesce(l->>'adresse',''),coalesce(l->>'cp',''),coalesce(l->>'ville',''),(l->>'lat')::float8,(l->>'lon')::float8,
      coalesce(l->>'tel',''),coalesce(l->>'email',''),coalesce(l->>'site',''),coalesce(l->'reseaux','{}'),coalesce(l->>'horaires',''),coalesce(l->>'siret',''),coalesce(l->>'reseau',''),
      (l->>'societe')::boolean,(l->>'salaries')::boolean,(l->>'cree_entreprise')::date,coalesce(l->'sources','[]'),coalesce(l->>'statut','nouveau'),coalesce(l->>'site_etat','inconnu'),
      coalesce((l->>'potentiel')::int,0),coalesce(l->'raisons','[]'),coalesce((l->>'montant')::numeric,0),(l->>'dernier_contact')::timestamptz,coalesce(l->>'canal',''),coalesce((l->>'nb_contacts')::int,0))
    on conflict do nothing returning id into i;
    if i is null then doubles := doubles + 1; else ids := ids || to_jsonb(i); end if;
  end loop;
  return jsonb_build_object('ids', ids, 'doublons', doubles);
end $$;
create or replace function public.compter(p_user uuid, p_cle text, p_max int) returns boolean language plpgsql set search_path = public as $$
declare v int; begin
  insert into compteurs(user_id,cle,n) values (p_user,p_cle,1) on conflict (user_id,cle) do update set n = compteurs.n + 1 where compteurs.n < p_max returning n into v;
  return v is not null; end $$;

-- Chacun ne voit que ses lignes
do $$ declare t text; begin
  foreach t in array array['prospects','activites','rappels','reglages','liens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists a_moi on public.%I', t);
    execute format('create policy a_moi on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
  alter table public.cles enable row level security; alter table public.compteurs enable row level security;
end $$;
-- un rappel ou une note ne peut viser que son propre prospect
create or replace function public.verifier_prospect() returns trigger language plpgsql set search_path = public as $$
begin if not exists (select 1 from prospects p where p.id = new.prospect_id and p.user_id = new.user_id) then raise exception 'prospect inconnu'; end if; return new; end $$;
create or replace trigger activites_prospect_ok before insert on public.activites for each row execute function public.verifier_prospect();
create or replace trigger rappels_prospect_ok before insert or update on public.rappels for each row execute function public.verifier_prospect();

grant usage on schema public to anon, authenticated, service_role;
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on public.prospects, public.activites, public.rappels, public.reglages, public.liens to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke execute on function public.compter(uuid,text,int) from public, anon, authenticated;
grant execute on function public.compter(uuid,text,int) to service_role;
revoke execute on function public.ajouter_prospects(jsonb) from public, anon;
grant execute on function public.ajouter_prospects(jsonb) to authenticated, service_role;
notify pgrst, 'reload schema';
