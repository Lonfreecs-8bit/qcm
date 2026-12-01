-- QCM Trainer : mode en ligne (groupes, progression partagée, course d'examen blanc).
-- À exécuter UNE fois dans Supabase : SQL Editor > New query > coller > Run. Peut être relancé sans risque.
--
-- Principe de sécurité : les tables ne sont lisibles par personne (RLS activée, aucune politique).
-- L'app n'appelle que les fonctions qcm_* ci-dessous (SECURITY DEFINER), qui vérifient à chaque appel
-- la clé personnelle de l'appareil (stockée hachée) et ne donnent accès qu'aux données du groupe de ce membre.
-- Aucun texte de QCM n'est stocké : seulement des identifiants, des notes et des numéros de chapitre.

-- ---------- tables ----------
create table if not exists qcm_groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table if not exists qcm_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references qcm_groups(id) on delete cascade,
  token_hash bytea not null unique,
  pseudo text not null check (char_length(pseudo) between 1 and 24),
  share text not null default 'all' check (share in ('all', 'totals')),
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create unique index if not exists qcm_members_pseudo on qcm_members (group_id, lower(pseudo));

-- Une ligne par réponse. Clé = (membre, QCM, horodatage) : renvoyer deux fois la même réponse est sans effet.
create table if not exists qcm_events (
  member_id uuid not null references qcm_members(id) on delete cascade,
  item_id text not null check (char_length(item_id) <= 80),
  ts bigint not null,
  blk text,
  ch int not null default 0,
  score real not null check (score between 0 and 1),
  fautes int not null default 0,
  mode text not null default 'train',
  primary key (member_id, item_id, ts)
);
create index if not exists qcm_events_member_ts on qcm_events (member_id, ts);

create table if not exists qcm_races (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references qcm_groups(id) on delete cascade,
  host_id uuid references qcm_members(id) on delete set null,
  item_ids jsonb not null,
  duration_min int not null default 45 check (duration_min between 5 and 180),
  created_ms bigint not null,
  start_at bigint,
  cancelled boolean not null default false
);
create index if not exists qcm_races_group on qcm_races (group_id, created_ms desc);

create table if not exists qcm_race_players (
  race_id uuid not null references qcm_races(id) on delete cascade,
  member_id uuid not null references qcm_members(id) on delete cascade,
  answered int not null default 0,
  finished_ms bigint,
  score real,
  elapsed_ms bigint,
  primary key (race_id, member_id)
);

-- v5 : vitrine de badges (3 identifiants au plus)
alter table qcm_members add column if not exists showcase jsonb not null default '[]'::jsonb;

-- v5 : synchro chiffrée iPad <-> Mac. Le serveur ne voit qu'un identifiant anonyme et des données chiffrées sur l'appareil.
create table if not exists qcm_sync (
  box text primary key check (box ~ '^[0-9a-f]{64}$'),
  auth_hash bytea not null,
  rev bigint not null default 0,
  blob text not null,
  updated_ms bigint not null
);

-- v5 : duels asynchrones (mêmes QCM, chacun joue quand il veut, scores révélés quand les deux ont fini ou à l'échéance)
create table if not exists qcm_duels (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references qcm_groups(id) on delete cascade,
  a_id uuid references qcm_members(id) on delete cascade,
  b_id uuid references qcm_members(id) on delete cascade,
  item_ids jsonb not null,
  duration_min int not null default 10 check (duration_min between 3 and 60),
  created_ms bigint not null,
  expires_ms bigint not null,
  a_score real, a_elapsed bigint, a_done bigint,
  b_score real, b_elapsed bigint, b_done bigint,
  declined boolean not null default false
);
create index if not exists qcm_duels_group on qcm_duels (group_id, created_ms desc);

-- v6 : cartes de profil (photo, bannière, statut), visibles par les membres du groupe
create table if not exists qcm_profiles (
  member_id uuid primary key references qcm_members(id) on delete cascade,
  rev bigint not null default 0,
  card jsonb not null,
  updated_ms bigint not null
);
alter table qcm_profiles enable row level security;
revoke all on qcm_profiles from anon, authenticated;
alter table qcm_sync enable row level security;
alter table qcm_duels enable row level security;
revoke all on qcm_sync, qcm_duels from anon, authenticated;
alter table qcm_groups enable row level security;
alter table qcm_members enable row level security;
alter table qcm_events enable row level security;
alter table qcm_races enable row level security;
alter table qcm_race_players enable row level security;
revoke all on qcm_groups, qcm_members, qcm_events, qcm_races, qcm_race_players from anon, authenticated;

-- ---------- utilitaires internes (non appelables depuis l'app) ----------
create or replace function _qcm_now() returns bigint language sql stable as
$$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;

-- Jour (AAAAMMJJ) d'un horodatage en ms, décalé du fuseau du client (tz en ms).
create or replace function _qcm_daykey(p_ts bigint, p_tz bigint) returns int language sql stable as
$$ select to_char(to_timestamp((p_ts + p_tz) / 1000.0) at time zone 'UTC', 'YYYYMMDD')::int $$;

create or replace function _qcm_me(p_token text) returns qcm_members
language plpgsql security definer set search_path = public, pg_temp as $$
declare m qcm_members;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then raise exception 'auth'; end if;
  select * into m from qcm_members where token_hash = sha256(convert_to(p_token, 'UTF8'));
  if not found then raise exception 'auth'; end if;
  return m;
end $$;

create or replace function _qcm_newcode() returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- 31 caractères, sans I L O 0 1
  c text; b bytea; i int; tries int := 0;
begin
  loop
    b := uuid_send(gen_random_uuid()); c := '';
    for i in 0..5 loop c := c || substr(alphabet, (get_byte(b, i) % 31) + 1, 1); end loop;
    exit when not exists (select 1 from qcm_groups where code = c);
    tries := tries + 1;
    if tries > 20 then raise exception 'code_gen'; end if;
  end loop;
  return c;
end $$;

-- Phase d'une course : lobby (attente) > running (compte à rebours puis épreuve) > over. 'cancelled' = annulée ou salle d'attente périmée.
create or replace function _qcm_phase(r qcm_races, p_now bigint) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare np int; nf int;
begin
  if r.cancelled then return 'cancelled'; end if;
  if r.start_at is null then
    return case when p_now - r.created_ms > 1800000 then 'cancelled' else 'lobby' end;
  end if;
  select count(*), count(finished_ms) into np, nf from qcm_race_players where race_id = r.id;
  if p_now > r.start_at + r.duration_min * 60000 + 60000 or (np > 0 and np = nf) then return 'over'; end if;
  return 'running';
end $$;

-- État d'une course vu par un membre. Les notes des autres ne sont révélées qu'une fois que le membre a fini lui-même
-- (ou que la course est terminée) : pas de triche en regardant la progression des notes pendant l'épreuve.
create or replace function _qcm_race_json(p_race uuid, p_viewer uuid, p_now bigint) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare r qcm_races; ph text; vfin boolean; reveal boolean;
begin
  select * into r from qcm_races where id = p_race;
  ph := _qcm_phase(r, p_now);
  select (finished_ms is not null) into vfin from qcm_race_players where race_id = r.id and member_id = p_viewer;
  vfin := coalesce(vfin, false);
  reveal := ph = 'over' or vfin;
  return jsonb_build_object(
    'id', r.id, 'phase', ph, 'host', r.host_id,
    'host_pseudo', (select pseudo from qcm_members where id = r.host_id),
    'ids', r.item_ids, 'n', jsonb_array_length(r.item_ids), 'duration_min', r.duration_min,
    'start_at', r.start_at,
    'end_at', case when r.start_at is not null then r.start_at + r.duration_min * 60000 end,
    'created_ms', r.created_ms,
    'me_joined', exists (select 1 from qcm_race_players where race_id = r.id and member_id = p_viewer),
    'me_finished', vfin,
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', m.id, 'pseudo', m.pseudo, 'answered', rp.answered, 'finished', rp.finished_ms is not null,
          'score', case when reveal and rp.finished_ms is not null then rp.score end,
          'elapsed_ms', case when reveal and rp.finished_ms is not null then rp.elapsed_ms end)
        order by case when reveal then rp.score end desc nulls last, case when reveal then rp.elapsed_ms end, m.pseudo)
      from qcm_race_players rp join qcm_members m on m.id = rp.member_id where rp.race_id = r.id), '[]'::jsonb));
