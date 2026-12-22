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
  perform _qcm_quota('group', 1);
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
  if (select count(*) from qcm_events where member_id = me.id) + total > 200000 then raise exception 'too_many_events'; end if;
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
-- La copie chiffrée peut peser plusieurs Mo (historique, thèmes avec images) : le délai de 3 s du rôle anonyme la coupait (code 57014), d'où « synchronisation impossible ». Ces deux fonctions ont donc leur propre délai.
create or replace function qcm_sync_get(p_box text, p_auth text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp set statement_timeout = '90s' as $$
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
language plpgsql security definer set search_path = public, pg_temp set statement_timeout = '90s' as $$
declare r qcm_sync; now_ms bigint := _qcm_now(); v_size bigint := octet_length(p_blob);
begin
  if p_box !~ '^[0-9a-f]{64}$' or char_length(coalesce(p_auth, '')) not between 32 and 128 then raise exception 'bad_box'; end if;
  if p_blob is null or char_length(p_blob) > 16000000 then raise exception 'too_big'; end if;
  select * into r from qcm_sync where box = p_box for update;
  if not found then
    if coalesce(p_rev, 0) <> 0 then return jsonb_build_object('ok', false, 'rev', 0); end if;
    perform _qcm_quota('box', 1); perform _qcm_room(v_size);
    insert into qcm_sync (box, auth_hash, rev, blob, updated_ms, size) values (p_box, sha256(convert_to(p_auth, 'UTF8')), 1, p_blob, now_ms, v_size) on conflict (box) do nothing;
    if not found then return jsonb_build_object('ok', false, 'rev', 1); end if;
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;
  if r.auth_hash <> sha256(convert_to(p_auth, 'UTF8')) then raise exception 'auth'; end if;
  if r.rev <> p_rev then return jsonb_build_object('ok', false, 'rev', r.rev); end if;
  if v_size > r.size then perform _qcm_room(v_size - r.size); end if;
  update qcm_sync set rev = rev + 1, blob = p_blob, updated_ms = now_ms, size = v_size where box = p_box;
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

-- =====================================================================================================================
-- API v7 : administration du groupe + marché de thèmes
-- Les thèmes sont des DONNÉES (jamais du code) : le serveur les revalide intégralement, calcule lui-même le prix (imposé) et la part
-- du vendeur, et vérifie le budget de l'acheteur d'après les réponses connues du serveur. Aucun accès direct aux tables (RLS sans politique).
-- =====================================================================================================================

-- ---------- administration ----------
create table if not exists qcm_admins (
  group_id uuid not null references qcm_groups(id) on delete cascade,
  member_id uuid not null references qcm_members(id) on delete cascade,
  role text not null check (role in ('owner', 'admin')),
  since timestamptz not null default now(),
  primary key (group_id, member_id)
);
create unique index if not exists qcm_admins_one_owner on qcm_admins (group_id) where role = 'owner';

create table if not exists qcm_bans (
  id bigserial primary key,
  group_id uuid not null references qcm_groups(id) on delete cascade,
  token_hash bytea not null,
  pseudo text not null,
  reason text,
  at timestamptz not null default now(),
  unique (group_id, token_hash)
);

-- Journal : lisible par l'administrateur, et par la personne concernée (sa propre ligne). Il survit à l'exclusion (pseudo gardé en clair).
create table if not exists qcm_admin_log (
  id bigserial primary key,
  group_id uuid not null references qcm_groups(id) on delete cascade,
  at timestamptz not null default now(),
  actor_pseudo text not null,
  target_id uuid,
  target_pseudo text,
  action text not null,
  detail text
);
create index if not exists qcm_admin_log_group on qcm_admin_log (group_id, id desc);

-- Codes à usage unique : 'admin' (devenir administrateur) ou 'rescue' (retrouver sa place sur un nouvel appareil, effectif après 24 h).
create table if not exists qcm_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references qcm_groups(id) on delete cascade,
  kind text not null check (kind in ('admin', 'rescue')),
  code_hash bytea not null unique,
  member_id uuid references qcm_members(id) on delete cascade,
  created_by text not null,
  created_at timestamptz not null default now(),
  ready_at timestamptz not null,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table if not exists qcm_help (
  id bigserial primary key,
  group_id uuid not null references qcm_groups(id) on delete cascade,
  member_id uuid not null references qcm_members(id) on delete cascade,
  kind text not null check (kind in ('rename', 'remove_item', 'refund', 'unban', 'other')),
  body text not null check (char_length(body) between 1 and 300),
  status text not null default 'open' check (status in ('open', 'done', 'declined')),
  note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---------- marché ----------
create table if not exists qcm_market_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references qcm_groups(id) on delete cascade,
  seller_id uuid references qcm_members(id) on delete set null,
  seller_pseudo text not null,
  name text not null check (char_length(name) between 1 and 40),
  data jsonb not null,
  thumb text check (thumb is null or char_length(thumb) <= 16000),
  price int not null check (price between 50 and 600),
  fp text not null,
  fp_media text,
  perf int not null default 0,
  size int not null,
  sales int not null default 0,
  status text not null default 'pending' check (status in ('pending', 'live', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  live_at timestamptz not null
);
create unique index if not exists qcm_market_items_fp on qcm_market_items (group_id, fp) where status <> 'removed';
create index if not exists qcm_market_items_group on qcm_market_items (group_id, status, created_at desc);

create table if not exists qcm_market_sales (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references qcm_groups(id) on delete cascade,
  item_id uuid references qcm_market_items(id) on delete set null,
  item_name text not null,
  buyer_id uuid references qcm_members(id) on delete set null,
  buyer_pseudo text not null,
  seller_id uuid references qcm_members(id) on delete set null,
  seller_pseudo text not null,
  price int not null,
  seller_gain int not null,
  at_ms bigint not null,
  refund_until_ms bigint not null,
  refunded boolean not null default false
);
create unique index if not exists qcm_market_sales_once on qcm_market_sales (item_id, buyer_id) where not refunded;
create index if not exists qcm_market_sales_buyer on qcm_market_sales (buyer_id, at_ms desc);
create index if not exists qcm_market_sales_seller on qcm_market_sales (seller_id, at_ms desc);

create table if not exists qcm_market_reports (
  item_id uuid not null references qcm_market_items(id) on delete cascade,
  member_id uuid not null references qcm_members(id) on delete cascade,
  reason text not null check (char_length(reason) <= 200),
  at timestamptz not null default now(),
  primary key (item_id, member_id)
);

alter table qcm_admins enable row level security; alter table qcm_bans enable row level security; alter table qcm_admin_log enable row level security;
alter table qcm_invites enable row level security; alter table qcm_help enable row level security; alter table qcm_market_items enable row level security;
alter table qcm_market_sales enable row level security; alter table qcm_market_reports enable row level security;
revoke all on qcm_admins, qcm_bans, qcm_admin_log, qcm_invites, qcm_help, qcm_market_items, qcm_market_sales, qcm_market_reports from anon, authenticated;

-- ---------- validation stricte d'un thème (les données reçues ne sont jamais crues) ----------
create or replace function _qcm_th_hex(x jsonb) returns boolean language sql immutable as
$$ select x is not null and jsonb_typeof(x) = 'string' and (x #>> '{}') ~ '^#[0-9a-fA-F]{6}$' $$;

create or replace function _qcm_th_int(x jsonb, lo int, hi int) returns boolean language sql immutable as
$$ select x is not null and jsonb_typeof(x) = 'number' and (x #>> '{}') ~ '^-?[0-9]+(\.0+)?$' and (x #>> '{}')::numeric between lo and hi $$;

-- Administrateurs : la taille des images, des GIF et du pixel art n'est pas limitée (qcm.lift = 1, posé par la publication). Le format reste contrôlé.
create or replace function _qcm_lift() returns boolean language sql stable as $$ select coalesce(current_setting('qcm.lift', true), '') = '1' $$;
create or replace function _qcm_th_img(x jsonb, maxlen int) returns boolean language sql stable as
$$ select x is not null and jsonb_typeof(x) = 'string' and (_qcm_lift() or char_length(x #>> '{}') <= maxlen) and (x #>> '{}') ~ '^data:image/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$' $$;

-- Nombre de pixels décrits par un texte de suites (g12h3…), ou -1 s'il est invalide ; max_ix = plus grand indice de palette utilisé.
create or replace function _qcm_th_rle(s text, out total int, out max_ix int) language plpgsql stable as $$
declare m text[];
begin
  total := -1; max_ix := -1;
  if s is null or s !~ '^([g-v][0-9]+)+$' or (char_length(s) > 120000 and not _qcm_lift()) then return; end if;
  total := 0; max_ix := 0;
  for m in select regexp_matches(s, '([g-v])([0-9]+)', 'g') loop
    if m[2]::bigint < 1 or m[2]::bigint > 30000 then total := -1; return; end if;
    total := total + m[2]::int; max_ix := greatest(max_ix, ascii(m[1]) - 103);
  end loop;
end $$;

create or replace function _qcm_layer_ok(l jsonb) returns boolean language plpgsql stable as $$
declare t text := l ->> 't'; c jsonb; w int; h int; f jsonb; r record; n int;
begin
  if jsonb_typeof(l) <> 'object' or t is null or t not in ('grad', 'solid', 'img', 'pix', 'part', 'fx') then return false; end if;
  if not (_qcm_th_int(l -> 'op', 0, 100) and _qcm_th_int(l -> 'spd', 0, 300) and _qcm_th_int(l -> 'blur', 0, 20) and _qcm_th_int(l -> 'dx', -50, 50) and _qcm_th_int(l -> 'dy', -50, 50)) then return false; end if;
  if (l ->> 'blend') not in ('normal', 'screen', 'multiply', 'overlay', 'lighten', 'soft-light') or (l ->> 'zone') not in ('all', 'top', 'bottom')
     or (l ->> 'react') not in ('none', 'answer', 'streak', 'pointer', 'mood') then return false; end if;
  if t = 'solid' then return _qcm_th_hex(l -> 'c'); end if;
  if t = 'grad' then
    if jsonb_typeof(l -> 'c') <> 'array' or jsonb_array_length(l -> 'c') not between 2 and 4 or not _qcm_th_int(l -> 'ang', 0, 359) then return false; end if;
    for c in select * from jsonb_array_elements(l -> 'c') loop if not _qcm_th_hex(c) then return false; end if; end loop; return true;
  end if;
  if t = 'img' then return _qcm_th_img(l -> 'src', 1100000) and (l ->> 'fit') in ('cover', 'contain', 'tile'); end if;
  if t = 'part' then
    if (l ->> 'k') not in ('stars', 'rain', 'snow', 'petals', 'fireflies', 'bubbles', 'sparks', 'embers') or not (_qcm_th_int(l -> 'n', 1, 150) and _qcm_th_int(l -> 'sz', 1, 8) and _qcm_th_int(l -> 'wind', -100, 100)) then return false; end if;
    if jsonb_typeof(l -> 'c') <> 'array' or jsonb_array_length(l -> 'c') not between 1 and 3 then return false; end if;
    for c in select * from jsonb_array_elements(l -> 'c') loop if not _qcm_th_hex(c) then return false; end if; end loop; return true;
  end if;
  if t = 'fx' then return (l ->> 'k') in ('waves', 'noise', 'scan', 'vignette', 'aurora') and _qcm_th_hex(l -> 'c') and _qcm_th_int(l -> 'p', 0, 100); end if;
  -- pixel art
  if not (_qcm_th_int(l -> 'w', 16, 192) and _qcm_th_int(l -> 'h', 9, 108) and _qcm_th_int(l -> 'fps', 1, 12)) or (l ->> 'scale') not in ('cover', 'contain') then return false; end if;
  w := (l ->> 'w')::int; h := (l ->> 'h')::int;
  if jsonb_typeof(l -> 'pal') <> 'array' or jsonb_array_length(l -> 'pal') not between 1 and 16 then return false; end if;
  for c in select * from jsonb_array_elements(l -> 'pal') loop if jsonb_typeof(c) <> 'null' and not _qcm_th_hex(c) then return false; end if; end loop;
  if jsonb_typeof(l -> 'fr') <> 'array' or jsonb_array_length(l -> 'fr') not between 1 and 24 then return false; end if;
  n := jsonb_array_length(l -> 'pal');
  for f in select * from jsonb_array_elements(l -> 'fr') loop
    if jsonb_typeof(f) <> 'string' then return false; end if;
    select * into r from _qcm_th_rle(f #>> '{}');
    if r.total <> w * h or r.max_ix >= n then return false; end if;
  end loop;
  return true;
end $$;

-- Un thème (objet jsonb) est-il acceptable ? Renvoie null s'il l'est, sinon la raison.
drop function if exists _qcm_theme_problem(jsonb);
create or replace function _qcm_theme_problem(d jsonb, p_market boolean default false) returns text language plpgsql stable as $$
declare k text; m text; l jsonb; kk text;
begin
  if d is null or jsonb_typeof(d) <> 'object' then return 'format'; end if;
  if p_market and coalesce(d ->> 'scene', '') <> '' then return 'scene'; end if; -- les scènes intégrées viennent de thèmes payants : non vendables
  for k in select jsonb_object_keys(d) loop
    if k not in ('id', 'name', 'bg', 'acc', 'scene', 'intensity', 'image', 'poster', 'blur', 'updatedTs', 'ov', 'type', 'shape', 'layers', 'ty', 'lt') then return 'key:' || k; end if;
  end loop;
  if not (_qcm_th_hex(d -> 'bg') and _qcm_th_hex(d -> 'acc') and _qcm_th_int(d -> 'intensity', 10, 100) and _qcm_th_int(d -> 'blur', 0, 20)) then return 'colors'; end if;
  if d ? 'scene' and jsonb_typeof(d -> 'scene') <> 'null' and ((d ->> 'scene') !~ '^[a-z]{2,20}$') then return 'scene'; end if;
  if d ? 'image' and jsonb_typeof(d -> 'image') <> 'null' and not _qcm_th_img(d -> 'image', 1100000) then return 'image'; end if;
  if d ? 'poster' and jsonb_typeof(d -> 'poster') <> 'null' and not (_qcm_th_img(d -> 'poster', 700000) and (d ->> 'poster') like 'data:image/jpeg%') then return 'poster'; end if;
  if d ? 'ov' then
    if jsonb_typeof(d -> 'ov') <> 'object' then return 'ov'; end if;
    for m in select jsonb_object_keys(d -> 'ov') loop
      if m not in ('dark', 'light') or jsonb_typeof(d -> 'ov' -> m) <> 'object' then return 'ov'; end if;
      for kk in select jsonb_object_keys(d -> 'ov' -> m) loop
        if kk not in ('bg', 's1', 's2', 'line', 'line2', 'tx', 'mut', 'dim', 'acc', 'on', 'ok', 'wa', 'ko', 'bar', 'bt', 'cb') or not _qcm_th_hex(d -> 'ov' -> m -> kk) then return 'ov'; end if;
      end loop;
    end loop;
  end if;
  if d ? 'lt' then -- graine du mode clair (fond et accent) : rien d'autre
    if jsonb_typeof(d -> 'lt') <> 'object' or not (_qcm_th_hex(d -> 'lt' -> 'bg') and _qcm_th_hex(d -> 'lt' -> 'acc')) then return 'lt'; end if;
    for kk in select jsonb_object_keys(d -> 'lt') loop if kk not in ('bg', 'acc') then return 'lt'; end if; end loop;
  end if;
  if d ? 'type' then
    if jsonb_typeof(d -> 'type') <> 'object' or ((d -> 'type' ->> 'h') is not null and (d -> 'type' ->> 'h') not in ('inter', 'atkinson', 'dyslexic', 'lexend', 'serif', 'system'))
       or ((d -> 'type' ->> 'b') is not null and (d -> 'type' ->> 'b') not in ('inter', 'atkinson', 'dyslexic', 'lexend', 'serif', 'system'))
       or ((d -> 'type' ->> 'w') is not null and (d -> 'type' ->> 'w') not in ('0', '400', '500', '600', '700', '800')) then return 'type'; end if;
  end if;
  if d ? 'shape' then
    if jsonb_typeof(d -> 'shape') <> 'object' or not (_qcm_th_int(d -> 'shape' -> 'r', 0, 3) and _qcm_th_int(d -> 'shape' -> 'bw', 1, 3) and _qcm_th_int(d -> 'shape' -> 'sh', 0, 3) and _qcm_th_int(d -> 'shape' -> 'gl', 0, 3)) then return 'shape'; end if;
  end if;
  if d ? 'layers' then
    if jsonb_typeof(d -> 'layers') <> 'array' or jsonb_array_length(d -> 'layers') > 6 then return 'layers'; end if;
    for l in select * from jsonb_array_elements(d -> 'layers') loop if not _qcm_layer_ok(l) then return 'layer'; end if; end loop;
  end if;
  return null;
end $$;

-- Profil d'un thème (comptes entiers) : MÊME calcul que profile() de themev2.js. Les deux sont comparés dans tests/market-sql.test.js.
create or replace function _qcm_theme_profile(d jsonb) returns jsonb language plpgsql immutable as $$
declare lays jsonb := coalesce(d -> 'layers', '[]'::jsonb); l jsonb; img text := coalesce(d ->> 'image', '');
  n int := 0; scene int := case when coalesce(d ->> 'scene', '') <> '' then 1 else 0 end; gif int := 0; kb int := 0; cells bigint := 0; anim int := 0; perfpix bigint := 0;
  partn int := 0; fx int := 0; react int := 0; w int; h int; f int; fps int; src text; ovn int := 0; m text; shape int := 0; ty int := 0;
begin
  if img like 'data:image/gif%' then gif := gif + 1; end if;
  kb := floor((char_length(img) * 3 / 4.0) / 1024)::int;
  for l in select * from jsonb_array_elements(lays) loop
    n := n + 1;
    if (l ->> 'react') <> 'none' then react := react + 1; end if;
    if l ->> 't' = 'img' then src := l ->> 'src'; if src like 'data:image/gif%' then gif := gif + 1; end if; kb := kb + floor((char_length(src) * 3 / 4.0) / 1024)::int;
    elsif l ->> 't' = 'part' then partn := partn + (l ->> 'n')::int;
    elsif l ->> 't' = 'fx' then fx := fx + 1;
    elsif l ->> 't' = 'pix' then
      w := (l ->> 'w')::int; h := (l ->> 'h')::int; f := jsonb_array_length(l -> 'fr'); fps := (l ->> 'fps')::int; cells := cells + w::bigint * h * f;
      if f > 1 then anim := anim + 1; perfpix := perfpix + floor(w::numeric * h * fps / 2000); else perfpix := perfpix + floor(w::numeric * h / 8000); end if;
    end if;
  end loop;
  if d ? 'ov' then for m in select jsonb_object_keys(d -> 'ov') loop ovn := ovn + (select count(*) from jsonb_object_keys(d -> 'ov' -> m)); end loop; end if;
  if d ? 'shape' and (d -> 'shape') is distinct from '{"r":2,"bw":1,"sh":1,"gl":0}'::jsonb then shape := 1; end if;
  if d ? 'type' and (coalesce(d -> 'type' ->> 'h', d -> 'type' ->> 'b') is not null or coalesce((d -> 'type' ->> 'w')::int, 0) <> 0) then ty := 1; end if;
  return jsonb_build_object('L', n, 'scene', scene, 'img', case when img <> '' then 1 else 0 end, 'gif', gif, 'imgKb', kb, 'pixCells', cells, 'pixAnim', anim, 'pixPerf', perfpix,
    'partN', partn, 'fx', fx, 'react', react, 'shape', shape, 'type', ty, 'ov', ovn,
    'perf', 2 * n + 8 * scene + 4 * (case when img <> '' then 1 else 0 end) + 8 * gif + perfpix + floor(partn / 3.0)::int + 6 * fx);
end $$;

-- Prix imposé : MÊME formule que priceBreakdown() de themev2.js.
create or replace function _qcm_theme_price(p jsonb) returns int language plpgsql immutable as $$
declare s int := 40;
begin
  s := s + 14 * (p ->> 'L')::int + 18 * (p ->> 'scene')::int + 14 * (p ->> 'img')::int + 16 * (p ->> 'gif')::int + least(50, floor((p ->> 'imgKb')::numeric / 16)::int);
  s := s + least(90, floor((p ->> 'pixCells')::numeric / 1500)::int) + 10 * (p ->> 'pixAnim')::int + least(40, floor((p ->> 'partN')::numeric / 5)::int) + 8 * (p ->> 'fx')::int;
  s := s + least(24, 8 * (p ->> 'react')::int) + 10 * (p ->> 'shape')::int + 6 * (p ->> 'type')::int + least(20, 2 * (p ->> 'ov')::int);
  if (p ->> 'perf')::int >= 60 then s := s - (s - floor(s * 85 / 100.0)::int); end if;
  return least(600, greatest(50, floor((s + 5) / 10.0)::int * 10));
end $$;

-- ---------- administration : fonctions ----------
create or replace function _qcm_token_hash(p_token text) returns bytea language sql immutable as
$$ select sha256(convert_to(p_token, 'UTF8')) $$;

create or replace function _qcm_log(p_group uuid, p_actor text, p_target uuid, p_target_pseudo text, p_action text, p_detail text) returns void
language sql as $$ insert into qcm_admin_log (group_id, actor_pseudo, target_id, target_pseudo, action, detail) values (p_group, p_actor, p_target, p_target_pseudo, p_action, left(p_detail, 300)) $$;

-- Membre administrateur (propriétaire ou co-administrateur) ; sinon 'forbidden'.
create or replace function _qcm_admin(p_token text) returns qcm_members
language plpgsql security definer set search_path = public, pg_temp as $$
declare m qcm_members;
begin
  m := _qcm_me(p_token);
  if not exists (select 1 from qcm_admins where group_id = m.group_id and member_id = m.id) then raise exception 'forbidden'; end if;
  return m;
end $$;

create or replace function _qcm_is_owner(p_member uuid) returns boolean language sql stable as
$$ select exists (select 1 from qcm_admins where member_id = p_member and role = 'owner') $$;

create or replace function qcm_server_v7() returns jsonb language sql stable as $$ select jsonb_build_object('v', 7) $$;

create or replace function qcm_admin_state(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; a qcm_admins; first_id uuid; resc qcm_invites;
begin
  me := _qcm_me(p_token);
  select * into a from qcm_admins where group_id = me.group_id and member_id = me.id;
  select id into first_id from qcm_members where group_id = me.group_id order by joined_at, id limit 1;
  select * into resc from qcm_invites where kind = 'rescue' and member_id = me.id and used_at is null and expires_at > now() order by created_at desc limit 1;
  return jsonb_build_object('admin', a.member_id is not null, 'role', a.role,
    'owner_exists', exists (select 1 from qcm_admins where group_id = me.group_id and role = 'owner'),
    'can_claim', not exists (select 1 from qcm_admins where group_id = me.group_id and role = 'owner') and first_id = me.id,
    'rescue', case when resc.id is not null then jsonb_build_object('ready_ms', (extract(epoch from resc.ready_at) * 1000)::bigint, 'by', resc.created_by) end,
    'open_help', case when a.member_id is not null then (select count(*) from qcm_help where group_id = me.group_id and status = 'open') end,
    'to_review', case when a.member_id is not null then (select count(*) from qcm_market_items where group_id = me.group_id and status in ('pending', 'hidden')) end);
end $$;

-- Réclamer l'administration : seul le premier membre du groupe (le créateur), tant que le groupe n'a pas de propriétaire.
create or replace function qcm_admin_claim(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; first_id uuid;
begin
  me := _qcm_me(p_token);
  select id into first_id from qcm_members where group_id = me.group_id order by joined_at, id limit 1;
  if exists (select 1 from qcm_admins where group_id = me.group_id and role = 'owner') or first_id <> me.id then raise exception 'cannot_claim'; end if;
  insert into qcm_admins (group_id, member_id, role) values (me.group_id, me.id, 'owner');
  perform _qcm_log(me.group_id, me.pseudo, me.id, me.pseudo, 'claim', 'Administration réclamée par le créateur du groupe');
  return jsonb_build_object('ok', true, 'role', 'owner');
end $$;

create or replace function _qcm_newsecret() returns text language plpgsql volatile as $$
declare alpha text := 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; s text := ''; i int;
begin for i in 1..12 loop s := s || substr(alpha, 1 + floor(random() * 30)::int, 1); end loop; return s; end $$;

-- Code à usage unique pour nommer un co-administrateur (propriétaire seulement). Valable 7 jours ; remplace le code précédent.
create or replace function qcm_admin_invite_create(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; code text := _qcm_newsecret();
begin
  me := _qcm_admin(p_token);
  if not _qcm_is_owner(me.id) then raise exception 'forbidden'; end if;
  delete from qcm_invites where group_id = me.group_id and kind = 'admin' and used_at is null;
  insert into qcm_invites (group_id, kind, code_hash, created_by, ready_at, expires_at) values (me.group_id, 'admin', _qcm_token_hash(code), me.pseudo, now(), now() + interval '7 days');
  perform _qcm_log(me.group_id, me.pseudo, null, null, 'invite', 'Code de co-administrateur créé');
  return jsonb_build_object('code', code, 'expires_ms', (extract(epoch from now() + interval '7 days') * 1000)::bigint);
end $$;

create or replace function qcm_admin_invite_use(p_token text, p_code text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; inv qcm_invites;
begin
  me := _qcm_me(p_token);
  select * into inv from qcm_invites where kind = 'admin' and code_hash = _qcm_token_hash(upper(btrim(coalesce(p_code, '')))) and group_id = me.group_id for update;
  if not found or inv.used_at is not null or inv.expires_at < now() then raise exception 'bad_code'; end if;
  insert into qcm_admins (group_id, member_id, role) values (me.group_id, me.id, 'admin') on conflict do nothing;
  update qcm_invites set used_at = now() where id = inv.id;
  perform _qcm_log(me.group_id, me.pseudo, me.id, me.pseudo, 'admin_added', 'Devient co-administrateur');
  return jsonb_build_object('ok', true, 'role', 'admin');
end $$;

create or replace function qcm_admin_revoke(p_token text, p_member uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; t qcm_members;
begin
  me := _qcm_admin(p_token);
  if not _qcm_is_owner(me.id) then raise exception 'forbidden'; end if;
  select * into t from qcm_members where id = p_member and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  delete from qcm_admins where group_id = me.group_id and member_id = p_member and role = 'admin';
  perform _qcm_log(me.group_id, me.pseudo, t.id, t.pseudo, 'admin_removed', 'Retiré des administrateurs');
  return jsonb_build_object('ok', true);
end $$;

create or replace function qcm_admin_members(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_admin(p_token);
  return jsonb_build_object('members', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'pseudo', m.pseudo, 'joined_ms', (extract(epoch from m.joined_at) * 1000)::bigint,
      'last_seen_ms', (extract(epoch from m.last_seen) * 1000)::bigint, 'role', a.role, 'answers', (select count(*) from qcm_events e where e.member_id = m.id and e.mode <> 'tf'),
      'items', (select count(*) from qcm_market_items i where i.seller_id = m.id and i.status <> 'removed'),
      'rescue', exists (select 1 from qcm_invites r where r.member_id = m.id and r.kind = 'rescue' and r.used_at is null and r.expires_at > now())) order by m.joined_at)
    from qcm_members m left join qcm_admins a on a.member_id = m.id where m.group_id = me.group_id), '[]'::jsonb),
    'bans', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'pseudo', b.pseudo, 'reason', b.reason, 'at_ms', (extract(epoch from b.at) * 1000)::bigint) order by b.at desc) from qcm_bans b where b.group_id = me.group_id), '[]'::jsonb));
end $$;

-- Exclure : le membre est retiré, sa clé est bannie du groupe (il ne peut plus rejoindre), son pseudo est libéré, ses thèmes en vente sont retirés.
create or replace function qcm_admin_kick(p_token text, p_member uuid, p_reason text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; t qcm_members; tr text; v_code text := _qcm_newcode();
begin
  me := _qcm_admin(p_token);
  select * into t from qcm_members where id = p_member and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  if t.id = me.id then raise exception 'self'; end if;
  select role into tr from qcm_admins where member_id = t.id;
  if tr = 'owner' or (tr = 'admin' and not _qcm_is_owner(me.id)) then raise exception 'forbidden'; end if;
  insert into qcm_bans (group_id, token_hash, pseudo, reason) values (t.group_id, t.token_hash, t.pseudo, left(coalesce(p_reason, ''), 200)) on conflict do nothing;
  update qcm_market_items set status = 'removed' where seller_id = t.id and status <> 'removed';
  perform _qcm_log(me.group_id, me.pseudo, t.id, t.pseudo, 'kick', coalesce(nullif(btrim(p_reason), ''), 'Exclu du groupe'));
  delete from qcm_members where id = t.id;
  update qcm_groups set code = v_code where id = me.group_id; -- la personne exclue connaît l'ancien code : il ne doit plus ouvrir le groupe
  return jsonb_build_object('ok', true, 'code', v_code);
end $$;

create or replace function qcm_admin_unban(p_token text, p_ban bigint) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; b qcm_bans;
begin
  me := _qcm_admin(p_token);
  select * into b from qcm_bans where id = p_ban and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  delete from qcm_bans where id = b.id;
  perform _qcm_log(me.group_id, me.pseudo, null, b.pseudo, 'unban', 'Bannissement levé');
  return jsonb_build_object('ok', true);
end $$;

create or replace function qcm_admin_rename(p_token text, p_member uuid, p_pseudo text, p_reason text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; t qcm_members; ps text := btrim(coalesce(p_pseudo, ''));
begin
  me := _qcm_admin(p_token);
  select * into t from qcm_members where id = p_member and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  if char_length(ps) not between 1 and 24 then raise exception 'bad_pseudo'; end if;
  if exists (select 1 from qcm_members where group_id = me.group_id and lower(pseudo) = lower(ps) and id <> t.id) then raise exception 'pseudo_taken'; end if;
  update qcm_members set pseudo = ps where id = t.id;
  update qcm_market_items set seller_pseudo = ps where seller_id = t.id;
  perform _qcm_log(me.group_id, me.pseudo, t.id, ps, 'rename', 'Pseudo « ' || t.pseudo || ' » changé en « ' || ps || ' »' || coalesce(' : ' || nullif(btrim(p_reason), ''), ''));
  return jsonb_build_object('ok', true);
end $$;

-- Retrouver sa place sur un nouvel appareil : l'administrateur crée un code ; il ne devient utilisable qu'après 24 h, la personne concernée
-- en est prévenue (journal + bannière) et peut l'annuler depuis son ancien appareil (qcm_rescue_cancel).
create or replace function qcm_admin_rescue_create(p_token text, p_member uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; t qcm_members; code text := _qcm_newsecret();
begin
  me := _qcm_admin(p_token);
  select * into t from qcm_members where id = p_member and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  if exists (select 1 from qcm_admins where member_id = t.id and role = 'owner') and t.id <> me.id then raise exception 'forbidden'; end if;
  delete from qcm_invites where member_id = t.id and kind = 'rescue' and used_at is null;
  insert into qcm_invites (group_id, kind, code_hash, member_id, created_by, ready_at, expires_at) values (me.group_id, 'rescue', _qcm_token_hash(code), t.id, me.pseudo, now() + interval '24 hours', now() + interval '8 days');
  perform _qcm_log(me.group_id, me.pseudo, t.id, t.pseudo, 'rescue', 'Code de récupération créé : utilisable dans 24 h, annulable par la personne concernée');
  return jsonb_build_object('code', code, 'ready_ms', (extract(epoch from now() + interval '24 hours') * 1000)::bigint);
end $$;

create or replace function qcm_rescue_cancel(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; n int;
begin
  me := _qcm_me(p_token);
  delete from qcm_invites where member_id = me.id and kind = 'rescue' and used_at is null; get diagnostics n = row_count;
  if n > 0 then perform _qcm_log(me.group_id, me.pseudo, me.id, me.pseudo, 'rescue_cancel', 'Code de récupération annulé par la personne concernée'); end if;
  return jsonb_build_object('ok', true, 'cancelled', n);
end $$;

-- Utiliser le code de récupération sur le nouvel appareil (sans clé : c'est justement la clé qu'on a perdue).
create or replace function qcm_rescue_use(p_code text, p_new_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare inv qcm_invites; m qcm_members; g qcm_groups; h bytea;
begin
  if p_new_token is null or char_length(p_new_token) < 16 or char_length(p_new_token) > 128 then raise exception 'auth'; end if;
  h := _qcm_token_hash(p_new_token);
  select * into inv from qcm_invites where kind = 'rescue' and code_hash = _qcm_token_hash(upper(btrim(coalesce(p_code, '')))) for update;
  if not found or inv.used_at is not null or inv.expires_at < now() then raise exception 'bad_code'; end if;
  if inv.ready_at > now() then raise exception 'not_ready'; end if;
  if exists (select 1 from qcm_members where token_hash = h) then raise exception 'token_in_use'; end if;
  update qcm_members set token_hash = h where id = inv.member_id returning * into m;
  update qcm_invites set used_at = now() where id = inv.id;
  select * into g from qcm_groups where id = m.group_id;
  perform _qcm_log(m.group_id, inv.created_by, m.id, m.pseudo, 'rescue_used', 'Nouvel appareil rattaché');
  return jsonb_build_object('code', g.code, 'name', g.name, 'member', m.id, 'pseudo', m.pseudo, 'share', m.share);
end $$;

-- Changer sa propre clé (par exemple si elle a été divulguée) : l'ancienne cesse de fonctionner tout de suite.
create or replace function qcm_rotate_token(p_old text, p_new text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; h bytea;
begin
  me := _qcm_me(p_old);
  if p_new is null or char_length(p_new) < 16 or char_length(p_new) > 128 then raise exception 'auth'; end if;
  h := _qcm_token_hash(p_new);
  if exists (select 1 from qcm_members where token_hash = h) then raise exception 'token_in_use'; end if;
  update qcm_members set token_hash = h where id = me.id;
  delete from qcm_invites where member_id = me.id and kind = 'rescue' and used_at is null;
  perform _qcm_log(me.group_id, me.pseudo, me.id, me.pseudo, 'rotate', 'Clé personnelle changée');
  return jsonb_build_object('ok', true);
end $$;

create or replace function qcm_admin_log(p_token text, p_limit int default 100) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_admin(p_token);
  return jsonb_build_object('log', coalesce((select jsonb_agg(x) from (select jsonb_build_object('id', id, 'at_ms', (extract(epoch from at) * 1000)::bigint, 'actor', actor_pseudo, 'target', target_pseudo, 'action', action, 'detail', detail) as x
    from qcm_admin_log where group_id = me.group_id order by id desc limit greatest(1, least(500, coalesce(p_limit, 100)))) q), '[]'::jsonb));
end $$;

-- Ce que le groupe a fait me concernant : transparence totale pour la personne concernée.
create or replace function qcm_my_admin_log(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  return jsonb_build_object('log', coalesce((select jsonb_agg(x) from (select jsonb_build_object('id', id, 'at_ms', (extract(epoch from at) * 1000)::bigint, 'actor', actor_pseudo, 'action', action, 'detail', detail) as x
    from qcm_admin_log where group_id = me.group_id and target_id = me.id order by id desc limit 50) q), '[]'::jsonb));
end $$;

create or replace function qcm_help_create(p_token text, p_kind text, p_body text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; new_id bigint;
begin
  me := _qcm_me(p_token);
  if p_kind not in ('rename', 'remove_item', 'refund', 'unban', 'other') then raise exception 'bad_kind'; end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 1 and 300 then raise exception 'bad_text'; end if;
  if (select count(*) from qcm_help where member_id = me.id and status = 'open') >= 3 then raise exception 'too_many'; end if;
  insert into qcm_help (group_id, member_id, kind, body) values (me.group_id, me.id, p_kind, btrim(p_body)) returning qcm_help.id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;

create or replace function qcm_help_mine(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  return jsonb_build_object('help', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'body', body, 'status', status, 'note', note, 'at_ms', (extract(epoch from created_at) * 1000)::bigint) order by id desc)
    from (select * from qcm_help where member_id = me.id order by id desc limit 20) h), '[]'::jsonb));
end $$;

create or replace function qcm_admin_help(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_admin(p_token);
  return jsonb_build_object('help', coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'member', h.member_id, 'pseudo', m.pseudo, 'kind', h.kind, 'body', h.body, 'status', h.status, 'note', h.note,
      'at_ms', (extract(epoch from h.created_at) * 1000)::bigint) order by (h.status = 'open') desc, h.id desc)
    from (select * from qcm_help where group_id = me.group_id order by id desc limit 60) h join qcm_members m on m.id = h.member_id), '[]'::jsonb));
end $$;

create or replace function qcm_admin_help_resolve(p_token text, p_id bigint, p_status text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; h qcm_help; t qcm_members;
begin
  me := _qcm_admin(p_token);
  if p_status not in ('done', 'declined') then raise exception 'bad_status'; end if;
  select * into h from qcm_help where id = p_id and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  update qcm_help set status = p_status, note = left(nullif(btrim(coalesce(p_note, '')), ''), 200), resolved_at = now() where id = h.id;
  select * into t from qcm_members where id = h.member_id;
  perform _qcm_log(me.group_id, me.pseudo, h.member_id, t.pseudo, 'help_' || p_status, 'Demande « ' || h.kind || ' » ' || case when p_status = 'done' then 'traitée' else 'refusée' end || coalesce(' : ' || nullif(btrim(p_note), ''), ''));
  return jsonb_build_object('ok', true);
end $$;

-- Le bannissement s'applique aussi à l'entrée : on redéfinit qcm_join_group avec la vérification.
create or replace function qcm_join_group(p_code text, p_pseudo text, p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g qcm_groups; m qcm_members; ps text := btrim(coalesce(p_pseudo, '')); h bytea;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then raise exception 'auth'; end if;
  h := sha256(convert_to(p_token, 'UTF8'));
  select * into g from qcm_groups where code = upper(btrim(coalesce(p_code, '')));
  if not found then raise exception 'group_not_found'; end if;
  if exists (select 1 from qcm_bans where group_id = g.id and token_hash = h) then raise exception 'banned'; end if;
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
    perform _qcm_quota('join', 1);
    insert into qcm_members (group_id, token_hash, pseudo) values (g.id, h, ps) returning * into m;
  end if;
  return jsonb_build_object('code', g.code, 'name', g.name, 'member', m.id, 'pseudo', m.pseudo, 'share', m.share);
end $$;

-- ---------- marché : fonctions ----------
-- Règles (mêmes constantes que market.js) : part du vendeur 50 % du prix, dégressive par semaine glissante (50 % jusqu'à 150 pièces gagnées, 25 % jusqu'à 300,
-- puis 0), 2 achats par couple acheteur-vendeur en 30 jours, acheteur « réel » (72 h dans le groupe, 150 réponses, 3 jours actifs sur 14), 5 thèmes au plus
-- par vendeur, 1 publication par jour, remboursement dans les 10 minutes. La moitié du prix, au moins, est détruite : le marché ne crée jamais de pièces.
create or replace function _qcm_market_gain(p_price int, p_week_gain int, p_pair_sales int) returns int language plpgsql immutable as $$
declare half int := p_price / 2; full_part int; rest int; g int;
begin
  if p_pair_sales >= 2 or p_week_gain >= 300 then return 0; end if;
  full_part := least(half, greatest(0, 150 - p_week_gain));
  rest := half - full_part;
  g := full_part + rest / 2;
  return least(g, 300 - p_week_gain);
end $$;

-- Budget de marché d'un membre : pièces gagnées en répondant (XP connue du serveur ÷ 10) + gains de ventes − achats. Estimation volontairement basse.
create or replace function _qcm_market_budget(p_member uuid) returns jsonb language plpgsql stable as $$
declare xp bigint; gains bigint; spent bigint; wk bigint; now_ms bigint := _qcm_now();
begin
  select coalesce(sum(case when mode = 'tf' then (case when score >= 1 then 2 else 0 end) else round((score * 10)::numeric) + case when score >= 1 then 5 else 0 end end), 0) into xp from qcm_events where member_id = p_member;
  select coalesce(sum(seller_gain), 0) into gains from qcm_market_sales where seller_id = p_member and not refunded;
  select coalesce(sum(price), 0) into spent from qcm_market_sales where buyer_id = p_member and not refunded;
  select coalesce(sum(seller_gain), 0) into wk from qcm_market_sales where seller_id = p_member and not refunded and at_ms >= now_ms - 7 * 86400000::bigint;
  return jsonb_build_object('xp', xp, 'earned', xp / 10, 'gains', gains, 'spent', spent, 'budget', greatest(0, xp / 10 + gains - spent), 'week_gain', wk, 'week_cap', 300);
end $$;

-- Acheteur « réel » : 72 h dans le groupe, 150 réponses, 3 jours actifs sur les 14 derniers.
create or replace function _qcm_market_ready(p_member uuid) returns boolean language sql stable as $$
  select (select joined_at <= now() - interval '72 hours' from qcm_members where id = p_member)
     and (select count(*) from qcm_events where member_id = p_member and mode <> 'tf') >= 150
     and (select count(distinct _qcm_daykey(ts, 0)) from qcm_events where member_id = p_member and mode <> 'tf' and ts >= _qcm_now() - 14 * 86400000::bigint) >= 3 $$;

create or replace function _qcm_media_fp(d jsonb) returns text language plpgsql immutable as $$
declare s text := coalesce(d ->> 'image', '') || coalesce(d ->> 'poster', ''); l jsonb;
begin
  for l in select * from jsonb_array_elements(coalesce(d -> 'layers', '[]'::jsonb)) loop
    if l ->> 't' = 'img' then s := s || (l ->> 'src'); elsif l ->> 't' = 'pix' then s := s || (l -> 'fr')::text; end if;
  end loop;
  return case when s = '' then null else md5(s) end;
end $$;

create or replace function qcm_market_publish(p_token text, p_name text, p_data jsonb, p_thumb text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; nm text := btrim(coalesce(p_name, '')); prob text; prof jsonb; pr int; fp text; fpm text; it qcm_market_items; clean jsonb; adm boolean;
begin
  me := _qcm_me(p_token);
  adm := exists (select 1 from qcm_admins where group_id = me.group_id and member_id = me.id);
  if adm then perform set_config('qcm.lift', '1', true); end if; -- seulement dans cette transaction -- les administrateurs du groupe créent du contenu pour le groupe : pas de limite de quantité (le format, lui, reste contrôlé)
  if char_length(nm) not between 1 and 40 then raise exception 'bad_name'; end if;
  if p_thumb is not null and (char_length(p_thumb) > 16000 or p_thumb !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$') then raise exception 'bad_thumb'; end if;
  prob := _qcm_theme_problem(p_data, true); if prob is not null then raise exception 'bad_theme'; end if;
  if not adm and char_length(p_data::text) > 1500000 then raise exception 'too_big'; end if;
  clean := p_data - 'id' - 'name' - 'updatedTs' - 'ty';
  prof := _qcm_theme_profile(clean);
  if not adm and (prof ->> 'perf')::int >= 110 then raise exception 'too_heavy'; end if;
  if not adm and (prof ->> 'imgKb')::int > 800 then raise exception 'too_big'; end if;
  if not adm and (select count(*) from qcm_events where member_id = me.id and mode <> 'tf') < 100 then raise exception 'not_eligible'; end if;
  if not adm and (select count(*) from qcm_market_items where seller_id = me.id and status in ('pending', 'live', 'hidden')) >= 5 then raise exception 'too_many'; end if;
  if not adm and exists (select 1 from qcm_market_items where seller_id = me.id and created_at > now() - interval '24 hours') then raise exception 'rate_limited'; end if;
  pr := _qcm_theme_price(prof); fp := md5(clean::text); fpm := _qcm_media_fp(clean);
  if fpm is not null and exists (select 1 from qcm_market_items where group_id = me.group_id and fp_media = fpm and status <> 'removed') then raise exception 'duplicate'; end if;
  begin
    insert into qcm_market_items (group_id, seller_id, seller_pseudo, name, data, thumb, price, fp, fp_media, perf, size, status, live_at)
    values (me.group_id, me.id, me.pseudo, nm, clean, p_thumb, pr, fp, fpm, (prof ->> 'perf')::int, char_length(clean::text), 'pending', now() + interval '24 hours') returning * into it;
  exception when unique_violation then raise exception 'duplicate'; end;
  return jsonb_build_object('id', it.id, 'price', it.price, 'live_ms', (extract(epoch from it.live_at) * 1000)::bigint);
end $$;

create or replace function qcm_market_unpublish(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  update qcm_market_items set status = 'removed' where id = p_id and seller_id = me.id and status <> 'removed';
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('ok', true);
end $$;

-- Liste du marché : thèmes visibles (en vente depuis 24 h ou validés), mes thèmes (tous statuts), avec miniatures légères seulement.
create or replace function qcm_market_list(p_token text, p_sort text default 'new', p_offset int default 0) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; items jsonb; adm boolean;
begin
  me := _qcm_me(p_token);
  select jsonb_agg(x.j) into items from (
    select jsonb_build_object('id', i.id, 'name', i.name, 'seller', i.seller_pseudo, 'mine', i.seller_id = me.id, 'price', i.price, 'sales', i.sales, 'thumb', i.thumb, 'perf', i.perf, 'status',
      case when i.status = 'pending' and i.live_at <= now() then 'live' else i.status end, 'live_ms', (extract(epoch from i.live_at) * 1000)::bigint,
      'created_ms', (extract(epoch from i.created_at) * 1000)::bigint, 'bought', exists (select 1 from qcm_market_sales s where s.item_id = i.id and s.buyer_id = me.id and not s.refunded)) as j,
      i.created_at, i.sales, i.price
    from qcm_market_items i
    where i.group_id = me.group_id and ((i.status in ('pending', 'live') and i.live_at <= now()) or (i.seller_id = me.id and i.status <> 'removed'))
    order by case when p_sort = 'popular' then i.sales end desc nulls last, case when p_sort = 'cheap' then i.price end asc nulls last, case when p_sort = 'dear' then i.price end desc nulls last, i.created_at desc
    limit 24 offset greatest(0, coalesce(p_offset, 0))) x;
  return jsonb_build_object('items', coalesce(items, '[]'::jsonb), 'budget', _qcm_market_budget(me.id), 'ready', _qcm_market_ready(me.id), 'now', _qcm_now());
end $$;

-- Un thème complet : aperçu (visible) ou récupération d'un thème déjà acheté (même retiré de la vente).
create or replace function qcm_market_get(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; i qcm_market_items; owned boolean;
begin
  me := _qcm_me(p_token);
  select * into i from qcm_market_items where id = p_id and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  owned := exists (select 1 from qcm_market_sales s where s.item_id = i.id and s.buyer_id = me.id and not s.refunded);
  if not (owned or i.seller_id = me.id or (i.status in ('pending', 'live') and i.live_at <= now()) or exists (select 1 from qcm_admins where member_id = me.id)) then raise exception 'not_found'; end if;
  return jsonb_build_object('id', i.id, 'name', i.name, 'price', i.price, 'seller', i.seller_pseudo, 'data', i.data, 'owned', owned);
end $$;

create or replace function qcm_market_buy(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; i qcm_market_items; b jsonb; wk int; pair int; gain int; sid uuid; now_ms bigint := _qcm_now();
begin
  me := _qcm_me(p_token);
  select * into i from qcm_market_items where id = p_id and group_id = me.group_id for update; if not found then raise exception 'not_found'; end if;
  if not (i.status in ('pending', 'live') and i.live_at <= now()) then raise exception 'not_available'; end if;
  if i.seller_id = me.id then raise exception 'own_item'; end if;
  if exists (select 1 from qcm_market_sales where item_id = i.id and buyer_id = me.id and not refunded) then raise exception 'already_owned'; end if;
  if not _qcm_market_ready(me.id) then raise exception 'buyer_not_ready'; end if;
  b := _qcm_market_budget(me.id);
  if (b ->> 'budget')::int < i.price then raise exception 'budget'; end if;
  gain := 0;
  if i.seller_id is not null then
    select coalesce(sum(seller_gain), 0) into wk from qcm_market_sales where seller_id = i.seller_id and not refunded and at_ms >= now_ms - 7 * 86400000::bigint;
    select count(*) into pair from qcm_market_sales where seller_id = i.seller_id and buyer_id = me.id and not refunded and at_ms >= now_ms - 30 * 86400000::bigint;
    gain := _qcm_market_gain(i.price, wk, pair);
  end if;
  insert into qcm_market_sales (group_id, item_id, item_name, buyer_id, buyer_pseudo, seller_id, seller_pseudo, price, seller_gain, at_ms, refund_until_ms)
  values (me.group_id, i.id, i.name, me.id, me.pseudo, i.seller_id, i.seller_pseudo, i.price, gain, now_ms, now_ms + 600000) returning id into sid;
  update qcm_market_items set sales = sales + 1 where id = i.id;
  return jsonb_build_object('sale', sid, 'item', i.id, 'name', i.name, 'price', i.price, 'gain', gain, 'data', i.data, 'refund_until_ms', now_ms + 600000, 'budget', _qcm_market_budget(me.id));
end $$;

create or replace function qcm_market_refund(p_token text, p_sale uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; s qcm_market_sales;
begin
  me := _qcm_me(p_token);
  select * into s from qcm_market_sales where id = p_sale and buyer_id = me.id for update; if not found then raise exception 'not_found'; end if;
  if s.refunded or _qcm_now() > s.refund_until_ms then raise exception 'too_late'; end if;
  update qcm_market_sales set refunded = true where id = s.id;
  update qcm_market_items set sales = greatest(0, sales - 1) where id = s.item_id;
  return jsonb_build_object('ok', true, 'item', s.item_id, 'budget', _qcm_market_budget(me.id));
end $$;

-- Mes ventes, mes gains de la semaine, mes achats (identifiants seulement : les données se récupèrent avec qcm_market_get).
create or replace function qcm_market_mine(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  return jsonb_build_object('budget', _qcm_market_budget(me.id), 'now', _qcm_now(),
    'sales', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'item', s.item_name, 'buyer', s.buyer_pseudo, 'price', s.price, 'gain', s.seller_gain, 'at_ms', s.at_ms, 'refunded', s.refunded) order by s.at_ms desc)
      from (select * from qcm_market_sales where seller_id = me.id order by at_ms desc limit 40) s), '[]'::jsonb),
    'bought', coalesce((select jsonb_agg(jsonb_build_object('sale', s.id, 'item', s.item_id, 'name', s.item_name, 'price', s.price, 'at_ms', s.at_ms, 'refund_until_ms', s.refund_until_ms) order by s.at_ms desc)
      from qcm_market_sales s where s.buyer_id = me.id and not s.refunded), '[]'::jsonb));
end $$;

create or replace function qcm_market_report(p_token text, p_id uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; i qcm_market_items; n int;
begin
  me := _qcm_me(p_token);
  select * into i from qcm_market_items where id = p_id and group_id = me.group_id; if not found then raise exception 'not_found'; end if;
  if i.seller_id = me.id then raise exception 'own_item'; end if;
  insert into qcm_market_reports (item_id, member_id, reason) values (i.id, me.id, left(coalesce(nullif(btrim(p_reason), ''), 'Signalé'), 200)) on conflict do nothing;
  select count(*) into n from qcm_market_reports where item_id = i.id;
  if n >= 2 and i.status in ('pending', 'live') then update qcm_market_items set status = 'hidden' where id = i.id; end if;
  return jsonb_build_object('ok', true, 'hidden', n >= 2);
end $$;

-- Modération (administrateurs) : thèmes en attente ou masqués, avec les signalements ; décision : live (valider ou rétablir), hidden, removed (avec remboursement possible).
create or replace function qcm_admin_market(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_admin(p_token);
  return jsonb_build_object('items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'seller', i.seller_pseudo, 'price', i.price, 'sales', i.sales, 'thumb', i.thumb, 'status', i.status, 'live_ms', (extract(epoch from i.live_at) * 1000)::bigint,
      'reports', coalesce((select jsonb_agg(r.reason) from qcm_market_reports r where r.item_id = i.id), '[]'::jsonb)) order by (i.status = 'hidden') desc, i.created_at desc)
    from qcm_market_items i where i.group_id = me.group_id and i.status in ('pending', 'hidden')), '[]'::jsonb));
end $$;

create or replace function qcm_admin_market_set(p_token text, p_id uuid, p_status text, p_note text default null, p_refund boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; i qcm_market_items; n int := 0;
begin
  me := _qcm_admin(p_token);
  if p_status not in ('live', 'hidden', 'removed') then raise exception 'bad_status'; end if;
  select * into i from qcm_market_items where id = p_id and group_id = me.group_id for update; if not found then raise exception 'not_found'; end if;
  update qcm_market_items set status = p_status, live_at = case when p_status = 'live' then least(live_at, now()) else live_at end where id = i.id;
  if p_status = 'live' then delete from qcm_market_reports where item_id = i.id; end if;
  if p_refund and p_status in ('hidden', 'removed') then update qcm_market_sales set refunded = true where item_id = i.id and not refunded; get diagnostics n = row_count; update qcm_market_items set sales = 0 where id = i.id; end if;
  perform _qcm_log(me.group_id, me.pseudo, i.seller_id, i.seller_pseudo, 'market_' || p_status, 'Thème « ' || i.name || ' »' || coalesce(' : ' || nullif(btrim(p_note), ''), '') || case when n > 0 then ' (' || n || ' vente(s) remboursée(s))' else '' end);
  return jsonb_build_object('ok', true, 'refunded', n);
end $$;

-- ---------- droits ----------
revoke all on function _qcm_token_hash(text), _qcm_log(uuid, text, uuid, text, text, text), _qcm_admin(text), _qcm_is_owner(uuid), _qcm_newsecret(), _qcm_th_hex(jsonb), _qcm_th_int(jsonb, int, int), _qcm_th_img(jsonb, int),
  _qcm_th_rle(text), _qcm_layer_ok(jsonb), _qcm_theme_problem(jsonb, boolean), _qcm_theme_profile(jsonb), _qcm_theme_price(jsonb), _qcm_market_gain(int, int, int), _qcm_market_budget(uuid), _qcm_market_ready(uuid), _qcm_media_fp(jsonb) from public, anon, authenticated;
revoke all on function qcm_server_v7(), qcm_admin_state(text), qcm_admin_claim(text), qcm_admin_invite_create(text), qcm_admin_invite_use(text, text), qcm_admin_revoke(text, uuid), qcm_admin_members(text), qcm_admin_kick(text, uuid, text),
  qcm_admin_unban(text, bigint), qcm_admin_rename(text, uuid, text, text), qcm_admin_rescue_create(text, uuid), qcm_rescue_cancel(text), qcm_rescue_use(text, text), qcm_rotate_token(text, text), qcm_admin_log(text, int), qcm_my_admin_log(text),
  qcm_help_create(text, text, text), qcm_help_mine(text), qcm_admin_help(text), qcm_admin_help_resolve(text, bigint, text, text), qcm_market_publish(text, text, jsonb, text), qcm_market_unpublish(text, uuid), qcm_market_list(text, text, int),
  qcm_market_get(text, uuid), qcm_market_buy(text, uuid), qcm_market_refund(text, uuid), qcm_market_mine(text), qcm_market_report(text, uuid, text), qcm_admin_market(text), qcm_admin_market_set(text, uuid, text, text, boolean) from public;
grant execute on function qcm_server_v7(), qcm_admin_state(text), qcm_admin_claim(text), qcm_admin_invite_create(text), qcm_admin_invite_use(text, text), qcm_admin_revoke(text, uuid), qcm_admin_members(text), qcm_admin_kick(text, uuid, text),
  qcm_admin_unban(text, bigint), qcm_admin_rename(text, uuid, text, text), qcm_admin_rescue_create(text, uuid), qcm_rescue_cancel(text), qcm_rescue_use(text, text), qcm_rotate_token(text, text), qcm_admin_log(text, int), qcm_my_admin_log(text),
  qcm_help_create(text, text, text), qcm_help_mine(text), qcm_admin_help(text), qcm_admin_help_resolve(text, bigint, text, text), qcm_market_publish(text, text, jsonb, text), qcm_market_unpublish(text, uuid), qcm_market_list(text, text, int),
  qcm_market_get(text, uuid), qcm_market_buy(text, uuid), qcm_market_refund(text, uuid), qcm_market_mine(text), qcm_market_report(text, uuid, text), qcm_admin_market(text), qcm_admin_market_set(text, uuid, text, text, boolean) to anon, authenticated;
revoke all on function qcm_join_group(text, text, text) from public; grant execute on function qcm_join_group(text, text, text) to anon, authenticated;

-- =====================================================================================================================
-- API v8 : temps de jeu
-- L'app mesure le temps ACTIF (app au premier plan, geste dans les 90 dernières secondes) et envoie un total par appareil et par jour
-- (jour de l'appareil, AAAAMMJJ). Aucun horaire précis, aucun détail de séance. Pour un jour donné, le temps mesuré (somme des appareils)
-- remplace l'estimation faite d'après les anciennes réponses (appareil « est »), et le total est plafonné à 16 h.
-- Visible par le membre lui-même et par son groupe, sauf s'il désactive le partage (pt_share).
-- =====================================================================================================================
create table if not exists qcm_playtime (
  member_id uuid not null references qcm_members(id) on delete cascade,
  device text not null check (device ~ '^[a-z0-9]{1,24}$'),
  day int not null check (day between 20200101 and 21000101),
  ms bigint not null check (ms between 0 and 86400000),
  updated_ms bigint not null,
  primary key (member_id, device, day)
);
create index if not exists qcm_playtime_member_day on qcm_playtime (member_id, day);
alter table qcm_playtime enable row level security;
revoke all on qcm_playtime from anon, authenticated;
alter table qcm_members add column if not exists pt_share boolean not null default true;

create or replace function qcm_server_v8() returns jsonb language sql stable as $$ select jsonb_build_object('v', 8) $$;

-- Temps d'un jour pour un membre : mesuré s'il existe, sinon estimé ; 16 h au plus.
create or replace function _qcm_pt_days(p_member uuid) returns table (day int, ms bigint)
language sql stable security definer set search_path = public, pg_temp as $$
  select day, least(57600000::bigint, case when sum(ms) filter (where device <> 'est') > 0 then sum(ms) filter (where device <> 'est') else coalesce(max(ms) filter (where device = 'est'), 0) end)::bigint
  from qcm_playtime where member_id = p_member group by day
$$;

-- Ligne envoyée valide ? (appareil, vrai jour du calendrier pas dans le futur, durée d'une journée au plus). Ne lève jamais d'erreur.
create or replace function _qcm_pt_row_ok(e jsonb, p_maxday int) returns boolean
language plpgsql stable set search_path = public, pg_temp as $$
declare k text; v text;
begin
  if e is null or jsonb_typeof(e) <> 'object' then return false; end if;
  if coalesce(e ->> 'd', '') !~ '^[a-z0-9]{1,24}$' then return false; end if;
  k := coalesce(e ->> 'k', ''); v := coalesce(e ->> 'ms', '');
  if k !~ '^20[2-9][0-9](0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])$' or k::int > p_maxday then return false; end if;
  if to_char(to_date(k, 'YYYYMMDD'), 'YYYYMMDD') <> k then return false; end if;
  if v !~ '^\d{1,8}$' or v::bigint > 86400000 then return false; end if;
  return true;
exception when others then return false;
end $$;

-- Envoi : p_rows = [{ d: appareil, k: AAAAMMJJ, ms }]. Écriture idempotente, une valeur ne baisse jamais (greatest).
-- p_share : afficher (true) ou masquer (false) son temps au groupe ; null = inchangé.
create or replace function qcm_push_playtime(p_token text, p_rows jsonb, p_share boolean default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; n int := 0; total int; now_ms bigint := _qcm_now(); maxday int;
begin
  me := _qcm_me(p_token);
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then raise exception 'bad_rows'; end if;
  total := jsonb_array_length(p_rows);
  if total > 500 then raise exception 'too_many'; end if;
  maxday := _qcm_daykey(now_ms, 50400000); -- demain au plus tôt du monde (UTC+14)
  if p_share is not null then update qcm_members set pt_share = p_share where id = me.id; end if;
  insert into qcm_playtime (member_id, device, day, ms, updated_ms)
  select distinct on (e ->> 'd', e ->> 'k') me.id, e ->> 'd', (e ->> 'k')::int, (e ->> 'ms')::bigint, now_ms
  from jsonb_array_elements(p_rows) e
  where _qcm_pt_row_ok(e, maxday)
  order by e ->> 'd', e ->> 'k', (e ->> 'ms')::bigint desc
  on conflict (member_id, device, day) do update set ms = greatest(qcm_playtime.ms, excluded.ms), updated_ms = excluded.updated_ms
    where excluded.ms > qcm_playtime.ms;
  get diagnostics n = row_count;
  update qcm_members set last_seen = now() where id = me.id and last_seen < now() - interval '20 seconds';
  return jsonb_build_object('received', total, 'new', n, 'share', (select pt_share from qcm_members where id = me.id));
end $$;

-- Temps de jeu du groupe : pour chaque membre (qui partage), aujourd'hui / semaine (depuis lundi) / mois (calendaire) / total,
-- dans le fuseau de celui qui regarde (p_tz en minutes), + les 7 derniers jours. Le membre voit toujours ses propres chiffres.
create or replace function qcm_group_playtime(p_token text, p_tz int default 0) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me qcm_members; now_ms bigint := _qcm_now(); tz_ms bigint := (greatest(-840, least(840, coalesce(p_tz, 0))))::bigint * 60000;
  v_today int; d date; v_monday int; v_month int; v_week7 int; v_members jsonb; v_group jsonb;
begin
  me := _qcm_me(p_token);
  v_today := _qcm_daykey(now_ms, tz_ms);
  d := to_date(v_today::text, 'YYYYMMDD');
  v_monday := to_char(d - (extract(isodow from d)::int - 1), 'YYYYMMDD')::int;
  v_month := (v_today / 100) * 100 + 1;
  v_week7 := to_char(d - 6, 'YYYYMMDD')::int;
  with mem as (select * from qcm_members where group_id = me.group_id),
  days as (select m.id as member_id, x.day, x.ms from mem m cross join lateral _qcm_pt_days(m.id) x where x.day <= v_today),
  per as (select member_id,
       coalesce(sum(ms) filter (where day = v_today), 0)::bigint as today,
       coalesce(sum(ms) filter (where day >= v_monday), 0)::bigint as week,
       coalesce(sum(ms) filter (where day >= v_month), 0)::bigint as month,
       coalesce(sum(ms), 0)::bigint as total,
       count(*) filter (where ms > 0) as days
     from days group by member_id),
  last7 as (select member_id, jsonb_object_agg(day::text, ms) as j from days where day >= v_week7 group by member_id)
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', mem.id, 'pseudo', mem.pseudo, 'shared', mem.pt_share,
           'today', case when mem.pt_share or mem.id = me.id then coalesce(per.today, 0) end,
           'week', case when mem.pt_share or mem.id = me.id then coalesce(per.week, 0) end,
           'month', case when mem.pt_share or mem.id = me.id then coalesce(per.month, 0) end,
           'total', case when mem.pt_share or mem.id = me.id then coalesce(per.total, 0) end,
           'days', case when mem.pt_share or mem.id = me.id then coalesce(per.days, 0) end,
           'last7', case when mem.pt_share or mem.id = me.id then coalesce(last7.j, '{}'::jsonb) end)
           order by coalesce(per.week, 0) desc, mem.pseudo), '[]'::jsonb),
         jsonb_build_object(
           'today', coalesce(sum(per.today) filter (where mem.pt_share), 0), 'week', coalesce(sum(per.week) filter (where mem.pt_share), 0),
           'month', coalesce(sum(per.month) filter (where mem.pt_share), 0), 'total', coalesce(sum(per.total) filter (where mem.pt_share), 0))
  into v_members, v_group
  from mem left join per on per.member_id = mem.id left join last7 on last7.member_id = mem.id;
  return jsonb_build_object('today_key', v_today, 'monday_key', v_monday, 'month_key', v_month, 'me_share', me.pt_share, 'members', v_members, 'group', v_group, 'now', now_ms);
end $$;

-- Effacer sa progression efface aussi son temps de jeu.
create or replace function qcm_clear_events(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members;
begin
  me := _qcm_me(p_token);
  delete from qcm_events where member_id = me.id;
  delete from qcm_playtime where member_id = me.id;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function _qcm_pt_days(uuid), _qcm_pt_row_ok(jsonb, int) from public, anon, authenticated;
revoke all on function qcm_server_v8(), qcm_push_playtime(text, jsonb, boolean), qcm_group_playtime(text, int) from public;
grant execute on function qcm_server_v8(), qcm_push_playtime(text, jsonb, boolean), qcm_group_playtime(text, int), qcm_clear_events(text) to anon, authenticated;

-- =====================================================================
-- v11 : plafonds de stockage et de créations, renouvellement du code du groupe
-- =====================================================================
-- Une seule ligne, modifiable à la main : update qcm_limits set sync_total = 600000000;
create table if not exists qcm_limits (
  id boolean primary key default true check (id),
  sync_total bigint not null default 300000000, -- octets, toutes copies confondues (offre gratuite Supabase : 500 Mo pour toute la base)
  ip_bytes bigint not null default 100000000,   -- octets ajoutés par jour et par connexion
  ip_box int not null default 20, ip_group int not null default 10, ip_join int not null default 80, -- larges : une promo entière partage le même wifi
  day_group int not null default 300,
  salt uuid not null default gen_random_uuid()
);
insert into qcm_limits default values on conflict do nothing;
-- Compteurs du jour. « who » est une empreinte salée de l'adresse IP (jamais l'adresse), effacée au bout de 2 jours ; '*' = tout le monde.
create table if not exists qcm_quota (day date not null, kind text not null, who text not null, used bigint not null default 0, primary key (day, kind, who));
alter table qcm_sync add column if not exists size bigint;
update qcm_sync set size = octet_length(blob) where size is distinct from octet_length(blob);
alter table qcm_sync alter column size set default 0, alter column size set not null;
alter table qcm_limits enable row level security; alter table qcm_quota enable row level security;
revoke all on qcm_limits, qcm_quota from anon, authenticated;

-- Empreinte de la connexion ; null si l'en-tête manque (SQL Editor, tests) : seuls les plafonds globaux s'appliquent alors.
create or replace function _qcm_who() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare h jsonb; ip text;
begin
  h := nullif(current_setting('request.headers', true), '')::jsonb;
  ip := coalesce(nullif(h ->> 'cf-connecting-ip', ''), nullif(btrim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''));
  if ip is null then return null; end if;
  return encode(sha256(convert_to(ip || (select salt::text from qcm_limits), 'UTF8')), 'hex');
end $$;

-- Ajoute p_n au compteur du jour ; au-delà du plafond, 'rate_limited' annule toute la requête (compteur compris).
create or replace function _qcm_quota(p_kind text, p_n bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare l qcm_limits; w text := _qcm_who(); u bigint; cap bigint;
begin
  select * into l from qcm_limits;
  cap := case p_kind when 'box' then l.ip_box when 'group' then l.ip_group when 'join' then l.ip_join when 'bytes' then l.ip_bytes end;
  delete from qcm_quota where ctid in (select ctid from qcm_quota where day < current_date - 1 for update skip locked); -- sans attendre un autre appel qui fait le même ménage
  if w is not null then
    insert into qcm_quota values (current_date, p_kind, w, p_n) on conflict (day, kind, who) do update set used = qcm_quota.used + excluded.used returning used into u;
    if u > cap then raise exception 'rate_limited'; end if;
  end if;
  if p_kind = 'group' then
    insert into qcm_quota values (current_date, p_kind, '*', p_n) on conflict (day, kind, who) do update set used = qcm_quota.used + excluded.used returning used into u;
    if u > l.day_group then raise exception 'rate_limited'; end if;
  end if;
end $$;

-- Y a-t-il la place pour p_n octets de plus ? Le verrou évite que deux envois simultanés passent ensemble sous le plafond.
create or replace function _qcm_room(p_n bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtext('qcm_sync_room'));
  if (select coalesce(sum(size), 0) from qcm_sync) + p_n > (select sync_total from qcm_limits) then raise exception 'server_full'; end if;
  perform _qcm_quota('bytes', p_n);
end $$;

revoke all on function _qcm_who(), _qcm_quota(text, bigint), _qcm_room(bigint) from public, anon, authenticated;

-- Nouveau code du groupe : l'ancien ne marche plus. Les membres actuels ne sont pas touchés (leur clé personnelle les identifie).
create or replace function qcm_admin_rotate_code(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me qcm_members; v_code text := _qcm_newcode();
begin
  me := _qcm_admin(p_token);
  update qcm_groups set code = v_code where id = me.group_id;
  perform _qcm_log(me.group_id, me.pseudo, null, null, 'code', 'Code du groupe renouvelé');
  return jsonb_build_object('ok', true, 'code', v_code);
end $$;

revoke all on function qcm_admin_rotate_code(text) from public;
grant execute on function qcm_admin_rotate_code(text) to anon, authenticated;
