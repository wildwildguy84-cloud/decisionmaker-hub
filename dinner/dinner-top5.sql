-- ─────────────────────────────────────────────────────────────────────────────
-- dinner-top5.sql — 「아무거나 (WHATEVER)」 실시간 인기 TOP 5 읽기 정책 (한 번 실행)
--
-- decisionmaker.kr/dinner/ 의 ‘🔥 다들 지금 뭐 뽑았지?’ 카드는
-- public.game_events 에서 아래 두 조건의 행만 읽어 메뉴별 개수를 셉니다.
--     game_id = 'dinner_roulette' AND event_type = 'result'
--
-- 지금 game_events 는 익명 INSERT 만 열려 있고 SELECT 정책은 k-life 방명록
-- (game_events_public_read_k_life_wall) 외에는 없습니다. 그래서 읽기가 빈 배열로
-- 돌아오고, 앱은 “첫 번째 주인공이 되어 보세요!” 폴백 안내를 보여 줍니다.
-- 이 정책을 한 번 실행하면 뽑기 결과가 3개 이상 쌓이는 순간부터 TOP 5 가 자동으로 빛납니다.
--
-- 실행: Supabase 대시보드 → SQL Editor → 붙여넣기 → Run
-- 되돌리기: drop policy "game_events_public_read_dinner_top5" on public.game_events;
--
-- 이 정책이 여는 것 / 열지 않는 것
--   열림   : dinner_roulette 의 result 행만 — result_key(메뉴 id), 익명 세션 번호
--            (무작위 s-uuid), meta({ mode, has_custom, ts }), created_at
--   안 열림: 다른 게임 행, site_view / site_click, start·share·retry·click 행,
--            question_text·choice_text(입력값), 직접 추가 메뉴('custom') 행
-- ─────────────────────────────────────────────────────────────────────────────

-- TOP 5 는 “최근 7일 · 최신순 1,000개”만 읽으므로 그 경로를 인덱싱
create index if not exists game_events_dinner_top5_idx
  on public.game_events (game_id, event_type, created_at desc);

drop policy if exists "game_events_public_read_dinner_top5" on public.game_events;
create policy "game_events_public_read_dinner_top5"
  on public.game_events for select
  to anon, authenticated
  using (
    game_id = 'dinner_roulette'
    and event_type = 'result'
    and result_key is not null
    and result_key <> 'custom'
  );