end $$;

-- ---------- API : groupes ----------
create or replace function qcm_create_group(p_name text, p_pseudo text, p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g qcm_groups; m qcm_members; nm text := btrim(coalesce(p_name, '')); ps text := btrim(coalesce(p_pseudo, ''));
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then raise exception 'auth'; end if;
  if char_length(nm) not between 1 and 40 then raise exception 'bad_name'; end if;
  if char_length(ps) not between 1 and 24 then raise exception 'bad_pseudo'; end if;
  if exists (select 1 from qcm_members where token_hash = sha256(convert_to(p_token, 'UTF8'))) then raise exception 'token_in_use'; end if;
  insert into qcm_groups (code, name) values (_qcm_newcode(), nm) returning * into g;
  insert into qcm_members (group_id, token_hash, pseudo) values (g.id, sha256(convert_to(p_token, 'UTF8')), ps) returning * into m;
  return jsonb_build_object('code', g.code, 'name', g.name, 'member', m.id, 'pseudo', m.pseudo, 'share', m.share);
end $$;

-- Rejoint un groupe. Si la clé personnelle est déjà connue dans CE groupe (même personne, autre appareil), on la reconnecte.
create or replace function qcm_join_group(p_code text, p_pseudo text, p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g qcm_groups; m qcm_members; ps text := btrim(coalesce(p_pseudo, '')); h bytea;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then raise exception 'auth'; end if;
  h := sha256(convert_to(p_token, 'UTF8'));
  select * into g from qcm_groups where code = upper(btrim(coalesce(p_code, '')));
  if not found then raise exception 'group_not_found'; end if;
  select * into m from qcm_members where token_hash = h;
  if found then
    if m.group_id <> g.id then raise exception 'token_in_use'; end if;
    if char_length(ps) between 1 and 24 and lower(ps) <> lower(m.pseudo) then
      if exists (select 1 from qcm_members where group_id = g.id and lower(pseudo) = lower(ps) and id <> m.id) then raise exception 'pseudo_taken'; end if;
      update qcm_members set pseudo = ps where id = m.id returning * into m;
    end if;
  else
    if char_length(ps) not between 1 and 24 then raise exception 'bad_pseudo'; end if;
    if (select count(*) from qcm_members where group_id = g.id) >= 40 then raise exception 'group_full'; end if;
    if exists (select 1 from qcm_members where group_id = g.id and lower(pseudo) = lower(ps)) then raise exception 'pseudo_taken'; end if;
    insert into qcm_members (group_id, token_hash, pseudo) values (g.id, h, ps) returning * into m;
  end if;
  return jsonb_build_object('code', g.code, 'name', g.name, 'member', m.id, 'pseudo', m.pseudo, 'share', m.share);
end $$;

create or replace function qcm_leave_group(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  delete from qcm_members where id = me.id;
  delete from qcm_groups g where g.id = me.group_id and not exists (select 1 from qcm_members where group_id = g.id);
  return jsonb_build_object('ok', true);
end $$;

create or replace function qcm_set_profile(p_token text, p_pseudo text default null, p_share text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; ps text := btrim(coalesce(p_pseudo, ''));
begin
  me := _qcm_me(p_token);
  if p_share is not null then
    if p_share not in ('all', 'totals') then raise exception 'bad_share'; end if;
    update qcm_members set share = p_share where id = me.id;
  end if;
  if ps <> '' then
    if char_length(ps) > 24 then raise exception 'bad_pseudo'; end if;
    if exists (select 1 from qcm_members where group_id = me.group_id and lower(pseudo) = lower(ps) and id <> me.id) then raise exception 'pseudo_taken'; end if;
    update qcm_members set pseudo = ps where id = me.id;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- API : synchronisation des réponses ----------
create or replace function qcm_push_events(p_token text, p_events jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; n int; total int; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  if p_events is null or jsonb_typeof(p_events) <> 'array' then raise exception 'bad_events'; end if;
  total := jsonb_array_length(p_events);
  if total > 1000 then raise exception 'too_many'; end if;
  insert into qcm_events (member_id, item_id, ts, blk, ch, score, fautes, mode)
  select me.id, e ->> 'i', (e ->> 't')::bigint, left(e ->> 'b', 32), coalesce((e ->> 'c')::int, 0),
         (e ->> 's')::real, coalesce((e ->> 'f')::int, 0), left(coalesce(e ->> 'm', 'train'), 12)
  from jsonb_array_elements(p_events) e
  where jsonb_typeof(e) = 'object'
    and char_length(coalesce(e ->> 'i', '')) between 1 and 80
    and (e ->> 't') ~ '^\d{12,14}$'
    and (e ->> 't')::bigint between 1577836800000 and now_ms + 86400000
    and (e ->> 's') ~ '^(0|1|0\.\d+)$' and (e ->> 's')::real between 0 and 1
  on conflict do nothing;
  get diagnostics n = row_count;
  update qcm_members set last_seen = now() where id = me.id;
  return jsonb_build_object('received', total, 'new', n);
end $$;

create or replace function qcm_clear_events(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  delete from qcm_events where member_id = me.id;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- API : statistiques du groupe ----------
-- Pour chaque membre : activité (total, aujourd'hui, 7 jours, jours actifs) et, s'il partage « tout », la progression par chapitre et par bloc
-- (nombre de QCM vus et moyenne de la dernière note de chaque QCM, comme sur l'accueil).
create or replace function qcm_group_stats(p_token text, p_tz int default 0) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me qcm_members; g qcm_groups; now_ms bigint := _qcm_now();
  tz_ms bigint := (greatest(-840, least(840, coalesce(p_tz, 0))))::bigint * 60000;
  v_today int; v_members jsonb; v_races jsonb; v_days bigint; v_monday bigint;
begin
  me := _qcm_me(p_token);
  select * into g from qcm_groups where id = me.group_id;
  v_today := _qcm_daykey(now_ms, tz_ms);
  -- Lundi 0 h, heure de l'appareil (le 1er janvier 1970 était un jeudi) : début du défi de la semaine.
  v_days := floor((now_ms + tz_ms)::numeric / 86400000)::bigint;
  v_monday := (v_days - ((v_days + 3) % 7)) * 86400000 - tz_ms;
  update qcm_members set last_seen = now() where id = me.id and last_seen < now() - interval '20 seconds';

  with mem as (select * from qcm_members where group_id = g.id),
  evall as (select e.* from qcm_events e join mem on mem.id = e.member_id),
  ev as (select * from evall where mode <> 'tf'), -- les cartes Vrai/Faux ne comptent pas comme des QCM répondus
  tfx as (select member_id, (count(*) filter (where score >= 1) * 2)::bigint as x from evall where mode = 'tf' group by member_id),
  last_ev as (select distinct on (member_id, item_id) member_id, item_id, blk, ch, score from ev order by member_id, item_id, ts desc),
  tot as (
    select member_id, count(*) as n,
           count(*) filter (where ts >= now_ms - 7 * 86400000::bigint) as wk,
           count(*) filter (where _qcm_daykey(ts, tz_ms) = v_today) as td,
           count(*) filter (where ts >= v_monday) as wc,
           -- même formule que l'app (gamify.js) : 10 × la note, + 5 pour un QCM parfait
           sum(round((score * 10)::numeric) + case when score >= 1 then 5 else 0 end)::bigint as xp
    from ev group by member_id),
  dys as (
    select member_id, jsonb_agg(dk order by dk desc) as days
    from (select distinct member_id, _qcm_daykey(ts, tz_ms) as dk from ev where ts >= now_ms - 60 * 86400000::bigint) x group by member_id),
  sn as (select member_id, count(*) as seen, avg(score) as avg from last_ev group by member_id),
  bych as (
    select member_id, jsonb_object_agg(ch::text, jsonb_build_object('seen', s, 'avg', round(a::numeric, 3))) as j
    from (select member_id, ch, count(*) as s, avg(score) as a from last_ev where ch > 0 group by member_id, ch) x group by member_id),
  bybl as (
    select member_id, jsonb_object_agg(blk, jsonb_build_object('seen', s, 'avg', round(a::numeric, 3))) as j
    from (select member_id, blk, count(*) as s, avg(score) as a from last_ev where blk is not null group by member_id, blk) x group by member_id)
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', mem.id, 'pseudo', mem.pseudo, 'share', mem.share,
      'last_seen', (extract(epoch from mem.last_seen) * 1000)::bigint,
      'total', coalesce(tot.n, 0), 'today', coalesce(tot.td, 0), 'week', coalesce(tot.wk, 0),
      'wk_cal', coalesce(tot.wc, 0), 'xp', coalesce(tot.xp, 0) + coalesce(tfx.x, 0), 'showcase', mem.showcase,
      'days', coalesce(dys.days, '[]'::jsonb),
      'seen', case when mem.share = 'all' or mem.id = me.id then coalesce(sn.seen, 0) end,
      'avg', case when mem.share = 'all' or mem.id = me.id then round(sn.avg::numeric, 3) end,
      'ch', case when mem.share = 'all' or mem.id = me.id then coalesce(bych.j, '{}'::jsonb) end,
      'blk', case when mem.share = 'all' or mem.id = me.id then coalesce(bybl.j, '{}'::jsonb) end
    ) order by mem.joined_at), '[]'::jsonb)
  into v_members
  from mem
  left join tot on tot.member_id = mem.id left join tfx on tfx.member_id = mem.id left join dys on dys.member_id = mem.id left join sn on sn.member_id = mem.id
  left join bych on bych.member_id = mem.id left join bybl on bybl.member_id = mem.id;

  select coalesce(jsonb_agg(x.j order by x.created desc), '[]'::jsonb) into v_races
  from (
    select r.created_ms as created, jsonb_build_object('id', r.id, 'created_ms', r.created_ms, 'n', jsonb_array_length(r.item_ids),
      'players', (select jsonb_agg(jsonb_build_object('pseudo', m.pseudo, 'score', rp.score, 'elapsed_ms', rp.elapsed_ms) order by rp.score desc nulls last, rp.elapsed_ms)
                  from qcm_race_players rp join qcm_members m on m.id = rp.member_id where rp.race_id = r.id and rp.finished_ms is not null)) as j
    from qcm_races r
    where r.group_id = g.id and r.start_at is not null and _qcm_phase(r, now_ms) = 'over'
      and exists (select 1 from qcm_race_players where race_id = r.id and finished_ms is not null)
    order by r.created_ms desc limit 5) x;

  return jsonb_build_object('group', jsonb_build_object('name', g.name, 'code', g.code), 'me', me.id, 'now', now_ms,
                            'members', v_members, 'races', v_races);
end $$;

-- ---------- API : course d'examen blanc ----------
create or replace function qcm_race_state(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; rid uuid; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  select id into rid from qcm_races where group_id = me.group_id and not cancelled order by created_ms desc limit 1;
  return jsonb_build_object('now', now_ms, 'race', case when rid is null then null else _qcm_race_json(rid, me.id, now_ms) end);
end $$;

create or replace function qcm_race_create(p_token text, p_ids jsonb, p_duration int default 45) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; r qcm_races; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  if p_ids is null or jsonb_typeof(p_ids) <> 'array' or jsonb_array_length(p_ids) not between 1 and 60 then raise exception 'bad_ids'; end if;
  if exists (select 1 from jsonb_array_elements(p_ids) e where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') > 80) then raise exception 'bad_ids'; end if;
  if p_duration is null or p_duration not between 5 and 180 then raise exception 'bad_duration'; end if;
  for r in select * from qcm_races where group_id = me.group_id and not cancelled and created_ms > now_ms - 86400000 loop
    if _qcm_phase(r, now_ms) in ('lobby', 'running') then raise exception 'race_active'; end if;
  end loop;
  insert into qcm_races (group_id, host_id, item_ids, duration_min, created_ms) values (me.group_id, me.id, p_ids, p_duration, now_ms) returning * into r;
  insert into qcm_race_players (race_id, member_id) values (r.id, me.id);
  return jsonb_build_object('now', now_ms, 'race', _qcm_race_json(r.id, me.id, now_ms));
end $$;

create or replace function qcm_race_join(p_token text, p_race uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; r qcm_races; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  select * into r from qcm_races where id = p_race and group_id = me.group_id;
  if not found then raise exception 'race_not_found'; end if;
  if _qcm_phase(r, now_ms) <> 'lobby' then raise exception 'race_closed'; end if;
  insert into qcm_race_players (race_id, member_id) values (r.id, me.id) on conflict do nothing;
  return jsonb_build_object('now', now_ms, 'race', _qcm_race_json(r.id, me.id, now_ms));
end $$;

-- Lancement par l'organisateur : départ 10 secondes plus tard, à l'horloge du serveur (tous les appareils partent ensemble).
create or replace function qcm_race_start(p_token text, p_race uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; r qcm_races; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  select * into r from qcm_races where id = p_race and group_id = me.group_id;
  if not found then raise exception 'race_not_found'; end if;
  if r.host_id is distinct from me.id then raise exception 'not_host'; end if;
  if _qcm_phase(r, now_ms) <> 'lobby' then raise exception 'race_closed'; end if;
  update qcm_races set start_at = now_ms + 10000 where id = r.id;
  return jsonb_build_object('now', now_ms, 'race', _qcm_race_json(r.id, me.id, now_ms));
end $$;

create or replace function qcm_race_cancel(p_token text, p_race uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; r qcm_races; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  select * into r from qcm_races where id = p_race and group_id = me.group_id;
  if not found then raise exception 'race_not_found'; end if;
  if r.host_id is distinct from me.id then raise exception 'not_host'; end if;
  if _qcm_phase(r, now_ms) <> 'lobby' then raise exception 'race_closed'; end if;
  update qcm_races set cancelled = true where id = r.id;
  return jsonb_build_object('now', now_ms, 'race', null);
end $$;

-- Progression (nombre de questions répondues) : renvoie aussi l'état de la course, ce qui sert de rafraîchissement.
create or replace function qcm_race_progress(p_token text, p_race uuid, p_answered int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; r qcm_races; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  select * into r from qcm_races where id = p_race and group_id = me.group_id;
  if not found then raise exception 'race_not_found'; end if;
  if r.start_at is not null and now_ms <= r.start_at + r.duration_min * 60000 + 60000 then
    update qcm_race_players set answered = greatest(0, least(coalesce(p_answered, 0), jsonb_array_length(r.item_ids)))
    where race_id = r.id and member_id = me.id and finished_ms is null;
  end if;
  return jsonb_build_object('now', now_ms, 'race', _qcm_race_json(r.id, me.id, now_ms));
end $$;

-- Fin de l'épreuve. Acceptée jusqu'à 24 h après le départ : un appareil resté hors-ligne peut envoyer sa note plus tard.
-- La note est calculée par l'appareil (le serveur ne connaît pas les corrigés) : à utiliser entre amis.
create or replace function qcm_race_finish(p_token text, p_race uuid, p_score real, p_answered int, p_elapsed_ms bigint) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; r qcm_races; now_ms bigint := _qcm_now(); n int;
begin
  me := _qcm_me(p_token);
  select * into r from qcm_races where id = p_race and group_id = me.group_id;
  if not found then raise exception 'race_not_found'; end if;
  if r.start_at is null or now_ms > r.start_at + 86400000 then raise exception 'race_closed'; end if;
  if not exists (select 1 from qcm_race_players where race_id = r.id and member_id = me.id) then raise exception 'not_in_race'; end if;
  n := jsonb_array_length(r.item_ids);
  update qcm_race_players set
    finished_ms = now_ms,
    score = greatest(0, least(coalesce(p_score, 0), n)),
    answered = greatest(0, least(coalesce(p_answered, 0), n)),
    elapsed_ms = greatest(0, least(coalesce(p_elapsed_ms, 0), r.duration_min * 60000 + 60000))
  where race_id = r.id and member_id = me.id and finished_ms is null;
  return jsonb_build_object('now', now_ms, 'race', _qcm_race_json(r.id, me.id, now_ms));
end $$;

-- ---------- droits : l'app (rôle anon) n'appelle que les fonctions qcm_* ----------
revoke all on function _qcm_now(), _qcm_daykey(bigint, bigint), _qcm_me(text), _qcm_newcode(), _qcm_phase(qcm_races, bigint), _qcm_race_json(uuid, uuid, bigint) from public, anon, authenticated;
revoke all on function
  qcm_create_group(text, text, text), qcm_join_group(text, text, text), qcm_leave_group(text), qcm_set_profile(text, text, text),
  qcm_push_events(text, jsonb), qcm_clear_events(text), qcm_group_stats(text, int),
  qcm_race_state(text), qcm_race_create(text, jsonb, int), qcm_race_join(text, uuid), qcm_race_start(text, uuid),
  qcm_race_cancel(text, uuid), qcm_race_progress(text, uuid, int), qcm_race_finish(text, uuid, real, int, bigint)
  from public;
grant execute on function
  qcm_create_group(text, text, text), qcm_join_group(text, text, text), qcm_leave_group(text), qcm_set_profile(text, text, text),
  qcm_push_events(text, jsonb), qcm_clear_events(text), qcm_group_stats(text, int),
  qcm_race_state(text), qcm_race_create(text, jsonb, int), qcm_race_join(text, uuid), qcm_race_start(text, uuid),
  qcm_race_cancel(text, uuid), qcm_race_progress(text, uuid, int), qcm_race_finish(text, uuid, real, int, bigint)
  to anon, authenticated;

-- ---------- API v5 : synchro chiffrée ----------
create or replace function qcm_sync_get(p_box text, p_auth text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r qcm_sync;
begin
  if p_box !~ '^[0-9a-f]{64}$' or char_length(coalesce(p_auth, '')) not between 32 and 128 then raise exception 'bad_box'; end if;
  select * into r from qcm_sync where box = p_box;
  if not found then return jsonb_build_object('rev', 0); end if;
  if r.auth_hash <> sha256(convert_to(p_auth, 'UTF8')) then raise exception 'auth'; end if;
  return jsonb_build_object('rev', r.rev, 'blob', r.blob, 'updated', r.updated_ms);
end $$;

-- Écriture « si personne n'a écrit entre-temps » : p_rev = version lue ; sinon on renvoie la version actuelle et l'appareil recommence.
create or replace function qcm_sync_put(p_box text, p_auth text, p_rev bigint, p_blob text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r qcm_sync; now_ms bigint := _qcm_now();
begin
  if p_box !~ '^[0-9a-f]{64}$' or char_length(coalesce(p_auth, '')) not between 32 and 128 then raise exception 'bad_box'; end if;
  if p_blob is null or char_length(p_blob) > 16000000 then raise exception 'too_big'; end if;
  select * into r from qcm_sync where box = p_box for update;
  if not found then
    if coalesce(p_rev, 0) <> 0 then return jsonb_build_object('ok', false, 'rev', 0); end if;
    insert into qcm_sync (box, auth_hash, rev, blob, updated_ms) values (p_box, sha256(convert_to(p_auth, 'UTF8')), 1, p_blob, now_ms) on conflict (box) do nothing;
    if not found then return jsonb_build_object('ok', false, 'rev', 1); end if;
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;
  if r.auth_hash <> sha256(convert_to(p_auth, 'UTF8')) then raise exception 'auth'; end if;
  if r.rev <> p_rev then return jsonb_build_object('ok', false, 'rev', r.rev); end if;
  update qcm_sync set rev = rev + 1, blob = p_blob, updated_ms = now_ms where box = p_box;
  return jsonb_build_object('ok', true, 'rev', r.rev + 1);
end $$;

create or replace function qcm_sync_delete(p_box text, p_auth text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_box !~ '^[0-9a-f]{64}$' then raise exception 'bad_box'; end if;
  delete from qcm_sync where box = p_box and auth_hash = sha256(convert_to(coalesce(p_auth, ''), 'UTF8'));
  return jsonb_build_object('ok', true);
end $$;

-- ---------- API v5 : vitrine, ligue de la semaine ----------
create or replace function qcm_set_showcase(p_token text, p_ids jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  if p_ids is null or jsonb_typeof(p_ids) <> 'array' or jsonb_array_length(p_ids) > 3 then raise exception 'bad_ids'; end if;
  if exists (select 1 from jsonb_array_elements(p_ids) e where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') > 24) then raise exception 'bad_ids'; end if;
  update qcm_members set showcase = p_ids where id = me.id;
  return jsonb_build_object('ok', true);
end $$;

-- XP de la semaine en cours et de la précédente (même formule que l'app, cartes Vrai/Faux à 2 XP).
create or replace function qcm_league(p_token text, p_tz int default 0) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; now_ms bigint := _qcm_now(); tz_ms bigint := (greatest(-840, least(840, coalesce(p_tz, 0))))::bigint * 60000; v_days bigint; v_monday bigint; res jsonb;
begin
  me := _qcm_me(p_token);
  v_days := floor((now_ms + tz_ms)::numeric / 86400000)::bigint;
  v_monday := (v_days - ((v_days + 3) % 7)) * 86400000 - tz_ms;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'pseudo', m.pseudo, 'showcase', m.showcase,
           'xp_week', coalesce(x.w, 0), 'xp_last', coalesce(x.l, 0)) order by coalesce(x.w, 0) desc), '[]'::jsonb) into res
  from qcm_members m
  left join (select member_id,
       sum(case when ts >= v_monday then (case when mode = 'tf' then (case when score >= 1 then 2 else 0 end) else round((score * 10)::numeric) + case when score >= 1 then 5 else 0 end end) else 0 end)::bigint as w,
       sum(case when ts >= v_monday - 7 * 86400000::bigint and ts < v_monday then (case when mode = 'tf' then (case when score >= 1 then 2 else 0 end) else round((score * 10)::numeric) + case when score >= 1 then 5 else 0 end end) else 0 end)::bigint as l
     from qcm_events where ts >= v_monday - 7 * 86400000::bigint group by member_id) x on x.member_id = m.id
  where m.group_id = me.group_id;
  return jsonb_build_object('me', me.id, 'monday', v_monday, 'now', now_ms, 'members', res);
end $$;

-- ---------- API v5 : duels ----------
create or replace function _qcm_duel_json(d qcm_duels, p_me uuid, now_ms bigint) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', d.id, 'ids', d.item_ids, 'duration_min', d.duration_min, 'created_ms', d.created_ms, 'expires_ms', d.expires_ms,
    'me_a', d.a_id = p_me, 'declined', d.declined,
    'opponent', (select pseudo from qcm_members where id = case when d.a_id = p_me then d.b_id else d.a_id end),
    'mine', case when d.a_id = p_me then jsonb_build_object('score', d.a_score, 'elapsed', d.a_elapsed, 'done', d.a_done) else jsonb_build_object('score', d.b_score, 'elapsed', d.b_elapsed, 'done', d.b_done) end,
    'theirs', case when (d.a_done is not null and d.b_done is not null) or now_ms > d.expires_ms or d.declined
      then (case when d.a_id = p_me then jsonb_build_object('score', d.b_score, 'elapsed', d.b_elapsed, 'done', d.b_done) else jsonb_build_object('score', d.a_score, 'elapsed', d.a_elapsed, 'done', d.a_done) end)
      else jsonb_build_object('done', (case when d.a_id = p_me then d.b_done else d.a_done end) is not null) end,
    'over', (d.a_done is not null and d.b_done is not null) or now_ms > d.expires_ms or d.declined)
$$;

create or replace function qcm_duel_create(p_token text, p_to uuid, p_ids jsonb, p_duration int default 10) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; d qcm_duels; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  if p_to = me.id or not exists (select 1 from qcm_members where id = p_to and group_id = me.group_id) then raise exception 'bad_opponent'; end if;
  if p_ids is null or jsonb_typeof(p_ids) <> 'array' or jsonb_array_length(p_ids) not between 3 and 20 then raise exception 'bad_ids'; end if;
  if (select count(*) from qcm_duels where a_id = me.id and a_done is null and expires_ms > now_ms) >= 5 then raise exception 'too_many'; end if;
  insert into qcm_duels (group_id, a_id, b_id, item_ids, duration_min, created_ms, expires_ms)
  values (me.group_id, me.id, p_to, p_ids, greatest(3, least(60, coalesce(p_duration, 10))), now_ms, now_ms + 48 * 3600000::bigint) returning * into d;
  return _qcm_duel_json(d, me.id, now_ms);
end $$;

create or replace function qcm_duel_list(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; now_ms bigint := _qcm_now(); res jsonb;
begin
  me := _qcm_me(p_token);
  select coalesce(jsonb_agg(_qcm_duel_json(x.d, me.id, now_ms) order by (x.d).created_ms desc), '[]'::jsonb) into res
  from (select d from qcm_duels d where (d.a_id = me.id or d.b_id = me.id) and d.created_ms > now_ms - 30 * 86400000::bigint order by d.created_ms desc limit 40) x;
  return jsonb_build_object('now', now_ms, 'duels', res);
end $$;

create or replace function qcm_duel_finish(p_token text, p_duel uuid, p_score real, p_elapsed bigint) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; d qcm_duels; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  select * into d from qcm_duels where id = p_duel for update;
  if not found or (d.a_id <> me.id and d.b_id <> me.id) then raise exception 'not_found'; end if;
  if d.declined or now_ms > d.expires_ms + 600000 then raise exception 'over'; end if;
  if p_score is null or p_score < 0 or p_score > jsonb_array_length(d.item_ids) then raise exception 'bad_score'; end if;
  if d.a_id = me.id and d.a_done is null then update qcm_duels set a_score = p_score, a_elapsed = greatest(0, p_elapsed), a_done = now_ms where id = d.id;
  elsif d.b_id = me.id and d.b_done is null then update qcm_duels set b_score = p_score, b_elapsed = greatest(0, p_elapsed), b_done = now_ms where id = d.id; end if;
  select * into d from qcm_duels where id = p_duel;
  return _qcm_duel_json(d, me.id, now_ms);
end $$;

create or replace function qcm_duel_decline(p_token text, p_duel uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  update qcm_duels set declined = true where id = p_duel and b_id = me.id and b_done is null;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function
  qcm_sync_get(text, text), qcm_sync_put(text, text, bigint, text), qcm_sync_delete(text, text),
  qcm_set_showcase(text, jsonb), qcm_league(text, int),
  qcm_duel_create(text, uuid, jsonb, int), qcm_duel_list(text), qcm_duel_finish(text, uuid, real, bigint), qcm_duel_decline(text, uuid)
  to anon, authenticated;

-- ---------- API v6 : cartes de profil ----------
create or replace function _qcm_img_ok(v jsonb, maxlen int) returns boolean language sql immutable as $$
  select v is null or jsonb_typeof(v) = 'null' or (jsonb_typeof(v) = 'string' and (v #>> '{}') ~ '^data:image/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$' and char_length(v #>> '{}') <= maxlen)
$$;
create or replace function qcm_profile_set(p_token text, p_card jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; r bigint;
begin
  me := _qcm_me(p_token);
  if p_card is null or jsonb_typeof(p_card) <> 'object' or char_length(p_card::text) > 2400000 then raise exception 'bad_card'; end if;
  if not (_qcm_img_ok(p_card -> 'pfp', 460000) and _qcm_img_ok(p_card -> 'banner', 1150000) and _qcm_img_ok(p_card #> '{status,img}', 560000)) then raise exception 'bad_image'; end if;
  if char_length(coalesce(p_card ->> 'name', '')) > 24 or char_length(coalesce(p_card #>> '{status,text}', '')) > 80 or char_length(coalesce(p_card #>> '{status,emoji}', '')) > 8 then raise exception 'too_long'; end if;
  if coalesce(p_card ->> 'color', '#000000') !~ '^#[0-9a-fA-F]{6}$' then raise exception 'bad_color'; end if;
  insert into qcm_profiles (member_id, rev, card, updated_ms) values (me.id, 1, p_card, _qcm_now())
  on conflict (member_id) do update set rev = qcm_profiles.rev + 1, card = excluded.card, updated_ms = excluded.updated_ms
  returning rev into r;
  return jsonb_build_object('ok', true, 'rev', r);
end $$;
create or replace function qcm_profile_revs(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; res jsonb;
begin
  me := _qcm_me(p_token);
  select coalesce(jsonb_object_agg(m.id::text, coalesce(pr.rev, 0)), '{}'::jsonb) into res from qcm_members m left join qcm_profiles pr on pr.member_id = m.id where m.group_id = me.group_id;
  return res;
end $$;
create or replace function qcm_profile_get(p_token text, p_ids jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; res jsonb;
begin
  me := _qcm_me(p_token);
  if p_ids is null or jsonb_typeof(p_ids) <> 'array' or jsonb_array_length(p_ids) > 40 then raise exception 'bad_ids'; end if;
  select coalesce(jsonb_object_agg(m.id::text, jsonb_build_object('rev', coalesce(pr.rev, 0), 'card', coalesce(pr.card, '{}'::jsonb))), '{}'::jsonb) into res
  from qcm_members m left join qcm_profiles pr on pr.member_id = m.id
  where m.group_id = me.group_id and m.id::text in (select jsonb_array_elements_text(p_ids));
  return res;
end $$;

-- ---------- API v6 : chemin parcouru du groupe (jour, 7 jours, 30 jours, tout) ----------
create or replace function qcm_group_journey(p_token text, p_tz int default 0, p_period text default 'week') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me qcm_members; now_ms bigint := _qcm_now(); tz_ms bigint := (greatest(-840, least(840, coalesce(p_tz, 0))))::bigint * 60000;
  v_days bigint; v_today bigint; v_start bigint; v_step bigint; v_first bigint; v_group jsonb; v_members jsonb; v_tl jsonb;
begin
  me := _qcm_me(p_token);
  if p_period not in ('day', 'week', 'month', 'all') then raise exception 'bad_period'; end if;
  v_days := floor((now_ms + tz_ms)::numeric / 86400000)::bigint;
  v_today := v_days * 86400000 - tz_ms; -- minuit, heure de l'appareil
  if p_period = 'day' then v_start := v_today; v_step := 3600000;
  elsif p_period = 'week' then v_start := v_today - 6 * 86400000::bigint; v_step := 86400000;
  elsif p_period = 'month' then v_start := v_today - 29 * 86400000::bigint; v_step := 86400000;
  else
    select min(e.ts) into v_first from qcm_events e join qcm_members m on m.id = e.member_id where m.group_id = me.group_id;
    v_step := 7 * 86400000::bigint;
    v_start := coalesce(v_first, now_ms);
    v_start := greatest(v_start, now_ms - 104 * v_step);
    v_days := floor((v_start + tz_ms)::numeric / 86400000)::bigint;
    v_start := (v_days - ((v_days + 3) % 7)) * 86400000 - tz_ms; -- lundi
  end if;
  with mem as (select * from qcm_members where group_id = me.group_id),
  ev as (select e.*, mem.share from qcm_events e join mem on mem.id = e.member_id where e.ts >= v_start and e.ts <= now_ms + 60000),
  per as (select member_id,
       count(*) filter (where mode <> 'tf') as n, count(*) filter (where mode <> 'tf' and score >= 1) as perfect, count(*) filter (where mode = 'tf') as tf,
       sum(case when mode = 'tf' then (case when score >= 1 then 2 else 0 end) else round((score * 10)::numeric) + case when score >= 1 then 5 else 0 end end)::bigint as xp,
       count(distinct _qcm_daykey(ts, tz_ms)) as days
     from ev group by member_id)
  select jsonb_build_object('n', coalesce(sum(per.n), 0), 'perfect', coalesce(sum(per.perfect), 0), 'tf', coalesce(sum(per.tf), 0), 'xp', coalesce(sum(per.xp), 0),
           'days', (select count(distinct _qcm_daykey(ts, tz_ms)) from ev), 'active', count(per.member_id),
           'chapters', (select count(distinct ch) from ev where ch > 0 and mode <> 'tf' and share = 'all')),
         coalesce(jsonb_agg(jsonb_build_object('id', mem.id, 'pseudo', mem.pseudo, 'n', coalesce(per.n, 0), 'perfect', coalesce(per.perfect, 0), 'xp', coalesce(per.xp, 0), 'days', coalesce(per.days, 0))
           order by coalesce(per.xp, 0) desc, mem.pseudo), '[]'::jsonb)
  into v_group, v_members
  from mem left join per on per.member_id = mem.id;
  select coalesce(jsonb_agg(jsonb_build_object('k', b.k, 'n', coalesce(c.n, 0)) order by b.k), '[]'::jsonb) into v_tl
  from (select generate_series(v_start, now_ms, v_step) as k) b
  left join (select v_start + floor((ts - v_start)::numeric / v_step)::bigint * v_step as k, count(*) as n from qcm_events e join qcm_members m on m.id = e.member_id
             where m.group_id = me.group_id and e.mode <> 'tf' and e.ts >= v_start group by 1) c on c.k = b.k;
  return jsonb_build_object('period', p_period, 'start', v_start, 'now', now_ms, 'group', v_group, 'members', v_members, 'timeline', v_tl);
end $$;

grant execute on function qcm_profile_set(text, jsonb), qcm_profile_revs(text), qcm_profile_get(text, jsonb), qcm_group_journey(text, int, text) to anon, authenticated;
