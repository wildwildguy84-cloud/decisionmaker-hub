-- ─────────────────────────────────────────────────────────────────────────────
-- dinner-voting.sql — 「아무거나 (WHATEVER)」 v1.1b 🗳️ 단톡방 투표방 스키마 (한 번 실행)
--
--   public.dinner_rooms   : 6자리 코드(기본키) · 방 제목(≤40자) · 후보 3~6개(jsonb) · 7일 만료 · 동점 룰렛 승자
--   public.dinner_votes   : (room_code, voter_id, candidate_id) unique — 익명 voter_id(UUID) 기준 최대 2표
--
--   쓰기는 전부 SECURITY DEFINER RPC 로만 허용하고, 테이블 직접 INSERT/UPDATE/DELETE 정책은 열지 않는다.
--     create_dinner_room(p_title text, p_candidates jsonb)      → 6자리 코드 생성
--     get_dinner_room(p_code text, p_voter_id text DEFAULT null) → 방 + 후보별 득표 + 총표/총투표자 + 내 투표
--     toggle_dinner_vote(p_code text, p_voter_id text, p_candidate_id text) → 투표 토글(1인 최대 2개)
--     set_dinner_tie_winner(p_code text, p_winner_id text)       → 동점 룰렛 최종 결정(1회만 기록)
--
--   개인 정보 0건: voter_id 는 브라우저가 만든 무작위 UUID 이고, get_dinner_room 은 voter_id 를
--   내려주지 않는다(집계 숫자와 요청자 본인의 선택만). 방 제목·후보/커스텀 메뉴 이름도 서버에만 남는다.
--
--   실행: Supabase 대시보드 → SQL Editor → 붙여넣기 → Run
--   되돌리기:
--     drop function if exists public.set_dinner_tie_winner(text, text);
--     drop function if exists public.toggle_dinner_vote(text, text, text);
--     drop function if exists public.get_dinner_room(text, text);
--     drop function if exists public.create_dinner_room(text, jsonb);
--     drop table if exists public.dinner_votes;
--     drop table if exists public.dinner_rooms;
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.dinner_rooms (
  code          text primary key check (code ~ '^[A-Z0-9]{6}$'),
  title         text not null default '오늘 저녁 투표' check (char_length(title) between 1 and 40),
  candidates    jsonb not null check (
                  jsonb_typeof(candidates) = 'array'
                  and jsonb_array_length(candidates) between 3 and 6
                ),
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null default (now() + interval '7 days'),
  tie_winner_id text
);

create table if not exists public.dinner_votes (
  id           bigserial primary key,
  room_code    text not null references public.dinner_rooms(code) on delete cascade,
  voter_id     text not null check (char_length(voter_id) between 8 and 64),
  candidate_id text not null check (char_length(candidate_id) between 1 and 40),
  created_at   timestamptz not null default now(),
  unique (room_code, voter_id, candidate_id)
);

create index if not exists dinner_rooms_expires_idx on public.dinner_rooms (expires_at);
create index if not exists dinner_votes_room_idx on public.dinner_votes (room_code);

alter table public.dinner_rooms enable row level security;
alter table public.dinner_votes enable row level security;

-- rooms: 만료 전 방만 익명 SELECT 허용 (직접 INSERT/UPDATE/DELETE 정책 없음 → 쓰기는 RPC 전용)
drop policy if exists "dinner_rooms_public_read" on public.dinner_rooms;
create policy "dinner_rooms_public_read"
  on public.dinner_rooms for select
  to anon, authenticated
  using (expires_at > now());

-- votes: 직접 SELECT 정책 없음 → 개별 표(voter_id)는 노출하지 않고 get_dinner_room 집계로만 공개
drop policy if exists "dinner_votes_public_read" on public.dinner_votes;

