/* ────────────────────────────────────────────────────────────────────────
   오늘 저녁 뭐 먹지? — app.js
   · 🎰 랜덤 뽑기 : 64가지 사진 룰렛 → STOP! → 두근두근 감속 → 짠! 공개
   · 🏆 32강 월드컵 : 매번 새로 뽑는 32강 (64 풀 + 직접 추가 메뉴) → 우승
   · 익명 통계만 기록합니다(game_events · game_id dinner_roulette).
     직접 추가한 메뉴 이름을 포함해 어떤 입력값도 서버로 보내지 않습니다.
     (?notrack · dm_track_off · 봇/headless 는 기록하지 않음)
   ──────────────────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var DATA = window.DINNER_DATA || { menus: [] };
  var SHARE_URL = "https://decisionmaker.kr/dinner/";
  var KAKAO_JS_KEY = "9aad009685e2d4042e41670a139945c2";
  var KAKAO_IMAGE = "https://decisionmaker.kr/dinner/kakao-card.jpg";
  var MAP_BASE = "https://map.naver.com/p/search/";

  /* ── v1.1a : 날씨 버프 · 제철 · 실시간 TOP 5 ─────────────────────────
     · 날씨 버프 : 위치 권한 없이 1-tap 토글 칩(기본 / ☔ 비·눈 / 🥶 추움 / 🥵 더움).
       고른 날씨의 메뉴는 가중치 ×2.0 (랜덤 뽑기 결과 + 월드컵 32강 대진 뽑기).
     · 제철 : 이번 달 제철 메뉴(월별 8종 중 64종 풀에 맞는 id)에 🌱 배지 + 가중치 ×1.3.
     · TOP 5 : 익명 result 이벤트(game_id=dinner_roulette, result_key=메뉴 id)를
       읽기만 해 집계(개인 정보 0, custom 제외). 읽기가 막돼 있으면 안내 문구로 폴백. */
  var WEATHER_KEY = "dinner_weather";
  var WEATHER_BASE = (DATA.weatherBuffs && typeof DATA.weatherBuffs === "object") ? DATA.weatherBuffs : {};
  var SEASONAL_MAP = (DATA.seasonal && typeof DATA.seasonal === "object") ? DATA.seasonal : {};
  var WEATHER_BOOST = 2.0, SEASON_BOOST = 1.3;
  var WEATHER_HINTS = {
    rain: "☔ 비·눈 오는 날 — 국물·칼국수·찌개가 2배 자주 나와요 (랜덤 뽑기·32강 대진)",
    cold: "🥶 추운 날 — 뜨끈한 국밥·탕·찌개가 2배 자주 나와요 (랜덤 뽑기·32강 대진)",
    hot: "🥵 더운 날 — 시원한 냉면·소바·초밥·샐러드가 2배 자주 나와요 (랜덤 뽑기·32강 대진)"
  };
  var WEATHER_TOASTS = {
    rain: "☔ 비·눈 버프 ON! 국물 메뉴가 2배 자주 나와요.",
    cold: "🥶 추움 버프 ON! 뜨끈한 국밥·탕이 2배 자주 나와요.",
    hot: "🥵 더움 버프 ON! 시원한 메뉴가 2배 자주 나와요."
  };
  var TOP5_DAYS = 7, TOP5_MIN_EVENTS = 3, TOP5_REFRESH_MS = 20000, TOP5_LIMIT = 1000;
  var TOP5_EMPTY_MSG = "첫 번째 주인공이 되어 보세요! 결과가 쌓이면 실시간 TOP 5가 떠요.";

  /* ── v1.1b : ☀️ 점심 / 🌙 저녁 / 전체 끼니 필터 (KST 자동 기본값) ──
     · 05:00~14:59 KST → lunch, 15:00~04:59 KST → dinner.
     · 사용자가 칩을 누르면 이번 세션(sessionStorage) 동안 그 선택을 유지한다.
     · 랜덤 뽑기 · 32강 월드컵 · 투표방 랜덤 4개 · 메뉴 목록에 모두 적용. */
  var MEAL_KEY = "dinner_meal_override";
  var MEAL_TAGLINE = {
    lunch: "오늘 점심 뭐 먹지? · 점메추 말고, 돌려라!",
    dinner: "오늘 저녁 뭐 먹지? · 아무거나 말고, 돌려라!",
    all: "오늘 뭐 먹지? · 아무거나 말고, 돌려라!"
  };
  var MEAL_LABEL = { lunch: "점심", dinner: "저녁", all: "전체" };
  var MEAL_TOASTS = {
    lunch: "☀️ 점심 메뉴로 바꿨어요!",
    dinner: "🌙 저녁 메뉴로 바꿨어요!",
    all: "전체 메뉴 64종을 볼게요!"
  };

  /* ── v1.1b : 🗳️ 같이 고르기 (단톡방 투표방) ─────────────────────────
     · Supabase RPC 만으로 동작 (dinner_rooms / dinner_votes 직접 쓰기 0)
       - create_dinner_room(p_title, p_candidates) → 6자리 코드
       - get_dinner_room(p_code, p_voter_id) → 방 정보 + 후보별 득표 + 내 투표
       - toggle_dinner_vote(p_code, p_voter_id, p_candidate_id) → 최대 2개 토글
       - set_dinner_tie_winner(p_code, p_winner_id) → 동점 룰렛 최종 결정(1회)
     · voter_id = localStorage 의 익명 UUID (개인 정보 0).
     · room title·후보 이름·커스텀 메뉴 이름은 game_events 로 절대 보내지 않는다. */
  var REST_BASE = "https://bszikuqbrelwjmwcpkgd.supabase.co/rest/v1";
  var VOTER_KEY = "dinner_voter_id";
  var VOTE_MAX_PICK = 6, VOTE_MIN_PICK = 3, VOTE_MAX_VOTES = 2, VOTE_POLL_MS = 5000;
  var VOTE_CODE_RE = /^[A-Z0-9]{6}$/;
  var voteMemVoter = "";
  var voteSel = [];
  var vote = {
    code: null, room: null, status: "idle",
    myVotes: [], busy: false, pollBusy: false, pollTimer: null,
    spinning: false, rouletteBusy: false, trackedStart: false,
    lastView: "setup"
  };

  /* ── 익명 트래킹 (site-track.js 와 같은 Supabase 표·anon 키) ─────────
     POST /rest/v1/game_events · game_id = dinner_roulette
     event_type : start | result | share | retry | click
     result_key : result → 메뉴 id (직접 추가 메뉴는 'custom')
                  share  → 'kakao' | 'copy'
                  click  → 'naver_map_' + 메뉴 id (직접 추가 메뉴는 'naver_map_custom')
     meta       : { mode: 'spin' | 'worldcup', has_custom: Boolean, ts }
     절대 넣지 않는 것: 직접 추가한 메뉴 이름·사용자 입력값·개인 식별 정보 */
  var TRACK_URL = "https://bszikuqbrelwjmwcpkgd.supabase.co/rest/v1/game_events";
  var TRACK_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzemlrdXFicmVsd2ptd2Nwa2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTc0MDYsImV4cCI6MjExMTg5MzQwNn0.ng1OTlHEHbM9tDNJp3mkXK6qupdC8J3cjzs4gjrTtuA";
  var TRACK_GAME = "dinner_roulette";
  var TRACK_SID_KEY = "dm_track_sid";
  var TRACK_OFF_KEY = "dm_track_off";
  var trackMemSid = "";

  function trackSkip() {
    try { if (localStorage.getItem(TRACK_OFF_KEY) === "1") return true; } catch (e) { /* 계속 */ }
    try { if (location.search.indexOf("notrack") >= 0) return true; } catch (e) { /* 계속 */ }
    if (typeof navigator === "undefined") return true;
    if (navigator.onLine === false) return true;
    if (navigator.webdriver) return true;
    var ua = navigator.userAgent || "";
    if (/bot|crawler|spider|crawling|preview|headless|phantomjs|prerender|lighthouse|pagespeed|monitor/i.test(ua)) return true;
    if (document.visibilityState === "prerender") return true;
    return false;
  }
  function trackSid() {
    try {
      var v = sessionStorage.getItem(TRACK_SID_KEY);
      if (v) return v;
      v = "s-" + ((window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10));
      sessionStorage.setItem(TRACK_SID_KEY, v);
      return v;
    } catch (e) {
      if (!trackMemSid) trackMemSid = "s-" + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
      return trackMemSid;
    }
  }
  function nowIso() { try { return new Date().toISOString(); } catch (e) { return ""; } }

  function track(eventType, resultKey, meta) {
    if (trackSkip()) return;
    try {
      var m = meta && typeof meta === "object" ? meta : {};
      m.ts = nowIso();
      var body = JSON.stringify({
        game_id: TRACK_GAME,
        session_id: trackSid(),
        event_type: eventType,
        question_id: null,
        question_text: null,
        choice_text: null,
        result_key: resultKey || null,
        meta: m
      });
      var r = fetch(TRACK_URL, {
        method: "POST",
        headers: {
          "apikey": TRACK_ANON,
          "Authorization": "Bearer " + TRACK_ANON,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: body,
        keepalive: body.length < 60000,
        mode: "cors",
        credentials: "omit",
        cache: "no-store"
      });
      if (r && r.catch) r.catch(function () { /* 통계 실패는 화면에 알리지 않는다 */ });
    } catch (e) { /* 조용히 넘어간다 */ }
  }

  /* ── DOM ───────────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  var cabinet = $("cabinet");
  var btnMute = $("btnMute");
  var tabSpin = $("tabSpin"), tabWorldcup = $("tabWorldcup");
  var panelSpin = $("panelSpin"), panelWorldcup = $("panelWorldcup");
  var reelFrame = $("reelFrame"), reelWindow = $("reelWindow"), reelImg = $("reelImg");
  var reelCustom = $("reelCustom"), reelCustomName = $("reelCustomName");
  var reelBadge = $("reelBadge"), heartbeatEl = $("heartbeat"), menuChipName = $("menuChipName");
  var btnMain = $("btnMain"), mbEmoji = $("mbEmoji"), mbText = $("mbText"), spinHint = $("spinHint");
  var wcStart = $("wcStart"), btnWcStart = $("btnWcStart");
  var customInput = $("customInput"), btnCustomAdd = $("btnCustomAdd"), customChips = $("customChips");
  var wcCount = $("wcCount"), cbSub = $("cbSub");
  var wcArena = $("wcArena"), wcRoundLabel = $("wcRoundLabel"), wcBarFill = $("wcBarFill");
  var wcCardA = $("wcCardA"), wcCardB = $("wcCardB");
  var wcImgA = $("wcImgA"), wcImgB = $("wcImgB");
  var wcCustA = $("wcCustA"), wcCustB = $("wcCustB");
  var wcNameA = $("wcNameA"), wcNameB = $("wcNameB");
  var btnWcQuit = $("btnWcQuit"), btnWcBack = $("btnWcBack");
  var winnerSection = $("winnerSection"), winnerPhotoWrap = $("winnerPhotoWrap");
  var winnerImg = $("winnerImg"), winnerCustom = $("winnerCustom"), winnerCustomName = $("winnerCustomName");
  var winnerTitle = $("winnerTitle"), winnerQuote = $("winnerQuote");
  var btnRetry = $("btnRetry"), btnMap = $("btnMap"), btnKakao = $("btnKakao"), btnCopy = $("btnCopy");
  var chkExclude = $("chkExclude"), btnResetExcl = $("btnResetExcl"), btnBackSetup = $("btnBackSetup");
  var shareNote = $("shareNote");
  var mdGrid = $("mdGrid"), mdCount = $("mdCount"), btnClearExcl = $("btnClearExcl");
  var confCanvas = $("confetti"), toastEl = $("toast");
  var wbChips = $("wbChips"), weatherHint = $("weatherHint"), seasonHint = $("seasonHint");
  var reelSeason = $("reelSeason");
  var wcSeasonA = $("wcSeasonA"), wcSeasonB = $("wcSeasonB");
  var btnWcUndo = $("btnWcUndo");
  var winnerSeason = $("winnerSeason");
  var top5Empty = $("top5Empty"), top5List = $("top5List");
  var tagline = $("tagline");
  var mealChips = $("mealChips");
  var tabVote = $("tabVote"), panelVote = $("panelVote");
  var voteSetup = $("voteSetup"), voteRoom = $("voteRoom"), voteMissing = $("voteMissing");
  var votePoolGrid = $("votePoolGrid"), votePickCount = $("votePickCount");
  var btnVoteRandom = $("btnVoteRandom"), btnVoteClear = $("btnVoteClear");
  var voteCustomInput = $("voteCustomInput"), btnVoteCustomAdd = $("btnVoteCustomAdd"), voteCustomChips = $("voteCustomChips");
  var voteTitleInput = $("voteTitleInput"), voteTitleHint = $("voteTitleHint"), btnVoteCreate = $("btnVoteCreate"), voteCreateHint = $("voteCreateHint");
  var vrCode = $("vrCode"), vrTitle = $("vrTitle"), vrMeta = $("vrMeta"), vrCands = $("vrCands");
  var btnVoteRefresh = $("btnVoteRefresh"), vrFinal = $("vrFinal"), vrFinalLine = $("vrFinalLine"), vrFinalMap = $("vrFinalMap");
  var btnVoteKakao = $("btnVoteKakao"), btnVoteCopy = $("btnVoteCopy"), btnVoteTiebreak = $("btnVoteTiebreak"), vrTieNote = $("vrTieNote");
  var btnVoteNew = $("btnVoteNew"), voteShareNote = $("voteShareNote"), btnVoteMissingNew = $("btnVoteMissingNew");
  var voteMissingTitle = $("voteMissingTitle");
  var vrRoulette = $("vrRoulette"), vrrLabel = $("vrrLabel"), vrrWindow = vrRoulette ? vrRoulette.querySelector(".vrr-window") : null;
  var vrrImg = $("vrrImg"), vrrCustom = $("vrrCustom"), vrrCustomName = $("vrrCustomName"), vrrName = $("vrrName");

  /* ── 데이터 ─────────────────────────────────────────────────────── */
  var BASE = (DATA.menus || []).map(function (m) {
    return { id: m.id, name: m.name, quote: m.quote, img: m.img, isCustom: false, meal: Array.isArray(m.meal) ? m.meal : ["lunch", "dinner"] };
  });

  var S = {
    tab: "spin",
    spin: "loading",       // loading | idle | spinning | slowing | revealed
    reelMenu: null,
    pendingResult: null,
    spinResult: null,
    result: null,          // winnerSection 에 표시 중인 메뉴
    resultMode: "spin",
    excluded: {},
    custom: [],
    customSeq: 0,
    loaded: {},
    loadCount: 0,
    bootAt: Date.now(),
    muted: false,
    weather: "none",        // none | rain | cold | hot
    month: new Date().getMonth() + 1,
    meal: "dinner",         // lunch | dinner | all
    mealOverride: null,     // sessionStorage 수동 선택 (null 이면 KST 자동)
    wc: null,
    wcPair: null,
    wcBusy: false,
    wcChampion: null
  };
  try { S.muted = localStorage.getItem("dinner_mute") === "1"; } catch (e) { /* 계속 */ }
  try {
    var wSaved = localStorage.getItem(WEATHER_KEY);
    if (wSaved && WEATHER_BASE[wSaved] && WEATHER_BASE[wSaved].length) S.weather = wSaved;
  } catch (e) { /* 계속 */ }

  function allMenus() { return BASE.concat(S.custom); }
  function findMenu(id) {
    var all = allMenus();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function isLoaded(m) { return !!m.isCustom || !!S.loaded[m.id]; }
  function inMeal(m) {
    if (!m) return false;
    if (m.isCustom) return true;               // 직접 추가한 메뉴는 모든 끼니에 포함
    if (S.meal === "all") return true;
    return !m.meal || m.meal.indexOf(S.meal) >= 0;
  }
  function mealPool() { return allMenus().filter(inMeal); }
  function pool() { return allMenus().filter(function (m) { return !S.excluded[m.id] && inMeal(m); }); }
  function excludedInMeal() {
    var n = 0, a = mealPool();
    for (var i = 0; i < a.length; i++) if (S.excluded[a[i].id]) n++;
    return n;
  }
  function spinPool() {
    var p = pool();
    var lp = p.filter(isLoaded);
    return lp.length ? lp : p;
  }
  function activeCustom() { return S.custom.filter(function (m) { return !S.excluded[m.id]; }); }
  function availBase() { return BASE.filter(function (m) { return !S.excluded[m.id] && inMeal(m); }); }
  function excludedCount() { return Object.keys(S.excluded).filter(function (k) { return S.excluded[k]; }).length; }
  function hasCustomActive() { return activeCustom().length > 0; }
  function resultKeyOf(menu) { return menu && menu.isCustom ? "custom" : (menu ? menu.id : null); }
  /* ── v1.1c : 끼니별 동적 문구 — 점심/저녁/전체 선택에 맞춰 결과·공유·투표 문구가 바뀐다 ── */
  function mealNoun() { return S.meal === "lunch" ? "점심" : (S.meal === "dinner" ? "저녁" : "메뉴"); }
  function mealToday() { return "오늘 " + mealNoun() + (S.meal === "all" ? "는 " : "은 "); }
  function mealWinLabel() { return "오늘 " + mealNoun() + " 우승: "; }
  function mealVoteTitle() { return "오늘 " + mealNoun() + " 투표"; }
  function menuQuote(menu) {
    if (menu && menu.isCustom) return "직접 고른 메뉴는 못 참죠. " + mealToday() + menu.name + "!";
    return menu ? menu.quote : "";
  }
  function trackMeta(mode) {
    var hc;
    if (mode === "worldcup") hc = S.wc ? !!S.wc.hasCustom : hasCustomActive();
    else if (mode === "vote") hc = vote.room ? roomHasCustom() : voteSel.some(function (c) { return c.is_custom; });
    else hc = hasCustomActive();
    return { mode: mode, has_custom: hc, meal: S.meal };
  }

  function rnd() {
    if (window.crypto && crypto.getRandomValues) {
      var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296;
    }
    return Math.random();
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pickRandom(arr) { return arr[Math.floor(rnd() * arr.length)]; }

  /* ── v1.1a 가중치 선택 : 날씨 ×2.0 · 제철 ×1.3 (둘 다면 곱) ───────── */
  function seasonKey() { return (S.month < 10 ? "0" : "") + S.month; }
  function seasonalIds() {
    var a = SEASONAL_MAP[seasonKey()];
    return Array.isArray(a) ? a : [];
  }
  function isSeasonalId(id) { return !!id && seasonalIds().indexOf(id) >= 0; }
  function menuWeight(id, weatherOverride) {
    var w = weatherOverride === undefined ? S.weather : weatherOverride;
    var wt = 1;
    if (w && w !== "none") {
      var list = WEATHER_BASE[w];
      if (list && list.indexOf(id) >= 0) wt *= WEATHER_BOOST;
    }
    if (isSeasonalId(id)) wt *= SEASON_BOOST;
    return wt;
  }
  function weightedPick(arr, weatherOverride) {
    if (!arr || !arr.length) return null;
    var total = 0, i;
    for (i = 0; i < arr.length; i++) total += menuWeight(arr[i].id, weatherOverride);
    var r = rnd() * total;
    for (i = 0; i < arr.length; i++) {
      r -= menuWeight(arr[i].id, weatherOverride);
      if (r < 0) return arr[i];
    }
    return arr[arr.length - 1];
  }
  function weightedSample(arr, k, weatherOverride) {
    var rest = arr.slice(), out = [];
    k = Math.max(0, Math.min(k, rest.length));
    while (out.length < k) {
      var picked = weightedPick(rest, weatherOverride);
      out.push(picked);
      rest.splice(rest.indexOf(picked), 1);
    }
    return out;
  }

  /* ── Toast ──────────────────────────────────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-show"); }, 2800);
  }

  /* ── 사운드 (Web Audio · 사용자 제스처 후 시작 · 실패해도 조용히) ── */
  var audioCtx = null;
  function ensureAudio() {
    if (S.muted) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended" && audioCtx.resume) audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }
  function beep(freq, dur, type, vol, delay) {
    var ctx = ensureAudio(); if (!ctx) return;
    try {
      var t = ctx.currentTime + (delay || 0);
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* 무시 */ }
  }
  function chime() {
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) beep(notes[i], 0.32, "triangle", 0.085, i * 0.085);
    beep(1568, 0.5, "sine", 0.05, 0.44);
  }
  function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* 무시 */ } }

  /* ── Confetti ───────────────────────────────────────────────────── */
  var cctx = confCanvas.getContext("2d");
  var confParts = [], confRaf = null;
  var CONF_COLORS = ["#FF5A36", "#FFB800", "#FFE064", "#FFF4E4", "#FF8A5C", "#7CE0B0", "#FFD34D"];
  function confettiBurst() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    confCanvas.width = Math.round(W * dpr); confCanvas.height = Math.round(H * dpr);
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    confCanvas.classList.add("is-on");
    confParts = [];
    for (var i = 0; i < 110; i++) {
      confParts.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.55,
        y: H * 0.30 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 11.5,
        vy: -Math.random() * 11 - 3.2,
        g: 0.28 + Math.random() * 0.14,
        w: 6 + Math.random() * 7, h: 8 + Math.random() * 10,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.32,
        color: CONF_COLORS[i % CONF_COLORS.length],
        shape: Math.random() < 0.35 ? "c" : "r",
        ttl: 100 + Math.random() * 50
      });
    }
    var start = performance.now();
    if (confRaf) cancelAnimationFrame(confRaf);
    function frame(now) {
      var t = now - start;
      cctx.clearRect(0, 0, W, H);
      var alive = 0;
      for (var i = 0; i < confParts.length; i++) {
        var p = confParts[i];
        if (p.ttl <= 0) continue;
        p.ttl--; p.vy += p.g; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        cctx.save();
        cctx.globalAlpha = Math.min(1, p.ttl / 26);
        cctx.translate(p.x, p.y); cctx.rotate(p.rot); cctx.fillStyle = p.color;
        if (p.shape === "c") { cctx.beginPath(); cctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); cctx.fill(); }
        else cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cctx.restore();
        alive++;
      }
      if (alive > 0 && t < 4200) confRaf = requestAnimationFrame(frame);
      else { cctx.clearRect(0, 0, W, H); confCanvas.classList.remove("is-on"); confRaf = null; }
    }
    confRaf = requestAnimationFrame(frame);
  }

  /* ── Tab switching ──────────────────────────────────────────────── */
  function setTab(tab) {
    if (tab !== "spin" && tab !== "worldcup" && tab !== "vote") tab = "spin";
    S.tab = tab;
    document.body.dataset.tab = tab;
    var isSpin = tab === "spin", isWc = tab === "worldcup", isVote = tab === "vote";
    tabSpin.classList.toggle("is-active", isSpin);
    tabWorldcup.classList.toggle("is-active", isWc);
    if (tabVote) tabVote.classList.toggle("is-active", isVote);
    tabSpin.setAttribute("aria-selected", isSpin ? "true" : "false");
    tabWorldcup.setAttribute("aria-selected", isWc ? "true" : "false");
    if (tabVote) tabVote.setAttribute("aria-selected", isVote ? "true" : "false");
    panelSpin.hidden = !isSpin;
    panelWorldcup.hidden = !isWc;
    if (panelVote) panelVote.hidden = !isVote;

    // v=20261225-wcstack: 시안 B — 월드컵 '진행 중'이고 월드컵 탭일 때만 상단 헤더·필터·TOP 5를 접는다.
    // 우승 후 / 다른 탭으로 나가면 data-wc 속성을 깨끗하게 제거해 원래 화면으로 복귀.
    if (isWc && S.wc && !S.wcChampion) document.body.dataset.wc = "playing";
    else if (document.body.getAttribute("data-wc") === "playing") document.body.removeAttribute("data-wc");

    if (isVote) {
      hideWinner();
      renderVotePoolGrid();
      updateVoteSetupUI();
      if (vote.code && vote.status === "ready") startVotePolling();
    } else {
      stopVotePolling();
      if (isSpin) {
        if (S.spin === "revealed" && S.spinResult) showWinner(S.spinResult, "spin");
        else hideWinner();
      } else {
        if (S.wc) { hideWinner(); }                       // 토너먼트 진행 중
        else if (S.wcChampion) showWinner(S.wcChampion, "worldcup");
        else hideWinner();
      }
    }
  }

  /* ══════════ 🎰 랜덤 뽑기 ══════════ */
  var spinTimer = null, slowTimer = null, autoStartTimer = null;
  var SLOW_STEPS = [90, 120, 160, 210, 270, 340, 420, 510];   // 합 2,120ms ≈ 두근두근 2.2초

  function setMainButton(state) {
    btnMain.classList.remove("is-loading", "is-stop", "is-wait");
    if (state === "loading") { btnMain.classList.add("is-loading"); mbEmoji.textContent = "⏳"; mbText.textContent = "메뉴 준비 중…"; }
    else if (state === "spinning") { btnMain.classList.add("is-stop"); mbEmoji.textContent = "🎰"; mbText.textContent = "뭐 먹지? STOP!"; }
    else if (state === "slowing") { btnMain.classList.add("is-wait"); mbEmoji.textContent = "💓"; mbText.textContent = "두근두근…"; }
    else { mbEmoji.textContent = "🎲"; mbText.textContent = "돌리기"; }
  }

  function setReel(menu) {
    if (!menu) return;
    S.reelMenu = menu;
    menuChipName.textContent = menu.name;
    if (reelSeason) reelSeason.hidden = !isSeasonalId(menu.id);
    if (menu.isCustom) {
      reelImg.hidden = true;
      reelCustom.hidden = false;
      reelCustomName.textContent = menu.name;
    } else {
      reelCustom.hidden = true;
      reelImg.hidden = false;
      if (reelImg.getAttribute("src") !== menu.img) reelImg.src = menu.img;
      reelImg.alt = menu.name + " 사진";
    }
  }

  function cycleTick() {
    var p = spinPool();
    if (!p.length) return;
    var next = pickRandom(p);
    if (p.length > 1 && S.reelMenu && next.id === S.reelMenu.id) {
      var idx = p.indexOf(next);
      next = p[(idx + 1 + Math.floor(rnd() * (p.length - 1))) % p.length];
      if (next.id === S.reelMenu.id) next = p[(idx + 1) % p.length];
    }
    setReel(next);
  }

  function startSpin() {
    if (S.spin === "spinning" || S.spin === "slowing") return;
    if (!spinPool().length) { toast("메뉴가 하나도 없어요. 메뉴 목록에서 제외를 풀어 주세요."); return; }
    if (S.tab !== "spin") setTab("spin");
    if (slowTimer) { clearTimeout(slowTimer); slowTimer = null; }
    S.spinResult = null;
    S.pendingResult = null;
    S.result = null;
    hideWinner();
    panelSpin.classList.remove("is-revealed");
    S.spin = "spinning";
    document.body.dataset.spin = "spinning";
    reelFrame.classList.remove("is-winner", "is-heartbeat");
    reelWindow.classList.add("is-spinning");
    reelBadge.textContent = "메뉴 고르는 중…";
    heartbeatEl.hidden = true;
    setMainButton("spinning");
    track("start", null, { mode: "spin", has_custom: hasCustomActive() });
    if (spinTimer) clearInterval(spinTimer);
    cycleTick();
    spinTimer = setInterval(cycleTick, 70);
  }

  function kickReel(dur) {
    try {
      if (!reelImg.animate || reelImg.hidden) return;
      reelImg.animate([
        { transform: "translateY(14px) scale(1.05)", opacity: 0.82 },
        { transform: "translateY(0) scale(1)", opacity: 1 }
      ], { duration: Math.min(dur * 0.9, 300), easing: "ease-out" });
    } catch (e) { /* 무시 */ }
  }

  function stopSpin() {
    if (S.spin !== "spinning") return;
    if (spinTimer) { clearInterval(spinTimer); spinTimer = null; }
    S.spin = "slowing";
    document.body.dataset.spin = "slowing";
    ensureAudio();
    vibrate([30, 60, 30]);
    reelWindow.classList.remove("is-spinning");
    reelFrame.classList.add("is-heartbeat");
    heartbeatEl.hidden = false;
    reelBadge.textContent = "두근두근…";
    setMainButton("slowing");

    var p = spinPool();
    var target = weightedPick(p);
    S.pendingResult = target;
    var idx = 0;
    function nextTick() {
      if (S.spin !== "slowing") return;
      if (idx >= SLOW_STEPS.length) { finishReveal(); return; }
      var isLast = idx === SLOW_STEPS.length - 1;
      if (isLast) {
        setReel(target);
      } else {
        var others = p.filter(function (m) { return m.id !== target.id; });
        setReel(others.length ? pickRandom(others) : target);
      }
      kickReel(SLOW_STEPS[idx]);
      beep(460 + idx * 52, 0.065, "triangle", 0.06);
      var wait = SLOW_STEPS[idx];
      idx++;
      slowTimer = setTimeout(nextTick, wait);
    }
    slowTimer = setTimeout(nextTick, SLOW_STEPS[0]);
  }

  function finishReveal() {
    if (S.spin !== "slowing") return;
    var menu = S.pendingResult;
    if (!menu) return;
    S.spin = "revealed";
    S.spinResult = menu;
    document.body.dataset.spin = "revealed";
    heartbeatEl.hidden = true;
    reelFrame.classList.remove("is-heartbeat");
    reelFrame.classList.add("is-winner");
    panelSpin.classList.add("is-revealed");
    reelBadge.textContent = "✦ 오늘의 당첨 ✦";
    setReel(menu);
    showWinner(menu, "spin");
    confettiBurst();
    chime();
    vibrate([30, 60, 30]);
    track("result", resultKeyOf(menu), { mode: "spin", has_custom: hasCustomActive() });
    loadTop5(false);
  }

  /* ── Preload: 64장을 메모리 캐시에 올리고 준비되면 자동 시작 ─────── */
  function preload() {
    BASE.forEach(function (m) {
      var im = new Image();
      im.onload = im.onerror = function () {
        if (S.loaded[m.id]) return;
        S.loaded[m.id] = true;
        S.loadCount++;
        if (!S.reelMenu && S.spin === "loading") setReel(m);
        if (S.spin === "loading") maybeAutoStart();
      };
      im.src = m.img;
    });
    setTimeout(maybeAutoStart, 1150);
  }
  function maybeAutoStart() {
    if (S.spin !== "loading") return;
    if (S.loadCount < 12 && Date.now() - S.bootAt < 1100) return;
    if (autoStartTimer) return;
    autoStartTimer = setTimeout(function () {
      autoStartTimer = null;
      if (S.spin !== "loading") return;
      if (S.tab === "spin") startSpin();
      else {
        S.spin = "idle";
        document.body.dataset.spin = "idle";
        setMainButton("idle");
      }
    }, 40);
  }

  /* ══════════ Winner / reveal panel (두 모드 공용) ══════════ */
  function showWinner(menu, mode) {
    S.result = menu;
    S.resultMode = mode;
    if (mode === "worldcup") {
      winnerPhotoWrap.hidden = false;
      if (menu.isCustom) {
        winnerImg.hidden = true; winnerImg.removeAttribute("src");
        winnerCustom.hidden = false; winnerCustomName.textContent = menu.name;
      } else {
        winnerCustom.hidden = true; winnerImg.hidden = false;
        winnerImg.src = menu.img; winnerImg.alt = menu.name + " 사진";
      }
    } else {
      winnerPhotoWrap.hidden = true;
    }
    winnerTitle.innerHTML = "";
    winnerTitle.appendChild(document.createTextNode(mode === "worldcup" ? "🏆 " + mealWinLabel() : "🎉 짠! " + mealToday()));
    var b = document.createElement("b"); b.textContent = menu.name; winnerTitle.appendChild(b);
    winnerTitle.appendChild(document.createTextNode("!"));
    if (winnerSeason) {
      winnerSeason.hidden = !isSeasonalId(menu.id);
      winnerSeason.textContent = "🌱 " + S.month + "월 제철 메뉴";
    }
    winnerQuote.textContent = menuQuote(menu);
    btnRetry.textContent = mode === "worldcup" ? "🔄 다시 하기" : "🔄 다시 뽑기";
    btnMap.textContent = "🗺️ 주변 " + menu.name + " 찾기";
    btnMap.href = MAP_BASE + encodeURIComponent(menu.name);
    if (menu.isCustom) btnMap.setAttribute("data-track-skip", "");   // 직접 추가한 메뉴 이름은 site_click 에도 보내지 않는다
    else btnMap.removeAttribute("data-track-skip");
    chkExclude.checked = !!S.excluded[menu.id];
    btnBackSetup.hidden = mode !== "worldcup";
    shareNote.textContent = "";
    updateExclControls();
    winnerSection.hidden = false;
    try {
      winnerSection.style.animation = "none";
      void winnerSection.offsetWidth;
      winnerSection.style.animation = "";
    } catch (e) { /* 무시 */ }
  }
  function hideWinner() {
    winnerSection.hidden = true;
    S.result = null;
    shareNote.textContent = "";
  }

  /* ══════════ 🏆 32강 월드컵 ══════════ */
  function bracketSizeFor(baseCount, customCount) {
    var sizes = [32, 16, 8, 4, 2];
    for (var i = 0; i < sizes.length; i++) {
      var N = sizes[i];
      if (baseCount + customCount < N) continue;
      var cc = Math.min(customCount, N);
      if (baseCount >= N - cc) return N;
    }
    return 0;
  }
  function roundName(n) { return n === 32 ? "32강" : n === 16 ? "16강" : n === 8 ? "8강" : n === 4 ? "4강" : n === 2 ? "결승전" : n + "강"; }
  function roundLabel(n) { return n === 2 ? "🔥 결승전!" : roundName(n); }
  function makePairs(arr) {
    var pairs = [];
    for (var i = 0; i + 1 < arr.length; i += 2) pairs.push([arr[i], arr[i + 1]]);
    return pairs;
  }

  function startWorldCup() {
    var ac = activeCustom(), ab = availBase();
    var N = bracketSizeFor(ab.length, ac.length);
    if (!N) { toast("남은 메뉴가 2개보다 적어요. 메뉴 목록에서 제외를 풀어 주세요."); return; }
    var useCustom = shuffle(ac).slice(0, Math.min(ac.length, N));
    var needBase = N - useCustom.length;
    var useBase = weightedSample(ab, needBase);   // v1.1a: 날씨 ×2.0 · 제철 ×1.3 가중 샘플링
    var players = shuffle(useCustom.concat(useBase));

    S.wc = {
      size: N,
      roundPlayers: players,
      pairs: makePairs(players),
      pairIdx: 0,
      winners: [],
      played: 0,
      total: N - 1,
      hasCustom: useCustom.length > 0,
      customCount: useCustom.length,
      baseCount: needBase,
      seedIds: players.map(function (m) { return m.id; }),
      history: []                                   // v1.1a: 1-step 되돌리기 스택 (선택 직전 스냅샷)
    };
    S.wcBusy = false; S.wcChampion = null; S.wcPair = null;
    S.result = null;
    hideWinner();
    wcStart.hidden = true;
    wcArena.hidden = false;
    document.body.dataset.wc = "playing";
    track("start", null, { mode: "worldcup", has_custom: S.wc.hasCustom, bracket: N });
    renderMatch(false);
  }

  /* ── v1.1a: 월드컵 1-step 되돌리기 ─────────────────────────────── */
  function wcSnapshot(wc) {
    return {
      roundPlayers: wc.roundPlayers, pairs: wc.pairs, pairIdx: wc.pairIdx,
      winners: wc.winners, played: wc.played
    };
  }
  function updateWcUndo() {
    if (!btnWcUndo) return;
    var can = !!(S.wc && S.wc.history && S.wc.history.length && !S.wcChampion && !wcArena.hidden);
    btnWcUndo.hidden = !can;
    btnWcUndo.disabled = !can || S.wcBusy;
  }
  function undoWcPick() {
    var wc = S.wc;
    if (!wc || S.wcBusy || S.wcChampion || !wc.history || !wc.history.length) return;
    var snap = wc.history.pop();
    wc.roundPlayers = snap.roundPlayers;
    wc.pairs = snap.pairs;
    wc.pairIdx = snap.pairIdx;
    wc.winners = snap.winners;
    wc.played = snap.played;
    S.wcPair = null;
    ensureAudio();
    beep(420, 0.07, "triangle", 0.06);
    vibrate(14);
    renderMatch(true);
    toast("↩️ 한 수 되돌렸어요");
  }

  function setWcCard(side, menu) {
    var refs = side === "A"
      ? { card: wcCardA, img: wcImgA, cust: wcCustA, name: wcNameA, season: wcSeasonA }
      : { card: wcCardB, img: wcImgB, cust: wcCustB, name: wcNameB, season: wcSeasonB };
    refs.name.textContent = menu.name;
    refs.card.dataset.menuId = menu.id;
    if (refs.season) refs.season.hidden = !isSeasonalId(menu.id);
    if (menu.isCustom) refs.card.setAttribute("data-track-skip", "");
    else refs.card.removeAttribute("data-track-skip");
    if (menu.isCustom) {
      refs.img.hidden = true; refs.img.removeAttribute("src");
      refs.cust.hidden = false;
      refs.cust.querySelector("b").textContent = menu.name;
    } else {
      refs.cust.hidden = true; refs.img.hidden = false;
      if (refs.img.getAttribute("src") !== menu.img) refs.img.src = menu.img;
      refs.img.alt = menu.name + " 사진";
      refs.img.onerror = function () {
        refs.img.hidden = true; refs.cust.hidden = false;
        refs.cust.querySelector("b").textContent = menu.name;
      };
    }
  }

  function renderMatch(enter) {
    var wc = S.wc; if (!wc) return;
    var len = wc.roundPlayers.length;
    var pair = wc.pairs[wc.pairIdx];
    S.wcPair = pair;
    wcRoundLabel.textContent = len === 2 ? "🔥 결승전!" : (roundName(len) + " · " + (wc.pairIdx + 1) + " / " + wc.pairs.length);
    wcBarFill.style.width = (wc.played / wc.total * 100).toFixed(1) + "%";
    setWcCard("A", pair[0]);
    setWcCard("B", pair[1]);
    [wcCardA, wcCardB].forEach(function (card, i) {
      card.classList.remove("is-win", "is-lose", "is-enter");
      card.disabled = false;
      if (enter) {
        void card.offsetWidth;
        card.style.animationDelay = (i * 55) + "ms";
        card.classList.add("is-enter");
      }
    });
    updateWcUndo();
  }

  function pickSide(side) {
    if (!S.wc || S.wcBusy || !S.wcPair) return;
    var win = side === "A" ? S.wcPair[0] : S.wcPair[1];
    var wc = S.wc;
    wc.history.push(wcSnapshot(wc));          // v1.1a: 되돌리기용 스냅샷 (변경 전 배열 참조)
    S.wcBusy = true;
    updateWcUndo();
    ensureAudio();
    beep(660, 0.07, "triangle", 0.07);
    vibrate(18);
    wcCardA.disabled = true; wcCardB.disabled = true;
    wcCardA.classList.remove("is-enter"); wcCardB.classList.remove("is-enter");
    if (side === "A") { wcCardA.classList.add("is-win"); wcCardB.classList.add("is-lose"); }
    else { wcCardB.classList.add("is-win"); wcCardA.classList.add("is-lose"); }

    setTimeout(function () {
      wc.winners = wc.winners.concat([win]); wc.played++; wc.pairIdx++;
      if (wc.pairIdx >= wc.pairs.length) {
        if (wc.winners.length === 1) {
          S.wcBusy = false;
          worldCupChampion(wc.winners[0]);
          return;
        }
        wc.roundPlayers = wc.winners;
        wc.pairs = makePairs(wc.roundPlayers);
        wc.pairIdx = 0;
        wc.winners = [];
        beep(880, 0.1, "triangle", 0.06);
      }
      S.wcBusy = false;
      renderMatch(true);
    }, 340);
  }

  function worldCupChampion(menu) {
    S.wcChampion = menu;
    wcArena.hidden = true;
    document.body.removeAttribute("data-wc");   // v=20261225-wcstack: 우승 화면에서는 헤더·필터·TOP 5 복귀
    updateWcUndo();
    showWinner(menu, "worldcup");
    confettiBurst();
    chime();
    vibrate([30, 60, 30]);
    track("result", resultKeyOf(menu), { mode: "worldcup", has_custom: !!(S.wc && S.wc.hasCustom) });
    loadTop5(false);
  }

  function showWcStart() {
    hideWinner();
    S.wc = null; S.wcChampion = null; S.wcBusy = false; S.wcPair = null;
    wcArena.hidden = true; wcStart.hidden = false;
    document.body.removeAttribute("data-wc");   // v=20261225-wcstack: 시작 화면으로 돌아가면 헤더·필터·TOP 5 복귀
    updateWcUndo();
    syncMenuUI();
  }

  /* ══════════ 직접 추가 메뉴 ══════════ */
  function renderCustomChips() {
    customChips.innerHTML = "";
    S.custom.forEach(function (m) {
      var chip = document.createElement("span");
      chip.className = "cust-chip" + (S.excluded[m.id] ? " is-off" : "");
      chip.setAttribute("data-track-skip", "");   // 사용자가 입력한 메뉴 이름은 site_click 에도 보내지 않는다
      var nm = document.createElement("span");
      nm.className = "cc-name"; nm.textContent = m.name; chip.appendChild(nm);
      var x = document.createElement("button");
      x.type = "button"; x.setAttribute("aria-label", m.name + " 삭제"); x.textContent = "✕";
      x.addEventListener("click", function () { removeCustom(m.id); });
      chip.appendChild(x);
      customChips.appendChild(chip);
    });
  }
  function addCustomFromInput() {
    var raw = (customInput.value || "").trim();
    if (!raw) { toast("메뉴 이름을 입력해 주세요."); try { customInput.focus(); } catch (e) { /* 무시 */ } return; }
    var parts = raw.split(/[,\n]+/).map(function (s) { return s.replace(/\s+/g, " ").trim(); }).filter(Boolean);
    var added = [], dup = [], cap = false;
    parts.forEach(function (name) {
      name = name.slice(0, 20).trim();
      if (!name) return;
      if (S.custom.length >= 32) { cap = true; return; }
      var exists = allMenus().some(function (m) { return m.name === name; });
      if (exists) { dup.push(name); return; }
      S.customSeq++;
      S.custom.push({ id: "custom_" + S.customSeq, name: name, quote: "직접 고른 메뉴는 못 참죠. " + mealToday() + name + "!", img: null, isCustom: true });
      added.push(name);
    });
    if (!added.length) {
      if (cap) toast("내 메뉴는 32개까지 추가할 수 있어요.");
      else if (dup.length) toast("이미 목록에 있는 메뉴예요: " + dup[0]);
      return;
    }
    customInput.value = "";
    renderMenuGrid();
    if (added.length === 1) toast(added[0] + " 추가! 기존 메뉴 하나가 빠지고 32강은 그대로예요.");
    else toast(added.length + "개 추가! 기존 메뉴에서 같은 수만큼 빠지고 32강은 그대로예요.");
    if (cap) setTimeout(function () { toast("내 메뉴는 32개까지 추가할 수 있어요."); }, 2900);
  }
  function removeCustom(id) {
    S.custom = S.custom.filter(function (m) { return m.id !== id; });
    delete S.excluded[id];
    renderMenuGrid();
    toast("내 메뉴에서 뺐어요.");
  }

  /* ══════════ 📋 메뉴 목록 · 제외 ══════════ */
  function renderMenuGrid() {
    mdGrid.innerHTML = "";
    mealPool().forEach(function (m) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "md-item" + (m.isCustom ? " is-custom" : "") + (S.excluded[m.id] ? " is-off" : "");
      b.dataset.id = m.id;
      if (m.isCustom) b.setAttribute("data-track-skip", "");   // 직접 추가한 메뉴 이름은 site_click 에도 보내지 않는다
      b.setAttribute("aria-pressed", S.excluded[m.id] ? "false" : "true");
      b.title = (S.excluded[m.id] ? "제외됨 · 눌러서 포함하기" : "눌러서 제외하기") + " — " + m.name;
      if (m.isCustom) {
        var ic = document.createElement("span"); ic.className = "md-ic"; ic.textContent = "🍽️"; b.appendChild(ic);
      } else {
        var img = document.createElement("img");
        img.loading = "lazy"; img.decoding = "async"; img.width = 36; img.height = 36;
        img.src = m.img; img.alt = "";
        b.appendChild(img);
      }
      var nm = document.createElement("span"); nm.className = "md-name"; nm.textContent = m.name; b.appendChild(nm);
      if (isSeasonalId(m.id)) {
        var se = document.createElement("span"); se.className = "md-season";
        se.title = S.month + "월 제철"; se.setAttribute("aria-label", "제철 메뉴"); se.textContent = "🌱";
        b.appendChild(se);
      }
      if (m.isCustom) { var em = document.createElement("em"); em.textContent = "내 메뉴"; b.appendChild(em); }
      b.addEventListener("click", function () { toggleExclude(m.id); });
      mdGrid.appendChild(b);
    });
    syncMenuUI();
  }

  function toggleExclude(id) {
    var m = findMenu(id); if (!m) return;
    if (S.excluded[id]) {
      delete S.excluded[id];
      toast(m.name + " 다시 포함!");
    } else {
      if (pool().length <= 1) { toast("메뉴가 하나도 남지 않아요. 하나는 남겨 두세요."); return; }
      S.excluded[id] = true;
      toast(m.name + " 제외! 뽑기와 월드컵에서 빠져요.");
    }
    syncMenuUI();
  }

  function clearExclusions() {
    S.excluded = {};
    syncMenuUI();
    toast("제외한 메뉴를 모두 풀었어요.");
  }

  function updateExclControls() {
    var n = excludedCount();
    btnClearExcl.hidden = n === 0;
    btnResetExcl.hidden = n === 0;
    btnResetExcl.textContent = "제외 초기화 (" + n + ")";
  }

  function updateCounts() {
    var ac = activeCustom().length, ab = availBase().length;
    var N = bracketSizeFor(ab, ac);
    if (N) {
      var cc = Math.min(ac, N);
      wcCount.textContent = "현재 " + N + "강 · 랜덤 " + (N - cc) + " + 내 메뉴 " + cc;
      if (ac > 0) cbSub.innerHTML = "내 메뉴 " + cc + "개 + 기존 메뉴 " + (N - cc) + "개(무작위) = <b>" + N + "강</b>! 내 메뉴를 추가한 만큼 기존 메뉴가 빠져요.";
      else cbSub.innerHTML = MEAL_LABEL[S.meal] + " 메뉴 " + mealPool().length + "가지 중 무작위 32개가 매번 새로 뽑혀요. 내 메뉴를 추가하면 같은 수만큼 기존 메뉴가 빠지고 <b>32강</b>은 그대로!";
    } else {
      wcCount.textContent = "메뉴가 부족해요 · 최소 2개 필요";
      cbSub.textContent = "아래 메뉴 목록에서 제외를 풀거나 내 메뉴를 추가해 주세요.";
    }
    var total = mealPool().length;
    mdCount.textContent = (total - excludedInMeal()) + " / " + total;
    updateExclControls();
  }

  function syncMenuUI() {
    var items = mdGrid.querySelectorAll(".md-item");
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var off = !!S.excluded[el.dataset.id];
      el.classList.toggle("is-off", off);
      el.setAttribute("aria-pressed", off ? "false" : "true");
    }
    renderCustomChips();
    updateCounts();
    if (S.result && !winnerSection.hidden) chkExclude.checked = !!S.excluded[S.result.id];
  }

  /* ══════════ 공유 · 지도 · 복사 ══════════ */
  function initKakao() {
    try {
      if (window.Kakao && typeof window.Kakao.init === "function" && !window.Kakao.isInitialized()) {
        window.Kakao.init(KAKAO_JS_KEY);
      }
    } catch (e) { /* SDK 없음 → 폴백 */ }
  }
  function kakaoPayload(menu, mode) {
    var link = { mobileWebUrl: SHARE_URL, webUrl: SHARE_URL };
    var mealWord = S.meal === "lunch" ? "점심 " : (S.meal === "dinner" ? "저녁 " : "");
    var title = (mode === "worldcup" ? "아무거나 " + mealWord + "32강 우승: " : "아무거나 " + mealWord + "당첨: ") + menu.name + "!";
    return {
      objectType: "feed",
      content: {
        title: title,
        description: menuQuote(menu) + " 아무거나 말고, 직접 돌려 보세요!",
        imageUrl: KAKAO_IMAGE,
        imageWidth: 800,
        imageHeight: 800,
        link: link
      },
      buttons: [{ title: "나도 돌려보기", link: link }]
    };
  }
  function copyLink() {
    function ok() {
      track("share", "copy", trackMeta(S.resultMode));
      shareNote.textContent = "링크가 복사됐어요!";
      toast("링크가 복사됐어요!");
    }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = SHARE_URL; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
        ok();
      } catch (e) { toast("복사가 안 됐어요. 주소창의 링크를 복사해 주세요."); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(SHARE_URL).then(ok).catch(fallback);
    else fallback();
  }
  function shareKakao() {
    if (!S.result) return;
    initKakao();
    if (!window.Kakao || !window.Kakao.Share || typeof window.Kakao.Share.sendDefault !== "function") {
      shareNote.textContent = "카카오톡 SDK를 불러오지 못해 링크를 복사했어요.";
      copyLink();
      return;
    }
    try {
      window.Kakao.Share.sendDefault(kakaoPayload(S.result, S.resultMode));
      track("share", "kakao", trackMeta(S.resultMode));
      shareNote.textContent = "카카오톡으로 보낼 준비가 됐어요!";
    } catch (e) {
      shareNote.textContent = "카카오톡 공유가 막혀 링크를 복사했어요.";
      copyLink();
    }
  }
  function onMapClick() {
    if (!S.result) return;
    track("click", "naver_map_" + (S.result.isCustom ? "custom" : S.result.id), trackMeta(S.resultMode));
  }

  function onRetry() {
    if (S.resultMode === "worldcup") {
      var hc = S.wc ? !!S.wc.hasCustom : hasCustomActive();
      track("retry", null, { mode: "worldcup", has_custom: hc });
      startWorldCup();
    } else {
      track("retry", null, { mode: "spin", has_custom: hasCustomActive() });
      startSpin();
    }
  }

  function onChkExclude() {
    if (!S.result) return;
    var m = S.result;
    if (chkExclude.checked) {
      if (!S.excluded[m.id] && pool().length <= 1) {
        chkExclude.checked = false;
        toast("메뉴가 하나도 남지 않아요. 하나는 남겨 두세요.");
        return;
      }
      S.excluded[m.id] = true;
      toast(m.name + " 제외! 다음 뽑기부터 빠져요.");
    } else {
      delete S.excluded[m.id];
      toast(m.name + " 다시 포함!");
    }
    syncMenuUI();
  }

  /* ── 소리 토글 ─────────────────────────────────────────────────── */
  function updateMuteUI() {
    btnMute.textContent = S.muted ? "🔇" : "🔊";
    btnMute.setAttribute("aria-pressed", S.muted ? "true" : "false");
    btnMute.setAttribute("aria-label", S.muted ? "소리 켜기" : "소리 끄기");
  }
  function toggleMute() {
    S.muted = !S.muted;
    try { if (S.muted) localStorage.setItem("dinner_mute", "1"); else localStorage.removeItem("dinner_mute"); } catch (e) { /* 무시 */ }
    updateMuteUI();
    if (!S.muted) { ensureAudio(); beep(660, 0.08, "triangle", 0.05); }
    toast(S.muted ? "소리를 껐어요." : "소리를 켰어요.");
  }

  /* ══════════ ☔ 날씨 버프 · 🌱 제철 안내 UI ══════════ */
  function updateSeasonHint() {
    if (!seasonHint) return;
    var ids = seasonalIds(), names = [];
    for (var i = 0; i < ids.length; i++) { var m = findMenu(ids[i]); if (m) names.push(m.name); }
    seasonHint.innerHTML = "";
    if (!names.length) { seasonHint.hidden = true; return; }
    seasonHint.hidden = false;
    seasonHint.appendChild(document.createTextNode("🌱 " + S.month + "월 제철: "));
    var b = document.createElement("b"); b.textContent = names.join(" · ");
    seasonHint.appendChild(b);
    seasonHint.appendChild(document.createTextNode(" 메뉴는 조금 더 자주 나와요"));
  }
  function updateWeatherUI() {
    if (wbChips) {
      var chips = wbChips.querySelectorAll(".wb-chip");
      for (var i = 0; i < chips.length; i++) {
        var on = chips[i].getAttribute("data-weather") === S.weather;
        chips[i].classList.toggle("is-active", on);
        chips[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    }
    if (weatherHint) {
      var h = WEATHER_HINTS[S.weather];
      if (h) { weatherHint.textContent = h; weatherHint.hidden = false; }
      else { weatherHint.textContent = ""; weatherHint.hidden = true; }
    }
    updateSeasonHint();
  }
  function setWeather(w) {
    if (w !== "none" && !(WEATHER_BASE[w] && WEATHER_BASE[w].length)) w = "none";
    if (w === S.weather) return;
    S.weather = w;
    try { if (w === "none") localStorage.removeItem(WEATHER_KEY); else localStorage.setItem(WEATHER_KEY, w); } catch (e) { /* 무시 */ }
    updateWeatherUI();
    if (w !== "none") {
      ensureAudio(); beep(740, 0.07, "triangle", 0.06); vibrate(14);
      toast(WEATHER_TOASTS[w] || "날씨 버프 ON!");
    } else {
      toast("기본 랜덤으로 돌아왔어요.");
    }
  }

  /* ══════════ 🔥 실시간 인기 TOP 5 (익명 result 읽기 전용 집계) ══════════ */
  var top5 = { status: "loading", total: 0, rows: [], error: null, fetchedAt: 0 };
  function isBaseMenuId(id) {
    for (var i = 0; i < BASE.length; i++) if (BASE[i].id === id) return true;
    return false;
  }
  function renderTop5Fallback() {
    if (top5Empty) { top5Empty.textContent = TOP5_EMPTY_MSG; top5Empty.hidden = false; }
    if (top5List) { top5List.hidden = true; top5List.innerHTML = ""; }
  }
  function renderTop5Rows(rows, total) {
    if (!rows || !rows.length || total < TOP5_MIN_EVENTS) { renderTop5Fallback(); return; }
    if (!top5List || !top5Empty) return;
    top5Empty.hidden = true;
    top5List.innerHTML = "";
    var max = rows[0].count || 1;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var li = document.createElement("li");
      li.className = "top5-row" + (i === 0 ? " is-first" : "");
      li.setAttribute("data-menu-id", r.id);
      li.setAttribute("aria-label", (i + 1) + "위 " + r.name + " " + r.pct + "%");
      var rk = document.createElement("span"); rk.className = "t5-rank"; rk.textContent = (i + 1) + "위"; li.appendChild(rk);
      var nm = document.createElement("span"); nm.className = "t5-name"; nm.textContent = r.name; li.appendChild(nm);
      var mt = document.createElement("span"); mt.className = "t5-meter"; mt.setAttribute("aria-hidden", "true");
      var bar = document.createElement("i"); bar.style.width = Math.max(8, Math.round(r.count / max * 100)) + "%"; mt.appendChild(bar); li.appendChild(mt);
      var pc = document.createElement("b"); pc.className = "t5-pct"; pc.textContent = r.pct + "%"; li.appendChild(pc);
      top5List.appendChild(li);
    }
    top5List.hidden = false;
  }
  function rankTop5(rows) {
    var counts = {}, total = 0;
    for (var i = 0; i < rows.length; i++) {
      var k = rows[i] && rows[i].result_key;
      if (!k || k === "custom" || !isBaseMenuId(k)) continue;   // 직접 추가 메뉴('custom')·모르는 키는 제외
      counts[k] = (counts[k] || 0) + 1; total++;
    }
    var items = Object.keys(counts).map(function (id) { return { id: id, count: counts[id] }; });
    items.sort(function (a, b) { return b.count - a.count || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    var out = items.slice(0, 5).map(function (it) {
      var m = findMenu(it.id);
      return { id: it.id, name: m ? m.name : it.id, count: it.count, pct: total ? Math.round(it.count / total * 100) : 0 };
    });
    return { rows: out, total: total };
  }
  function loadTop5(force) {
    if (trackSkip()) { top5.status = "skipped"; top5.total = 0; top5.rows = []; renderTop5Fallback(); return; }
    var now = Date.now();
    if (!force && top5.fetchedAt && now - top5.fetchedAt < TOP5_REFRESH_MS) return;
    top5.fetchedAt = now;
    try {
      var since = new Date(now - TOP5_DAYS * 86400000).toISOString();
      var url = TRACK_URL + "?select=result_key&game_id=eq." + TRACK_GAME +
        "&event_type=eq.result&created_at=gte." + encodeURIComponent(since) +
        "&order=created_at.desc&limit=" + TOP5_LIMIT;
      fetch(url, {
        method: "GET",
        headers: { "apikey": TRACK_ANON, "Authorization": "Bearer " + TRACK_ANON },
        mode: "cors", credentials: "omit", cache: "no-store"
      }).then(function (res) {
        if (!res || !res.ok) throw new Error("top5 http " + (res ? res.status : 0));
        return res.json();
      }).then(function (rows) {
        if (!Array.isArray(rows)) throw new Error("top5 payload");
        var ranked = rankTop5(rows);
        top5.status = "ok"; top5.total = ranked.total; top5.rows = ranked.rows; top5.error = null;
        renderTop5Rows(ranked.rows, ranked.total);
      }).catch(function (e) {
        top5.status = "error"; top5.error = String((e && e.message) || e); top5.total = 0; top5.rows = [];
        renderTop5Fallback();
      });
    } catch (e) {
      top5.status = "error"; top5.error = String(e); top5.total = 0; top5.rows = [];
      renderTop5Fallback();
    }
  }

  /* ══════════ ☀️ 점심 / 🌙 저녁 / 전체 끼니 필터 ══════════ */
  function kstHour(nowMs) {
    var d = nowMs ? new Date(nowMs) : new Date();
    return new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 60000).getHours();
  }
  function autoMeal(nowMs) {
    var h = kstHour(nowMs);
    return (h >= 5 && h < 15) ? "lunch" : "dinner";   // 05:00~14:59 KST → 점심, 15:00~04:59 → 저녁
  }
  function updateMealUI() {
    if (mealChips) {
      var cs = mealChips.querySelectorAll(".meal-chip");
      for (var i = 0; i < cs.length; i++) {
        var on = cs[i].getAttribute("data-meal") === S.meal;
        cs[i].classList.toggle("is-active", on);
        cs[i].setAttribute("aria-pressed", on ? "true" : "false");
      }
    }
    if (tagline) tagline.textContent = MEAL_TAGLINE[S.meal] || MEAL_TAGLINE.dinner;
    document.body.dataset.meal = S.meal;
    if (voteTitleInput) voteTitleInput.placeholder = mealVoteTitle();
    if (voteTitleHint) voteTitleHint.textContent = "(선택 · 비워 두면 ‘" + mealVoteTitle() + "’)";
  }
  function setMeal(meal, manual) {
    if (meal !== "lunch" && meal !== "dinner" && meal !== "all") meal = "dinner";
    var prev = S.meal;
    if (manual) {
      S.mealOverride = meal;
      try { sessionStorage.setItem(MEAL_KEY, meal); } catch (e) { /* 계속 */ }
    }
    S.meal = meal;
    updateMealUI();
    if (prev !== meal) {
      if (S.wc) showWcStart();
      renderMenuGrid();
      renderCustomChips();
      updateCounts();
      renderVotePoolGrid();
      updateVoteSetupUI();
      if (manual) { ensureAudio(); beep(700, 0.06, "triangle", 0.06); toast(MEAL_TOASTS[meal] || ""); }
    }
  }

  /* ══════════ 🗳️ 같이 고르기 (단톡방 투표방) ══════════ */
  var vrNote = $("vrNote");
  var voteCandSig = "";

  function voterId() {
    try {
      var v = localStorage.getItem(VOTER_KEY);
      if (v && v.length >= 8) return v;
      v = "v-" + ((window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : Math.random().toString(36).slice(2, 12) + Date.now().toString(36));
      localStorage.setItem(VOTER_KEY, v);
      return v;
    } catch (e) {
      if (!voteMemVoter) voteMemVoter = "v-" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      return voteMemVoter;
    }
  }
  function supaRpc(fn, body) {
    return fetch(REST_BASE + "/rpc/" + fn, {
      method: "POST",
      headers: {
        "apikey": TRACK_ANON,
        "Authorization": "Bearer " + TRACK_ANON,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(body || {}),
      mode: "cors", credentials: "omit", cache: "no-store"
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if (!res.ok) {
          var msg = (data && (data.message || data.error || data.hint)) || ("http " + res.status);
          var err = new Error(msg); err.status = res.status; err.data = data; throw err;
        }
        return data;
      });
    });
  }
  function roomHasCustom() {
    if (!vote.room || !vote.room.candidates) return false;
    return vote.room.candidates.some(function (c) { return !!c.is_custom; });
  }
  function normalizeCode(code) {
    var c = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    return c.length === 6 ? c : "";
  }
  function roomFromUrl() {
    try {
      var m = /[?&]room=([^&]+)/.exec(location.search || "");
      return m ? normalizeCode(decodeURIComponent(m[1])) : "";
    } catch (e) { return ""; }
  }
  function voteLink() { return "https://decisionmaker.kr/dinner/?room=" + (vote.code || ""); }
  function showVoteView(view) {
    vote.lastView = view;
    if (voteSetup) voteSetup.hidden = view !== "setup";
    if (voteRoom) voteRoom.hidden = view !== "room";
    if (voteMissing) voteMissing.hidden = view !== "missing";
  }
  function showVoteMissing(title) {
    stopVotePolling();
    vote.status = "missing";
    if (voteMissingTitle) voteMissingTitle.textContent = title || "투표방을 찾을 수 없어요.";
    showVoteView("missing");
  }
  function startVotePolling() {
    stopVotePolling();
    vote.pollTimer = setInterval(function () {
      if (S.tab !== "vote" || !vote.code || vote.status !== "ready") return;
      if (document.visibilityState !== "visible") return;
      if (vote.busy || vote.spinning || vote.pollBusy) return;
      loadRoom(false);
    }, VOTE_POLL_MS);
  }
  function stopVotePolling() {
    if (vote.pollTimer) { clearInterval(vote.pollTimer); vote.pollTimer = null; }
  }

  function openRoom(code) {
    var c = normalizeCode(code);
    if (!c) return;
    if (S.tab !== "vote") setTab("vote");
    vote.code = c;
    vote.status = "loading";
    vote.room = null;
    vote.myVotes = [];
    vote.trackedStart = false;
    voteCandSig = "";
    showVoteView("room");
    vrCode.textContent = c;
    vrTitle.textContent = "투표방 불러오는 중…";
    vrMeta.textContent = "잠시만요…";
    vrCands.innerHTML = "";
    vrFinal.hidden = true;
    if (vrTieNote) vrTieNote.hidden = true;
    if (btnVoteTiebreak) btnVoteTiebreak.disabled = true;
    if (voteShareNote) voteShareNote.textContent = "";
    loadRoom(true);
    startVotePolling();
  }

  function loadRoom(initial) {
    if (!vote.code) return Promise.resolve();
    if (vote.pollBusy) return Promise.resolve();
    vote.pollBusy = true;
    var codeAtReq = vote.code;
    return supaRpc("get_dinner_room", { p_code: vote.code, p_voter_id: voterId() }).then(function (data) {
      vote.pollBusy = false;
      if (codeAtReq !== vote.code) return;
      if (!data || data.ok === false) {
        var err = (data && data.error) || "room_not_found";
        showVoteMissing(err === "room_expired" ? "마감된 투표방이에요." : "투표방을 찾을 수 없어요.");
        return;
      }
      vote.room = data;
      vote.status = "ready";
      vote.myVotes = Array.isArray(data.my_votes) ? data.my_votes : [];
      showVoteView("room");
      renderRoom();
      if (!vote.trackedStart) {
        vote.trackedStart = true;
        track("start", null, trackMeta("vote"));
      }
    }).catch(function (e) {
      vote.pollBusy = false;
      if (codeAtReq !== vote.code) return;
      if (vote.status !== "ready") {
        var msg = String((e && e.message) || e);
        if (msg.indexOf("room_expired") >= 0) showVoteMissing("마감된 투표방이에요.");
        else if (msg.indexOf("room_not_found") >= 0) showVoteMissing("투표방을 찾을 수 없어요.");
        else { vote.status = "error"; vrTitle.textContent = "불러오는 데 실패했어요"; vrMeta.textContent = "잠시 뒤 🔄 새로고침을 눌러 주세요."; }
      }
    });
  }

  function tiedTopCandidates() {
    var r = vote.room; if (!r) return [];
    var counts = r.counts || {}, max = 0;
    r.candidates.forEach(function (c) { var n = counts[c.id] || 0; if (n > max) max = n; });
    if (max <= 0) return [];
    return r.candidates.filter(function (c) { return (counts[c.id] || 0) === max; });
  }

  function renderVoteCands() {
    var r = vote.room; if (!r || !vrCands) return;
    var sig = r.candidates.map(function (c) { return c.id + "|" + c.name + "|" + (c.is_custom ? 1 : 0); }).join("||");
    if (sig !== voteCandSig) {
      voteCandSig = sig;
      vrCands.innerHTML = "";
      r.candidates.forEach(function (c) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "vr-cand";
        btn.setAttribute("data-cid", c.id);
        btn.setAttribute("aria-pressed", "false");
        if (c.is_custom) btn.setAttribute("data-track-skip", "");
        var m = findMenu(c.id);
        var photo = document.createElement("span"); photo.className = "vr-photo";
        if (!c.is_custom && m) {
          var im = document.createElement("img"); im.width = 74; im.height = 74; im.alt = ""; im.decoding = "async"; im.src = m.img;
          photo.appendChild(im);
        } else {
          var cu = document.createElement("span"); cu.className = "vr-cust"; cu.textContent = "🍽️"; photo.appendChild(cu);
        }
        var body = document.createElement("span"); body.className = "vr-body";
        var row = document.createElement("span"); row.className = "vr-row";
        var nm = document.createElement("span"); nm.className = "vr-name"; nm.textContent = c.name; row.appendChild(nm);
        var me = document.createElement("span"); me.className = "vr-badge-me"; me.textContent = "내 선택"; me.hidden = true; row.appendChild(me);
        var cnt = document.createElement("span"); cnt.className = "vr-count"; cnt.textContent = "0표 · 0%"; row.appendChild(cnt);
        body.appendChild(row);
        var bar = document.createElement("span"); bar.className = "vr-bar";
        var fill = document.createElement("i"); fill.style.width = "0%"; bar.appendChild(fill); body.appendChild(bar);
        btn.appendChild(photo); btn.appendChild(body);
        vrCands.appendChild(btn);
      });
    }
    var counts = r.counts || {}, total = r.total_votes || 0;
    var kids = vrCands.children;
    r.candidates.forEach(function (c) {
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        if (el.getAttribute("data-cid") !== c.id) continue;
        var mine = vote.myVotes.indexOf(c.id) >= 0;
        var n = counts[c.id] || 0;
        var pct = total > 0 ? Math.round(n / total * 100) : 0;
        el.classList.toggle("is-mine", mine);
        el.classList.toggle("is-win", r.tie_winner_id === c.id);
        el.setAttribute("aria-pressed", mine ? "true" : "false");
        el.setAttribute("aria-label", c.name + " " + n + "표 " + pct + "%" + (mine ? " · 내 선택" : ""));
        var me = el.querySelector(".vr-badge-me"); if (me) me.hidden = !mine;
        var cnt = el.querySelector(".vr-count"); if (cnt) cnt.textContent = n + "표 · " + pct + "%";
        var fill = el.querySelector(".vr-bar i"); if (fill) fill.style.width = pct + "%";
        break;
      }
    });
  }

  function updateVoteTieUI() {
    var r = vote.room;
    if (!btnVoteTiebreak) return;
    if (!r) { btnVoteTiebreak.disabled = true; return; }
    if (r.tie_winner_id) {
      btnVoteTiebreak.disabled = true;
      btnVoteTiebreak.classList.remove("is-hot");
      btnVoteTiebreak.textContent = "🎉 최종 결정 완료!";
      if (vrTieNote) { vrTieNote.hidden = true; vrTieNote.textContent = ""; }
      return;
    }
    if (vote.spinning) { btnVoteTiebreak.disabled = true; return; }
    btnVoteTiebreak.disabled = false;
    var tops = tiedTopCandidates();
    if (tops.length >= 2) {
      var max = (r.counts || {})[tops[0].id] || 0;
      btnVoteTiebreak.classList.add("is-hot");
      btnVoteTiebreak.textContent = "🎰 동점이면 룰렛으로 결정!";
      if (vrTieNote) { vrTieNote.hidden = false; vrTieNote.textContent = "지금 " + tops.length + "개 후보가 " + max + "표로 동점이에요! 룰렛으로 정해 보세요."; }
    } else {
      btnVoteTiebreak.classList.remove("is-hot");
      btnVoteTiebreak.textContent = "🎰 후보로 룰렛 돌리기";
      if (vrTieNote) {
        if ((r.total_votes || 0) === 0) { vrTieNote.hidden = false; vrTieNote.textContent = "아직 표가 없어요. 후보 중에서 룰렛으로 바로 정할 수 있어요."; }
        else { vrTieNote.hidden = true; vrTieNote.textContent = ""; }
      }
    }
  }

  function renderRoom() {
    var r = vote.room; if (!r) return;
    vrCode.textContent = r.code || vote.code || "------";
    vrTitle.textContent = r.title || mealVoteTitle();
    var days = 7;
    try { days = Math.max(0, Math.ceil((new Date(r.expires_at).getTime() - Date.now()) / 86400000)); } catch (e) { /* 기본 7일 */ }
    vrMeta.textContent = "투표자 " + (r.total_voters || 0) + "명 · 총 " + (r.total_votes || 0) + "표 · " + (days > 0 ? days + "일 뒤 자동 마감" : "곧 자동 마감");
    renderVoteCands();
    if (r.tie_winner_id) {
      var wc = null;
      r.candidates.forEach(function (c) { if (c.id === r.tie_winner_id) wc = c; });
      if (wc) {
        vrFinal.hidden = false;
        vrFinalLine.innerHTML = "";
        vrFinalLine.appendChild(document.createTextNode("🎉 최종 결정: "));
        var b = document.createElement("b"); b.textContent = wc.name; vrFinalLine.appendChild(b);
        vrFinalLine.appendChild(document.createTextNode("!"));
        vrFinalMap.textContent = "🗺️ 주변 " + wc.name + " 찾기";
        vrFinalMap.href = MAP_BASE + encodeURIComponent(wc.name);
        if (wc.is_custom) vrFinalMap.setAttribute("data-track-skip", ""); else vrFinalMap.removeAttribute("data-track-skip");
        vrFinalMap.setAttribute("data-vote-winner", wc.id);
      } else { vrFinal.hidden = true; }
    } else { vrFinal.hidden = true; }
    var mineN = vote.myVotes.length;
    if (vrNote) {
      if (mineN >= VOTE_MAX_VOTES) vrNote.innerHTML = "2개 선택 완료! 다른 메뉴를 고르려면 <b>하나를 먼저 취소</b>하세요.";
      else if (mineN === 1) vrNote.innerHTML = "1개 선택했어요. <b>하나 더</b> 고르거나, 다시 눌러 취소할 수 있어요.";
      else vrNote.innerHTML = "마음에 드는 메뉴를 <b>최대 2개</b>까지 골라 보세요. 다시 누르면 취소돼요.";
    }
    updateVoteTieUI();
  }

  function onVoteCandidate(cid) {
    var r = vote.room; if (!r || vote.busy || vote.spinning) return;
    if (r.tie_winner_id) { toast("이미 최종 결정이 난 투표예요!"); return; }
    var mine = vote.myVotes.indexOf(cid) >= 0;
    if (!mine && vote.myVotes.length >= VOTE_MAX_VOTES) { toast("최대 2개까지 고를 수 있어요. 하나를 취소하고 골라 주세요."); return; }
    vote.busy = true;
    ensureAudio(); beep(mine ? 420 : 700, 0.06, "triangle", 0.06); vibrate(12);
    supaRpc("toggle_dinner_vote", { p_code: vote.code, p_voter_id: voterId(), p_candidate_id: cid }).then(function (data) {
      if (data && data.voted) { if (vote.myVotes.indexOf(cid) < 0) vote.myVotes.push(cid); }
      else { vote.myVotes = vote.myVotes.filter(function (x) { return x !== cid; }); }
      vote.busy = false;
      renderVoteCands(); updateVoteTieUI();
      return loadRoom(false);
    }).catch(function (e) {
      vote.busy = false;
      var msg = String((e && e.message) || e);
      if (msg.indexOf("vote_limit") >= 0) toast("최대 2개까지 고를 수 있어요.");
      else if (msg.indexOf("room_expired") >= 0) showVoteMissing("마감된 투표방이에요.");
      else if (msg.indexOf("room_not_found") >= 0) showVoteMissing("투표방을 찾을 수 없어요.");
      else toast("투표가 잠시 안 돼요. 다시 한번 눌러 주세요.");
    });
  }

  function renderVotePoolGrid() {
    if (!votePoolGrid) return;
    votePoolGrid.innerHTML = "";
    mealPool().forEach(function (m) {
      var picked = voteSel.some(function (c) { return c.id === m.id; });
      var b = document.createElement("button");
      b.type = "button";
      b.className = "vote-item" + (picked ? " is-picked" : "");
      b.dataset.id = m.id;
      b.setAttribute("aria-pressed", picked ? "true" : "false");
      if (m.isCustom) b.setAttribute("data-track-skip", "");
      if (m.isCustom) {
        var cu = document.createElement("span"); cu.className = "vi-cust"; cu.textContent = "🍽️"; b.appendChild(cu);
      } else {
        var img = document.createElement("img"); img.loading = "lazy"; img.decoding = "async"; img.width = 84; img.height = 84; img.src = m.img; img.alt = "";
        b.appendChild(img);
      }
      var nm = document.createElement("span"); nm.className = "vi-name"; nm.textContent = m.name; b.appendChild(nm);
      b.addEventListener("click", function () { toggleVotePick(m); });
      votePoolGrid.appendChild(b);
    });
  }
  function toggleVotePick(m) {
    var idx = -1;
    for (var i = 0; i < voteSel.length; i++) if (voteSel[i].id === m.id) { idx = i; break; }
    if (idx >= 0) voteSel.splice(idx, 1);
    else if (voteSel.length >= VOTE_MAX_PICK) { toast("후보는 최대 6개까지 고를 수 있어요."); return; }
    else voteSel.push({ id: m.id, name: m.name, is_custom: !!m.isCustom });
    ensureAudio(); beep(idx >= 0 ? 420 : 680, 0.05, "triangle", 0.05);
    renderVotePoolGrid(); renderVoteCustomChips(); updateVoteSetupUI();
  }
  function renderVoteCustomChips() {
    if (!voteCustomChips) return;
    voteCustomChips.innerHTML = "";
    voteSel.filter(function (c) { return c.is_custom; }).forEach(function (c) {
      var chip = document.createElement("span");
      chip.className = "cust-chip";
      chip.setAttribute("data-track-skip", "");
      var nm = document.createElement("span"); nm.className = "cc-name"; nm.textContent = c.name; chip.appendChild(nm);
      var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", c.name + " 삭제"); x.textContent = "✕";
      x.addEventListener("click", function () {
        voteSel = voteSel.filter(function (v) { return v.id !== c.id; });
        renderVotePoolGrid(); renderVoteCustomChips(); updateVoteSetupUI();
      });
      chip.appendChild(x);
      voteCustomChips.appendChild(chip);
    });
  }
  function updateVoteSetupUI() {
    if (votePickCount) votePickCount.textContent = "선택 " + voteSel.length + " / " + VOTE_MAX_PICK;
    if (voteCreateHint) {
      if (voteSel.length < VOTE_MIN_PICK) voteCreateHint.textContent = "후보를 " + (VOTE_MIN_PICK - voteSel.length) + "개 더 고르면 투표방을 만들 수 있어요.";
      else voteCreateHint.textContent = "후보 " + voteSel.length + "개 준비 완료! 투표방을 만들 수 있어요.";
    }
    if (votePoolGrid) {
      var kids = votePoolGrid.children;
      for (var i = 0; i < kids.length; i++) {
        var id = kids[i].dataset.id;
        var p = voteSel.some(function (c) { return c.id === id; });
        kids[i].classList.toggle("is-picked", p);
        kids[i].setAttribute("aria-pressed", p ? "true" : "false");
      }
    }
  }
  function addVoteCustom() {
    if (!voteCustomInput) return;
    var raw = (voteCustomInput.value || "").trim();
    if (!raw) { toast("추가할 메뉴 이름을 입력해 주세요."); try { voteCustomInput.focus(); } catch (e) { /* 무시 */ } return; }
    var parts = raw.split(/[,\n]+/).map(function (s) { return s.replace(/\s+/g, " ").trim(); }).filter(Boolean);
    var added = 0;
    for (var i = 0; i < parts.length; i++) {
      var name = parts[i].slice(0, 20).trim();
      if (!name) continue;
      if (voteSel.length >= VOTE_MAX_PICK) { toast("후보는 최대 6개까지 고를 수 있어요."); break; }
      if (voteSel.some(function (c) { return c.name === name; })) continue;
      voteSel.push({ id: "c-" + Math.random().toString(36).slice(2, 10), name: name, is_custom: true });
      added++;
    }
    if (added) {
      voteCustomInput.value = "";
      renderVoteCustomChips(); updateVoteSetupUI();
      toast(added + "개 후보에 추가했어요!");
    } else if (parts.length) toast("이미 후보에 있는 메뉴예요.");
  }
  function randomVotePicks() {
    var cands = mealPool().filter(function (m) { return !S.excluded[m.id]; });
    var pick = shuffle(cands).slice(0, 4);
    voteSel = pick.map(function (m) { return { id: m.id, name: m.name, is_custom: !!m.isCustom }; });
    ensureAudio(); beep(720, 0.06, "triangle", 0.06);
    renderVotePoolGrid(); renderVoteCustomChips(); updateVoteSetupUI();
    toast("🎲 랜덤 4개를 골랐어요!");
  }
  function clearVotePicks() {
    voteSel = [];
    renderVotePoolGrid(); renderVoteCustomChips(); updateVoteSetupUI();
  }
  function createVoteRoom() {
    if (voteSel.length < VOTE_MIN_PICK) { toast("후보를 " + VOTE_MIN_PICK + "개 이상 골라 주세요."); return; }
    if (vote.busy) return;
    var title = ((voteTitleInput && voteTitleInput.value) || "").trim().slice(0, 40) || mealVoteTitle();
    var candidates = voteSel.map(function (c) { return { id: c.id, name: c.name, is_custom: !!c.is_custom }; });
    vote.busy = true;
    if (btnVoteCreate) { btnVoteCreate.disabled = true; btnVoteCreate.classList.add("is-loading"); }
    supaRpc("create_dinner_room", { p_title: title, p_candidates: candidates }).then(function (data) {
      vote.busy = false;
      if (btnVoteCreate) { btnVoteCreate.disabled = false; btnVoteCreate.classList.remove("is-loading"); }
      if (!data || !data.code) throw new Error("no code");
      try { history.replaceState(null, "", "?room=" + data.code); } catch (e) { /* 무시 */ }
      var hc = candidates.some(function (c) { return c.is_custom; });
      toast("투표방이 열렸어요! 코드 " + data.code);
      openRoom(data.code);
      vote.trackedStart = true;
      track("start", null, { mode: "vote", has_custom: hc, meal: S.meal });
    }).catch(function () {
      vote.busy = false;
      if (btnVoteCreate) { btnVoteCreate.disabled = false; btnVoteCreate.classList.remove("is-loading"); }
      toast("투표방을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    });
  }
  function resetVoteSetup() {
    stopVotePolling();
    vote.code = null; vote.room = null; vote.status = "idle"; vote.myVotes = []; vote.trackedStart = false;
    voteSel = []; voteCandSig = "";
    if (voteTitleInput) voteTitleInput.value = "";
    if (voteCustomInput) voteCustomInput.value = "";
    if (voteShareNote) voteShareNote.textContent = "";
    try { history.replaceState(null, "", location.pathname); } catch (e) { /* 무시 */ }
    showVoteView("setup");
    renderVotePoolGrid(); renderVoteCustomChips(); updateVoteSetupUI();
  }

  function copyVoteLink() {
    var url = voteLink();
    function ok() {
      track("share", "copy", trackMeta("vote"));
      if (voteShareNote) voteShareNote.textContent = "투표 링크가 복사됐어요!";
      toast("투표 링크가 복사됐어요!");
    }
    function fallback() {
      try {
        var ta = document.createElement("textarea"); ta.value = url; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
        ok();
      } catch (e) { toast("복사가 안 됐어요. 주소창의 링크를 복사해 주세요."); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok).catch(fallback);
    else fallback();
  }
  function voteKakaoPayload() {
    var r = vote.room; if (!r) return null;
    var url = voteLink();
    var link = { mobileWebUrl: url, webUrl: url };
    var names = r.candidates.map(function (c) { return c.name; }).join(" · ");
    var mealWord = mealNoun();
    return {
      objectType: "feed",
      content: {
        title: "🗳️ 오늘 " + mealWord + " 뭐 먹지? 투표 열렸어요!",
        description: "후보: " + names,
        imageUrl: KAKAO_IMAGE,
        imageWidth: 800,
        imageHeight: 800,
        link: link
      },
      buttons: [{ title: "투표하러 가기", link: link }]
    };
  }
  function shareVoteKakao() {
    if (!vote.room) return;
    initKakao();
    if (!window.Kakao || !window.Kakao.Share || typeof window.Kakao.Share.sendDefault !== "function") {
      if (voteShareNote) voteShareNote.textContent = "카카오톡 SDK를 불러오지 못해 링크를 복사했어요.";
      return;
    }
    try {
      window.Kakao.Share.sendDefault(voteKakaoPayload());
      track("share", "kakao", trackMeta("vote"));
      if (voteShareNote) voteShareNote.textContent = "카카오톡으로 투표를 보낼 준비가 됐어요!";
    } catch (e) {
      if (voteShareNote) voteShareNote.textContent = "카카오톡 공유가 막혀 링크를 복사했어요.";
      copyVoteLink();
    }
  }
  function setRouletteCandidate(c) {
    if (!c) return;
    vrrName.textContent = c.name;
    var m = findMenu(c.id);
    if (c.is_custom || !m) {
      vrrImg.hidden = true; vrrImg.removeAttribute("src");
      vrrCustom.hidden = false; vrrCustomName.textContent = c.name;
    } else {
      vrrCustom.hidden = true; vrrImg.hidden = false;
      if (vrrImg.getAttribute("src") !== m.img) vrrImg.src = m.img;
      vrrImg.alt = c.name + " 사진";
    }
  }
  function finishTiebreak(target) {
    vrrWindow.classList.remove("is-spin");
    vrrWindow.classList.add("is-win");
    setRouletteCandidate(target);
    ensureAudio(); chime(); confettiBurst(); vibrate([30, 60, 30]);
    supaRpc("set_dinner_tie_winner", { p_code: vote.code, p_winner_id: target.id }).then(function (data) {
      return (data && data.tie_winner_id) || target.id;
    }).catch(function () {
      return target.id;
    }).then(function (wid) {
      setTimeout(function () {
        vrRoulette.hidden = true;
        vote.spinning = false;
        if (vote.room) vote.room.tie_winner_id = wid;
        renderRoom();
        var wc = target;
        if (vote.room && wid !== target.id) vote.room.candidates.forEach(function (c) { if (c.id === wid) wc = c; });
        track("result", wc.is_custom ? "custom" : wc.id, trackMeta("vote"));
        toast("🎉 최종 결정: " + wc.name + "!");
        loadRoom(false);
      }, 850);
    });
  }
  function spinTiebreak() {
    var r = vote.room; if (!r || vote.spinning || r.tie_winner_id) return;
    var tops = tiedTopCandidates();
    var pool = tops.length >= 2 ? tops : r.candidates.slice();
    if (!pool.length) return;
    vote.spinning = true;
    updateVoteTieUI();
    ensureAudio();
    var target = pool[Math.floor(rnd() * pool.length)];
    vrrLabel.textContent = tops.length >= 2 ? "🎰 동점 후보 중에서…" : "🎰 후보 중에서…";
    vrrWindow.classList.remove("is-win", "is-spin");
    vrRoulette.hidden = false;
    setRouletteCandidate(pool[0]);
    void vrrWindow.offsetWidth;
    vrrWindow.classList.add("is-spin");
    var fast = setInterval(function () {
      setRouletteCandidate(pool[Math.floor(rnd() * pool.length)]);
      beep(460 + Math.floor(rnd() * 220), 0.05, "triangle", 0.05);
    }, 80);
    setTimeout(function () {
      clearInterval(fast);
      var SLOW = [110, 140, 180, 230, 300, 390, 500];
      var i = 0;
      function step() {
        if (i >= SLOW.length) { finishTiebreak(target); return; }
        setRouletteCandidate(i === SLOW.length - 1 ? target : pool[Math.floor(rnd() * pool.length)]);
        beep(520 + i * 50, 0.06, "triangle", 0.06);
        var w = SLOW[i]; i++;
        setTimeout(step, w);
      }
      step();
    }, 1200);
  }

  /* ── 초기화 ─────────────────────────────────────────────────────── */
  function init() {
    updateMuteUI();
    updateWeatherUI();
    try {
      var mo = sessionStorage.getItem(MEAL_KEY);
      if (mo === "lunch" || mo === "dinner" || mo === "all") S.mealOverride = mo;
    } catch (e) { /* 계속 */ }
    S.meal = S.mealOverride || autoMeal();
    updateMealUI();
    renderMenuGrid();
    renderCustomChips();
    updateCounts();
    loadTop5(true);

    tabSpin.addEventListener("click", function () { setTab("spin"); });
    tabWorldcup.addEventListener("click", function () { setTab("worldcup"); });

    if (wbChips) wbChips.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".wb-chip") : null;
      if (!t) return;
      var w = t.getAttribute("data-weather") || "none";
      setWeather(w === S.weather ? "none" : w);
    });
    if (btnWcUndo) btnWcUndo.addEventListener("click", undoWcPick);

    btnMain.addEventListener("click", function () {
      if (S.spin === "loading" || S.spin === "idle") startSpin();
      else if (S.spin === "spinning") stopSpin();
    });

    btnWcStart.addEventListener("click", startWorldCup);
    wcCardA.addEventListener("click", function () { pickSide("A"); });
    wcCardB.addEventListener("click", function () { pickSide("B"); });
    btnWcQuit.addEventListener("click", showWcStart);
    if (btnWcBack) btnWcBack.addEventListener("click", showWcStart);   // v=20261225-wcstack: 미니 바 '← 돌아가기' = 기존 '처음부터 다시'
    btnBackSetup.addEventListener("click", showWcStart);

    btnCustomAdd.addEventListener("click", addCustomFromInput);
    customInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); addCustomFromInput(); }
    });

    btnRetry.addEventListener("click", onRetry);
    btnKakao.addEventListener("click", shareKakao);
    btnCopy.addEventListener("click", copyLink);
    btnMap.addEventListener("click", onMapClick);
    chkExclude.addEventListener("change", onChkExclude);
    btnResetExcl.addEventListener("click", clearExclusions);
    btnClearExcl.addEventListener("click", clearExclusions);
    btnMute.addEventListener("click", toggleMute);
    window.addEventListener("load", initKakao);

    if (mealChips) mealChips.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".meal-chip") : null;
      if (!t) return;
      setMeal(t.getAttribute("data-meal") || "dinner", true);
    });
    if (tabVote) tabVote.addEventListener("click", function () { setTab("vote"); });
    if (vrCands) vrCands.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-cid]") : null;
      if (!t) return;
      onVoteCandidate(t.getAttribute("data-cid"));
    });
    if (btnVoteRandom) btnVoteRandom.addEventListener("click", randomVotePicks);
    if (btnVoteClear) btnVoteClear.addEventListener("click", clearVotePicks);
    if (btnVoteCustomAdd) btnVoteCustomAdd.addEventListener("click", addVoteCustom);
    if (voteCustomInput) voteCustomInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); addVoteCustom(); }
    });
    if (btnVoteCreate) btnVoteCreate.addEventListener("click", createVoteRoom);
    if (btnVoteRefresh) btnVoteRefresh.addEventListener("click", function () {
      if (vote.pollBusy) return;
      toast("🔄 새로고침!");
      loadRoom(false);
    });
    if (btnVoteTiebreak) btnVoteTiebreak.addEventListener("click", spinTiebreak);
    if (btnVoteKakao) btnVoteKakao.addEventListener("click", shareVoteKakao);
    if (btnVoteCopy) btnVoteCopy.addEventListener("click", copyVoteLink);
    if (btnVoteNew) btnVoteNew.addEventListener("click", resetVoteSetup);
    if (btnVoteMissingNew) btnVoteMissingNew.addEventListener("click", resetVoteSetup);
    if (vrFinalMap) vrFinalMap.addEventListener("click", function () {
      var wid = vrFinalMap.getAttribute("data-vote-winner") || "";
      var wc = null;
      if (vote.room) vote.room.candidates.forEach(function (c) { if (c.id === wid) wc = c; });
      track("click", "naver_map_" + (wc && wc.is_custom ? "custom" : wid), trackMeta("vote"));
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && S.tab === "vote" && vote.code && vote.status === "ready" && !vote.busy && !vote.pollBusy) loadRoom(false);
    });

    preload();
    initKakao();

    var urlRoom = roomFromUrl();
    if (urlRoom) openRoom(urlRoom);
  }

  /* ── 검증용 훅 (읽기 전용) ─────────────────────────────────────── */
  window.__dinnerState = function () {
    return {
      tab: S.tab,
      spin: S.spin,
      spinResult: S.spinResult ? { id: S.spinResult.id, name: S.spinResult.name, isCustom: !!S.spinResult.isCustom } : null,
      result: S.result ? { id: S.result.id, name: S.result.name, isCustom: !!S.result.isCustom } : null,
      resultMode: S.resultMode,
      poolCount: pool().length,
      spinPoolIds: spinPool().map(function (m) { return m.id; }),
      loadedCount: S.loadCount,
      excludedCount: excludedCount(),
      excludedIds: Object.keys(S.excluded).filter(function (k) { return S.excluded[k]; }),
      customCount: S.custom.length,
      customNames: S.custom.map(function (m) { return m.name; }),
      weather: S.weather,
      month: S.month,
      seasonalIds: seasonalIds(),
      meal: S.meal,
      mealOverride: S.mealOverride,
      mealCount: mealPool().length,
      mealIds: mealPool().map(function (m) { return m.id; }),
      tagline: tagline ? tagline.textContent : "",
      mdCount: mdCount ? mdCount.textContent : "",
      voterId: voterId(),
      vote: {
        code: vote.code, status: vote.status, view: vote.lastView,
        sel: voteSel.map(function (c) { return { id: c.id, name: c.name, is_custom: !!c.is_custom }; }),
        busy: vote.busy, spinning: vote.spinning,
        tiebreakText: btnVoteTiebreak ? btnVoteTiebreak.textContent : "",
        tiebreakDisabled: btnVoteTiebreak ? btnVoteTiebreak.disabled : true,
        finalHidden: vrFinal ? vrFinal.hidden : true,
        finalLine: vrFinalLine ? vrFinalLine.textContent : "",
        mapText: vrFinalMap ? vrFinalMap.textContent : "",
        room: vote.room ? {
          code: vote.room.code, title: vote.room.title, candidates: vote.room.candidates,
          counts: vote.room.counts, total_votes: vote.room.total_votes, total_voters: vote.room.total_voters,
          tie_winner_id: vote.room.tie_winner_id, my_votes: vote.myVotes, expires_at: vote.room.expires_at
        } : null
      },
      undoHidden: btnWcUndo ? btnWcUndo.hidden : true,
      undoDisabled: btnWcUndo ? btnWcUndo.disabled : true,
      bodyWc: document.body.getAttribute("data-wc"),
      top5: { status: top5.status, total: top5.total, rows: top5.rows, error: top5.error },
      wc: S.wc ? {
        size: S.wc.size,
        roundLabel: wcRoundLabel.textContent,
        roundPlayers: S.wc.roundPlayers.length,
        pairIdx: S.wc.pairIdx,
        pairs: S.wc.pairs.length,
        played: S.wc.played,
        total: S.wc.total,
        hasCustom: !!S.wc.hasCustom,
        customCount: S.wc.customCount,
        historyLen: S.wc.history ? S.wc.history.length : 0,
        players: S.wc.roundPlayers.map(function (m) { return m.id; }),
        pair: S.wcPair ? [S.wcPair[0].id, S.wcPair[1].id] : null
      } : null,
      wcChampion: S.wcChampion ? { id: S.wcChampion.id, name: S.wcChampion.name, isCustom: !!S.wcChampion.isCustom } : null,
      wcArenaHidden: wcArena.hidden,
      wcStartHidden: wcStart.hidden,
      winnerHidden: winnerSection.hidden,
      title: winnerTitle.textContent
    };
  };
  window.__dinnerKakaoPayload = function (menu, mode) {
    return kakaoPayload(menu || S.result, mode || S.resultMode);
  };
  window.__dinnerTrackMeta = trackMeta;
  window.__dinnerProbe = {
    weight: menuWeight,
    pick: weightedPick,
    sample: weightedSample,
    seasonalIds: seasonalIds,
    baseIds: function () { return BASE.map(function (m) { return m.id; }); }
  };
  window.__dinnerRefreshTop5 = function () { top5.fetchedAt = 0; loadTop5(true); };
  window.__dinnerVoteKakaoPayload = voteKakaoPayload;
  window.__dinnerVoteLink = voteLink;
  window.__dinnerSetMeal = setMeal;
  window.__dinnerAutoMeal = autoMeal;
  window.__dinnerKstHour = kstHour;
  window.__dinnerVoteRpc = supaRpc;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
