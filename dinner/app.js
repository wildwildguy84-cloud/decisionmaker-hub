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
  var btnWcQuit = $("btnWcQuit");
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

  /* ── 데이터 ─────────────────────────────────────────────────────── */
  var BASE = (DATA.menus || []).map(function (m) {
    return { id: m.id, name: m.name, quote: m.quote, img: m.img, isCustom: false };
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
  function pool() { return allMenus().filter(function (m) { return !S.excluded[m.id]; }); }
  function spinPool() {
    var p = pool();
    var lp = p.filter(isLoaded);
    return lp.length ? lp : p;
  }
  function activeCustom() { return S.custom.filter(function (m) { return !S.excluded[m.id]; }); }
  function availBase() { return BASE.filter(function (m) { return !S.excluded[m.id]; }); }
  function excludedCount() { return Object.keys(S.excluded).filter(function (k) { return S.excluded[k]; }).length; }
  function hasCustomActive() { return activeCustom().length > 0; }
  function resultKeyOf(menu) { return menu && menu.isCustom ? "custom" : (menu ? menu.id : null); }
  function trackMeta(mode) {
    var hc;
    if (mode === "worldcup") hc = S.wc ? !!S.wc.hasCustom : hasCustomActive();
    else hc = hasCustomActive();
    return { mode: mode, has_custom: hc };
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
    if (tab !== "spin" && tab !== "worldcup") tab = "spin";
    S.tab = tab;
    document.body.dataset.tab = tab;
    var isSpin = tab === "spin";
    tabSpin.classList.toggle("is-active", isSpin);
    tabWorldcup.classList.toggle("is-active", !isSpin);
    tabSpin.setAttribute("aria-selected", isSpin ? "true" : "false");
    tabWorldcup.setAttribute("aria-selected", !isSpin ? "true" : "false");
    panelSpin.hidden = !isSpin;
    panelWorldcup.hidden = isSpin;

    if (isSpin) {
      if (S.spin === "revealed" && S.spinResult) showWinner(S.spinResult, "spin");
      else hideWinner();
    } else {
      if (S.wc) { hideWinner(); }                       // 토너먼트 진행 중
      else if (S.wcChampion) showWinner(S.wcChampion, "worldcup");
      else hideWinner();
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
    winnerTitle.appendChild(document.createTextNode(mode === "worldcup" ? "🏆 오늘 저녁 우승: " : "🎉 짠! 오늘 저녁은 "));
    var b = document.createElement("b"); b.textContent = menu.name; winnerTitle.appendChild(b);
    winnerTitle.appendChild(document.createTextNode("!"));
    if (winnerSeason) {
      winnerSeason.hidden = !isSeasonalId(menu.id);
      winnerSeason.textContent = "🌱 " + S.month + "월 제철 메뉴";
    }
    winnerQuote.textContent = menu.quote;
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
    document.body.dataset.wc = "champion";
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
    document.body.dataset.wc = "idle";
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
      S.custom.push({ id: "custom_" + S.customSeq, name: name, quote: "직접 고른 메뉴는 못 참죠. 오늘 저녁은 " + name + "!", img: null, isCustom: true });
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
    allMenus().forEach(function (m) {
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
      else cbSub.innerHTML = "64가지 중 무작위 32개가 매번 새로 뽑혀요. 내 메뉴를 추가하면 같은 수만큼 기존 메뉴가 빠지고 <b>32강</b>은 그대로!";
    } else {
      wcCount.textContent = "메뉴가 부족해요 · 최소 2개 필요";
      cbSub.textContent = "아래 메뉴 목록에서 제외를 풀거나 내 메뉴를 추가해 주세요.";
    }
    var total = allMenus().length;
    mdCount.textContent = (total - excludedCount()) + " / " + total;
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
    var title = (mode === "worldcup" ? "아무거나 32강 우승: " : "아무거나 당첨: ") + menu.name + "!";
    return {
      objectType: "feed",
      content: {
        title: title,
        description: menu.quote + " 아무거나 말고, 직접 돌려 보세요!",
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

  /* ── 초기화 ─────────────────────────────────────────────────────── */
  function init() {
    updateMuteUI();
    updateWeatherUI();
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

    preload();
    initKakao();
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
      undoHidden: btnWcUndo ? btnWcUndo.hidden : true,
      undoDisabled: btnWcUndo ? btnWcUndo.disabled : true,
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

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