-- ── 1. 방 만들기 ─────────────────────────────────────────────────────────────
create or replace function public.create_dinner_room(p_title text, p_candidates jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code     text;
  v_title    text;
  v_seed     text;
  v_try      int := 0;
  v_i        int;
  v_n        int;
begin
  if p_candidates is null or jsonb_typeof(p_candidates) <> 'array' then
    raise exception 'invalid_candidates' using errcode = '22023';
  end if;
  v_n := jsonb_array_length(p_candidates);
  if v_n < 3 or v_n > 6 then
    raise exception 'invalid_candidates' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_candidates) c
    where jsonb_typeof(c) <> 'object'
       or coalesce(c->>'id', '') = '' or char_length(c->>'id') > 40
       or coalesce(c->>'name', '') = '' or char_length(c->>'name') > 24
  ) then
    raise exception 'invalid_candidates' using errcode = '22023';
  end if;
  if (select count(distinct c->>'id') from jsonb_array_elements(p_candidates) c) <> v_n then
    raise exception 'invalid_candidates' using errcode = '22023';
  end if;
  if (select count(*) from public.dinner_rooms where expires_at > now()) > 2000 then
    raise exception 'too_many_rooms' using errcode = 'P0001';
  end if;

  v_title := left(coalesce(nullif(btrim(coalesce(p_title, '')), ''), '오늘 저녁 투표'), 40);

  loop
    v_try := v_try + 1;
    -- random() 만 쓰면 커넥션별 시퀀스가 겹칠 수 있어 시각+난수 해시로 6자리를 뽑는다
    v_seed := md5(clock_timestamp()::text || ':' || random()::text || ':' || v_try::text || ':' || pg_backend_pid()::text);
    v_code := '';
    for v_i in 0..5 loop
      v_code := v_code || substr(
        v_alphabet,
        1 + (('x' || substr(v_seed, v_i * 2 + 1, 2))::bit(8)::int % length(v_alphabet)),
        1
      );
    end loop;
    begin
      insert into public.dinner_rooms(code, title, candidates) values (v_code, v_title, p_candidates);
      exit;
    exception when unique_violation then
      if v_try >= 8 then raise exception 'code_generation_failed' using errcode = 'P0001'; end if;
    end;
  end loop;

  return jsonb_build_object('ok', true, 'code', v_code);
end;
$$;

-- ── 2. 방 읽기(집계 포함, voter_id 비노출) ───────────────────────────────────
create or replace function public.get_dinner_room(p_code text, p_voter_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room   public.dinner_rooms%rowtype;
  v_counts jsonb := '{}'::jsonb;
  v_my     jsonb := '[]'::jsonb;
  v_voters int := 0;
  v_total  int := 0;
begin
  select * into v_room from public.dinner_rooms where code = upper(coalesce(p_code, ''));
  if not found then
    return jsonb_build_object('ok', false, 'error', 'room_not_found');
  end if;
  if v_room.expires_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'room_expired');
  end if;

  select coalesce(jsonb_object_agg(t.candidate_id, t.cnt), '{}'::jsonb), coalesce(sum(t.cnt), 0)::int
    into v_counts, v_total
    from (
      select candidate_id, count(*)::int as cnt
      from public.dinner_votes
      where room_code = v_room.code
      group by candidate_id
    ) t;

  select count(distinct voter_id)::int into v_voters
    from public.dinner_votes where room_code = v_room.code;

  if p_voter_id is not null and char_length(p_voter_id) between 8 and 64 then
    select coalesce(jsonb_agg(candidate_id), '[]'::jsonb) into v_my
      from public.dinner_votes
      where room_code = v_room.code and voter_id = p_voter_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'code', v_room.code,
    'title', v_room.title,
    'candidates', v_room.candidates,
    'created_at', v_room.created_at,
    'expires_at', v_room.expires_at,
    'tie_winner_id', v_room.tie_winner_id,
    'counts', v_counts,
    'total_votes', v_total,
    'total_voters', v_voters,
    'my_votes', v_my
  );
end;
$$;

