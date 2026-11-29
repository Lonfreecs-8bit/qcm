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
  ev as (select e.* from qcm_events e join mem on mem.id = e.member_id),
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
      'wk_cal', coalesce(tot.wc, 0), 'xp', coalesce(tot.xp, 0),
      'days', coalesce(dys.days, '[]'::jsonb),
      'seen', case when mem.share = 'all' or mem.id = me.id then coalesce(sn.seen, 0) end,
      'avg', case when mem.share = 'all' or mem.id = me.id then round(sn.avg::numeric, 3) end,
      'ch', case when mem.share = 'all' or mem.id = me.id then coalesce(bych.j, '{}'::jsonb) end,
      'blk', case when mem.share = 'all' or mem.id = me.id then coalesce(bybl.j, '{}'::jsonb) end
    ) order by mem.joined_at), '[]'::jsonb)
  into v_members
  from mem
  left join tot on tot.member_id = mem.id left join dys on dys.member_id = mem.id left join sn on sn.member_id = mem.id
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