-- ── 3. 투표 토글 (한 사람당 최대 2개) ─────────────────────────────────────────
create or replace function public.toggle_dinner_vote(p_code text, p_voter_id text, p_candidate_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room     public.dinner_rooms%rowtype;
  v_exists   boolean;
  v_choices  int;
  v_inserted boolean := false;
begin
  select * into v_room from public.dinner_rooms where code = upper(coalesce(p_code, ''));
  if not found then raise exception 'room_not_found' using errcode = 'P0002'; end if;
  if v_room.expires_at <= now() then raise exception 'room_expired' using errcode = 'P0001'; end if;
  if p_voter_id is null or char_length(p_voter_id) < 8 or char_length(p_voter_id) > 64 then
    raise exception 'invalid_voter' using errcode = '22023';
  end if;
  if p_candidate_id is null or p_candidate_id = '' or
     not exists (
       select 1 from jsonb_array_elements(v_room.candidates) c where c->>'id' = p_candidate_id
     ) then
    raise exception 'invalid_candidate' using errcode = '22023';
  end if;

  select exists(
    select 1 from public.dinner_votes
    where room_code = v_room.code and voter_id = p_voter_id and candidate_id = p_candidate_id
  ) into v_exists;

  if v_exists then
    delete from public.dinner_votes
      where room_code = v_room.code and voter_id = p_voter_id and candidate_id = p_candidate_id;
  else
    select count(*) into v_choices from public.dinner_votes
      where room_code = v_room.code and voter_id = p_voter_id;
    if v_choices >= 2 then
      raise exception 'vote_limit' using errcode = 'P0001';
    end if;
    insert into public.dinner_votes(room_code, voter_id, candidate_id)
      values (v_room.code, p_voter_id, p_candidate_id);
    v_inserted := true;
  end if;

  select count(*) into v_choices from public.dinner_votes
    where room_code = v_room.code and voter_id = p_voter_id;

  return jsonb_build_object('ok', true, 'voted', v_inserted, 'choices', v_choices, 'room_code', v_room.code);
end;
$$;

-- ── 4. 동점 룰렛 최종 결정 (처음 기록된 승자만 유지) ──────────────────────────
create or replace function public.set_dinner_tie_winner(p_code text, p_winner_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.dinner_rooms%rowtype;
  v_win  text;
begin
  select * into v_room from public.dinner_rooms where code = upper(coalesce(p_code, ''));
  if not found then raise exception 'room_not_found' using errcode = 'P0002'; end if;
  if v_room.expires_at <= now() then raise exception 'room_expired' using errcode = 'P0001'; end if;
  if p_winner_id is null or
     not exists (
       select 1 from jsonb_array_elements(v_room.candidates) c where c->>'id' = p_winner_id
     ) then
    raise exception 'invalid_candidate' using errcode = '22023';
  end if;

  if v_room.tie_winner_id is null then
    update public.dinner_rooms set tie_winner_id = p_winner_id
      where code = v_room.code and tie_winner_id is null;
    select tie_winner_id into v_win from public.dinner_rooms where code = v_room.code;
  else
    v_win := v_room.tie_winner_id;
  end if;

  return jsonb_build_object('ok', true, 'tie_winner_id', v_win);
end;
$$;

-- ── 권한: 익명(anon)·로그인 사용자 모두 RPC 실행 가능, 함수 내부는 definer 로 동작 ──
revoke all on function public.create_dinner_room(text, jsonb) from public;
revoke all on function public.get_dinner_room(text, text) from public;
revoke all on function public.toggle_dinner_vote(text, text, text) from public;
revoke all on function public.set_dinner_tie_winner(text, text) from public;
grant execute on function public.create_dinner_room(text, jsonb) to anon, authenticated;
grant execute on function public.get_dinner_room(text, text) to anon, authenticated;
grant execute on function public.toggle_dinner_vote(text, text, text) to anon, authenticated;
grant execute on function public.set_dinner_tie_winner(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
