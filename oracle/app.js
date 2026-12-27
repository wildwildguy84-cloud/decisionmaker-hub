/* ────────────────────────────────────────────────────────────────────────
   신비 오라클 45 — 화면·카드 선택·3D 공개·해석·공유 (v=20261227-1)
   100% 브라우저 안에서만 동작합니다. 입력 칸도, 회원 정보도 없습니다.
   브라우저 저장(localStorage): 연속 출석 · 오늘 뽑은 카드(번호) · 심층 해석 횟수/로컬 캐시/익명 id.
   서버로 보내는 것: ✦ 심층 3장 조합 해석을 열 때 카드 번호 3개 + 기간 + 주제 (+ 익명 랜덤 X-Client-Id) 뿐.
   이름·생년월일·이메일 등 개인정보는 보내지도 저장하지도 않습니다.
   익명 통계(game_events · game_id oracle_45): start · result · share · retry · deep_open_click · deep_open_ok · deep_open_fail.
   (?notrack · dm_track_off · 봇은 기록하지 않음)
   ──────────────────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var D = window.ORACLE_DATA;
  var SHARE_URL = "https://decisionmaker.kr/oracle/";
  var CARD_COUNT = 12;
  var PICK_COUNT = 3;
  var CACHE_V = "20261225-1";

  function $(id) { return document.getElementById(id); }

  var BYID = {};
  var PERIODS = {};
  var TOPICS = {};
  D.cards.forEach(function (c) { BYID[c.id] = c; });
  D.periods.forEach(function (p) { PERIODS[p.key] = p; });
  D.topics.forEach(function (t) { TOPICS[t.key] = t; });
  var POSITIONS = D.positions;
  var ORDINAL = ["첫 번째", "두 번째", "세 번째"];

  /* ── 익명 트래킹 (saju·site-track.js 와 같은 Supabase 표·anon 키) ─────
     POST /rest/v1/game_events · game_id = oracle_45
     보내는 것: game_id · 익명 세션 id · event_type · result_key(공유 채널) · meta(period·topic)
     절대 넣지 않는 것: 이름·연락처·기기 정보 등 어떤 개인정보도 */
  var TRACK_URL = "https://bszikuqbrelwjmwcpkgd.supabase.co/rest/v1/game_events";
  var TRACK_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzemlrdXFicmVsd2ptd2Nwa2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTc0MDYsImV4cCI6MjExMTg5MzQwNn0.ng1OTlHEHbM9tDNJp3mkXK6qupdC8J3cjzs4gjrTtuA";
  var TRACK_GAME = "oracle_45";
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

  /* eventType: start | result | share | retry
     resultKey: share → kakao|link|card|copy · 그 외 null
     meta: { period, topic } */
  function track(eventType, resultKey, meta) {
    if (trackSkip()) return;
    try {
      var m = meta && typeof meta === "object" ? meta : {};
      if (!m.ts) m.ts = nowIso();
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

  /* 공유 카드 QR — "https://decisionmaker.kr/oracle/"
     segno version 3 · ECC M · byte mode 정적 행렬(29×29). 다시 만들 때:
     python3 -c "import segno; q=segno.make('https://decisionmaker.kr/oracle/', version=3, error='m', mode='byte', boost_error=False); [print('\"'+''.join('1' if c else '0' for c in r)+'\",') for r in q.matrix]" */
  var QR_MATRIX = [
    "11111110000111110010001111111",
    "10000010101000010110001000001",
    "10111010100010101001101011101",
    "10111010100010110101101011101",
    "10111010000101110001001011101",
    "10000010010101101110001000001",
    "11111110101010101010101111111",
    "00000000111011000011000000000",
    "10000010100010110110111001110",
    "10111100101010100111010110110",
    "00111111000000000100110110000",
    "00011001010110111000111001000",
    "11001011111001101001101100001",
    "10111001000111100111101110011",
    "01001011101001110100111101100",
    "10010000001001101001111010101",
    "11110110100100110101000001100",
    "10011000010110000001101110111",
    "11010011011111110011000011001",
    "10101001110010111010011110000",
    "10111110110010000100111110111",
    "00000000100111011010100011000",
    "11111110001101111011101011100",
    "10000010010011001001100010000",
    "10111010010101011001111111011",
    "10111010010101011011010001101",
    "10111010010100110111111111110",
    "10000010011110100000010011101",
    "11111110101110100101011110100"
  ];

  /* ── 날짜·시드 유틸 ────────────────────────────────────────────────── */
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function nowParts() { var d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; }
  function dateKey(period) {
    var p = nowParts();
    if (period === "month") return p.y + "-" + pad2(p.m);
    if (period === "year") return String(p.y);
    return p.y + "-" + pad2(p.m) + "-" + pad2(p.d);
  }
  function todayKey() { return dateKey("today"); }
  function dateLabel(period) {
    var p = nowParts();
    if (period === "month") return p.y + "년 " + p.m + "월";
    if (period === "year") return p.y + "년";
    return p.y + "년 " + p.m + "월 " + p.d + "일";
  }
  function shiftDay(key, delta) {
    var a = key.split("-");
    var d = new Date(+a[0], +a[1] - 1, +a[2]);
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function withJosa(word, afterConsonant, afterVowel) {
    var ch = word.charCodeAt(word.length - 1);
    var hasBatchim = (ch >= 0xAC00 && ch <= 0xD7A3) ? ((ch - 0xAC00) % 28 > 0) : false;
    return word + (hasBatchim ? afterConsonant : afterVowel);
  }

  /* ── 상태 ─────────────────────────────────────────────────────────── */
  var state = {
    period: "today",
    topic: "all",
    attempt: 0,
    deck: [],
    picks: [],
    res: null
  };

  /* ── localStorage (연속 출석 · 오늘 뽑은 카드) ──────────────────────── */
  var STREAK_KEY = "oracle45_streak_v1";
  var LAST_KEY = "oracle45_last_v1";
  function readStore(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function writeStore(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경은 조용히 넘어감 */ } }

  function renderStreakBadge() {
    var rec = readStore(STREAK_KEY);
    var t = todayKey(), y = shiftDay(t, -1);
    var el = $("streakBadge"), tx = $("streakText");
    el.classList.remove("is-new");
    if (rec && rec.last === t) {
      tx.textContent = "연속 " + (rec.count || 1) + "일째 — 오늘의 카드를 열어 보세요";
    } else if (rec && rec.last === y) {
      tx.textContent = "어제까지 연속 " + (rec.count || 1) + "일 · 오늘 이으면 " + ((rec.count || 1) + 1) + "일째";
    } else {
      tx.textContent = "오늘 첫 발걸음 — 첫 카드를 열어 보세요";
      el.classList.add("is-new");
    }
  }
  function touchStreak() {
    var rec = readStore(STREAK_KEY);
    var t = todayKey(), y = shiftDay(t, -1);
    if (!rec || !rec.last) { rec = { last: t, count: 1 }; }
    else if (rec.last === t) { rec.count = rec.count || 1; }
    else if (rec.last === y) { rec.count = (rec.count || 0) + 1; rec.last = t; }
    else { rec = { last: t, count: 1 }; }
    writeStore(STREAK_KEY, rec);
    renderStreakBadge();
    return rec;
  }
  function renderResumeButton() {
    var last = readStore(LAST_KEY);
    var ok = !!(last && last.date === todayKey() && last.picks && last.picks.length === PICK_COUNT && PERIODS[last.period] && TOPICS[last.topic]);
    $("btnResume").hidden = !ok;
  }

  /* ── 화면 전환 ────────────────────────────────────────────────────── */
  function show(which) {
    ["start", "pick", "reveal", "result"].forEach(function (k) {
      var el = $({ start: "startScreen", pick: "pickScreen", reveal: "revealScreen", result: "resultScreen" }[k]);
      el.hidden = (k !== which);
    });
    document.body.dataset.view = which;
    window.scrollTo(0, 0);
  }

  /* ── 시작 화면: 기간·주제 ───────────────────────────────────────────── */
  function syncChoiceUI() {
    document.querySelectorAll(".seg-btn").forEach(function (b) {
      b.setAttribute("aria-checked", String(b.dataset.period === state.period));
    });
    document.querySelectorAll(".chip").forEach(function (b) {
      b.setAttribute("aria-checked", String(b.dataset.topic === state.topic));
    });
  }
  document.querySelectorAll(".seg-btn").forEach(function (b) {
    b.addEventListener("click", function () { state.period = b.dataset.period; syncChoiceUI(); });
  });
  document.querySelectorAll(".chip").forEach(function (b) {
    b.addEventListener("click", function () { state.topic = b.dataset.topic; syncChoiceUI(); });
  });

  /* ── 덱(뒤집힌 12장) ──────────────────────────────────────────────── */
  function dealDeck() {
    var seed = hashStr(dateKey(state.period) + "|" + state.period + "|" + state.topic + "|" + state.attempt + "|oracle45");
    var rng = mulberry32(seed);
    var ids = D.cards.map(function (c) { return c.id; });
    for (var i = ids.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = ids[i]; ids[i] = ids[j]; ids[j] = t;
    }
    state.deck = ids.slice(0, CARD_COUNT);
    state.picks = [];
    renderDeck();
    syncPickUI();
  }

  function renderDeck() {
    var deck = $("deck");
    deck.innerHTML = "";
    state.deck.forEach(function (cid) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "deck-card";
      b.dataset.cid = String(cid);
      b.setAttribute("aria-label", "뒤집힌 카드");
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<img src="card-back.webp?v=' + CACHE_V + '" alt="" width="480" height="720" loading="lazy" decoding="async">' +
        '<span class="deck-badge" aria-hidden="true"></span>';
      b.addEventListener("click", function () { onDeckCard(cid); });
      deck.appendChild(b);
    });
  }

  function onDeckCard(cid) {
    if (state.picks.indexOf(cid) >= 0) return;
    if (state.picks.length >= PICK_COUNT) return;
    state.picks.push(cid);
    syncPickUI();
  }

  function onSlotClick(idx) {
    if (idx < state.picks.length) {
      state.picks.splice(idx, 1);
      syncPickUI();
    }
  }

  function syncPickUI() {
    document.querySelectorAll(".deck-card").forEach(function (b) {
      var cid = Number(b.dataset.cid);
      var order = state.picks.indexOf(cid);
      var picked = order >= 0;
      b.classList.toggle("picked", picked);
      b.setAttribute("aria-pressed", String(picked));
      var badge = b.querySelector(".deck-badge");
      if (badge) badge.textContent = picked ? String(order + 1) : "";
      b.setAttribute("aria-label", picked ? "고른 카드 " + (order + 1) + "번째" : "뒤집힌 카드");
    });
    var slotEls = document.querySelectorAll("#slots .slot");
    slotEls.forEach(function (slotEl, i) {
      var box = slotEl.querySelector(".slot-box");
      var pos = POSITIONS[i];
      var has = i < state.picks.length;
      slotEl.classList.toggle("filled", has);
      if (has) {
        box.innerHTML = '<img src="card-back.webp?v=' + CACHE_V + '" alt="" width="480" height="720"><span class="slot-badge" aria-hidden="true">' + (i + 1) + "</span>";
        slotEl.setAttribute("aria-label", pos.label + " 자리 — " + (i + 1) + "번째 고른 카드 (눌러서 빼기)");
      } else {
        box.innerHTML = '<span class="slot-empty" aria-hidden="true">' + (i + 1) + "</span>";
        slotEl.setAttribute("aria-label", pos.label + " 자리 — 비어 있음");
      }
    });
    $("pickCount").textContent = state.picks.length + " / " + PICK_COUNT;
    $("btnReveal").disabled = state.picks.length !== PICK_COUNT;
    $("pickPeriodPill").textContent = PERIODS[state.period].label;
    $("pickTopicPill").textContent = TOPICS[state.topic].label;
  }

  /* ── 시작·섞기·공개 버튼 ──────────────────────────────────────────── */
  $("btnStart").addEventListener("click", function () {
    touchStreak();
    state.attempt = 0;
    track("start", null, { period: state.period, topic: state.topic });
    dealDeck();
    show("pick");
  });
  $("btnShuffle").addEventListener("click", function () {
    state.attempt += 1;
    dealDeck();
  });
  $("btnReveal").addEventListener("click", function () {
    if (state.picks.length === PICK_COUNT) startReveal();
  });
  document.querySelectorAll("#slots .slot").forEach(function (slotEl) {
    slotEl.addEventListener("click", function () { onSlotClick(Number(slotEl.dataset.slot)); });
  });

  /* ── 3D 공개 ──────────────────────────────────────────────────────── */
  var timers = [];
  function addTimer(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function startReveal() {
    clearTimers();
    show("reveal");
    var stage = $("revealStage");
    stage.innerHTML = "";
    var picks = state.picks.slice();
    var cards = [];
    picks.forEach(function (cid) {
      var c = BYID[cid];
      var flip = document.createElement("div");
      flip.className = "flip";
      flip.innerHTML =
        '<div class="flip-inner">' +
          '<div class="face back"><img src="card-back.webp?v=' + CACHE_V + '" alt="" width="480" height="720"></div>' +
          '<div class="face front">' +
            '<img class="card-img" src="' + c.img + '?v=' + CACHE_V + '" alt="' + pad2(c.id) + " " + c.name + '" width="480" height="720" decoding="async">' +
            '<div class="ribbon"><span class="ribbon-text">' + pad2(c.id) + " · " + c.name + "</span></div>" +
          "</div>" +
        "</div>";
      stage.appendChild(flip);
      cards.push(flip);
      var pre = new Image(); pre.src = c.img + "?v=" + CACHE_V;
    });
    var dots = document.querySelectorAll(".reveal-dots i");
    dots.forEach(function (d) { d.classList.remove("on"); });

    var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var gap = reduce ? 160 : 430;       /* 카드가 나타나고 뒤집히기까지 */
    var hold = reduce ? 260 : 1350;     /* 뒤집힌 카드를 바라보는 시간 */
    var first = reduce ? 80 : 520;

    var t = first;
    picks.forEach(function (cid, idx) {
      addTimer(function () {
        dots.forEach(function (d, i) { d.classList.toggle("on", i === idx); });
        var p = POSITIONS[idx];
        $("revealStep").innerHTML = ORDINAL[idx] + " 카드 · <b>" + p.label + "</b>";
        $("revealSub").textContent = p.sub;
        cards.forEach(function (el, i) {
          el.classList.toggle("show", i === idx);
        });
        cards[idx].classList.remove("flipped");
        addTimer(function () {
          cards[idx].classList.add("flipped");
          fitRibbons(cards[idx]);
        }, gap);
      }, t);
      t += gap + hold;
    });
    addTimer(function () { finishReveal(); }, t + (reduce ? 240 : 720));
  }

  function finishReveal() {
    state.res = computeResult(state.picks, state.period, state.topic);
    renderResult();
    show("result");
    $("resTitle").focus({ preventScroll: true });
    writeStore(LAST_KEY, { date: todayKey(), period: state.period, topic: state.topic, picks: state.picks.slice() });
    renderResumeButton();
    track("result", null, { period: state.period, topic: state.topic });
    renderShareCard();
  }

  /* ── 결과 계산 ────────────────────────────────────────────────────── */
  function computeResult(picks, period, topic) {
    var cards = picks.map(function (id) { return BYID[id]; });
    var sorted = picks.slice().sort(function (a, b) { return a - b; }).join(",");
    var rng = mulberry32(hashStr(dateKey(period) + "|" + period + "|" + topic + "|luck|" + sorted));
    var arr = picks.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    var luck = arr.slice(0, 2).sort(function (a, b) { return a - b; });
    return { cards: cards, luck: luck, period: period, topic: topic };
  }

  function renderResult() {
    var r = state.res;
    var pObj = PERIODS[r.period], tObj = TOPICS[r.topic];
    var c1 = r.cards[0], c2 = r.cards[1], c3 = r.cards[2];

    $("resEyebrow").textContent = pObj.label + " · " + dateLabel(r.period);
    $("resTitle").textContent = pObj.label + "의 오라클";
    $("resPeriodPill").textContent = pObj.label;
    $("resTopicPill").textContent = tObj.label;
    $("luckLabel").innerHTML = '<span class="luck-star" aria-hidden="true">✦</span> ' + escHtml(pObj.luck);
    $("luckA").textContent = pad2(r.luck[0]);
    $("luckB").textContent = pad2(r.luck[1]);

    $("spread").innerHTML = r.cards.map(function (c, i) {
      var pos = POSITIONS[i];
      return '<figure class="spread-card">' +
        '<div class="card-frame">' +
          '<img class="card-img" src="' + c.img + '?v=' + CACHE_V + '" alt="' + pad2(c.id) + " " + c.name + '" width="480" height="720" decoding="async">' +
          '<div class="ribbon"><span class="ribbon-text">' + pad2(c.id) + " · " + c.name + "</span></div>" +
        "</div>" +
        '<figcaption><span class="pos">' + pos.label + '</span><span class="pos-sub">' + pos.sub + "</span></figcaption>" +
        "</figure>";
    }).join("");

    var html = "";
    r.cards.forEach(function (c, i) {
      var pos = POSITIONS[i];
      html += '<article class="read-block">' +
        '<p class="read-pos"><span class="pos-chip">' + pos.label + '</span><span class="pos-sub">' + pos.sub + "</span></p>" +
        '<h3 class="read-name"><span class="read-num">' + pad2(c.id) + '</span><span class="read-name-txt">' + c.name + "</span></h3>" +
        '<p class="read-text">' + c.period[r.period] + "</p>" +
        "</article>";
    });
    var tLabel = r.topic === "all" ? "전체 흐름에 한마디" : tObj.label + "에 한마디";
    html += '<article class="read-topic">' +
      '<p class="t-label"><span aria-hidden="true">✦</span> ' + tLabel + "</p>" +
      '<p class="t-text">' + c2.topic[r.topic] + "</p>" +
      '<p class="t-text">' + c3.topic[r.topic] + "</p>" +
      "</article>";
    /* 옛 '한 줄 정리'(닫는 괄호 「」 누락 버그가 있던 자리)는 아래 ✦ 심층 3장 조합 해석 잠금 카드가 대신한다 */
    $("reading").innerHTML = html;

    $("shareNote").textContent = "";
    requestAnimationFrame(function () { fitRibbons(); });
    deepResetFor(r);
  }

  /* ── 금박 필기체 리본: 글자 크기 자동 맞춤 ──────────────────────────── */
  var mctx = null;
  function measureBrush(str, fs) {
    if (!mctx) mctx = document.createElement("canvas").getContext("2d");
    mctx.font = fs + 'px "Nanum Brush Script", "Nanum Pen Script", cursive';
    return mctx.measureText(str).width;
  }
  function fitRibbon(rib) {
    var txt = rib.querySelector(".ribbon-text");
    if (!txt) return;
    var rh = rib.clientHeight;
    if (!rh) return;
    var rw = rib.clientWidth;
    var pad = Math.ceil(rw * 0.024) + 4;
    var avail = Math.max(20, rw - pad * 2);
    var fs = Math.max(9, Math.floor(rh * 0.68));
    var guard = 0;
    while (measureBrush(txt.textContent, fs) > avail && fs > 8 && guard < 120) { fs -= 0.5; guard++; }
    txt.style.fontSize = fs + "px";
    txt.dataset.fs = String(fs);
  }
  function fitRibbons(root) {
    (root || document).querySelectorAll(".ribbon").forEach(fitRibbon);
  }
  var resizeT = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () { fitRibbons(); }, 120);
  });

  /* ── 공유: 문구 · 카카오 · 링크 · 복사 ─────────────────────────────── */
  function setNote(msg) { var el = $("shareNote"); if (el) el.textContent = msg || ""; }
  function shareText() {
    var r = state.res, pObj = PERIODS[r.period];
    return "신비 오라클 45 — " + pObj.label + "의 카드: " + r.cards[0].name + " · " + r.cards[1].name + " · " + r.cards[2].name;
  }

  /* 인앱 WebView(피클 앱 · 앱인토스 · 카카오톡·네이버·인스타·라인 인앱 브라우저 · 안드로이드 wv) 판별.
     이 환경에서는 <a download> 가 조용히 막히는 경우가 많아 파일 공유 시트·미리보기 저장 안내를 함께 쓴다. */
  function isToss() { try { return !!window.__TOSS_MINIAPP__; } catch (e) { return false; } }
  function isIOS() {
    try {
      var ua = navigator.userAgent || "";
      return /iP(hone|ad|od)/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    } catch (e) { return false; }
  }
  function isInAppWebView() {
    try {
      if (isToss()) return true;
      var ua = navigator.userAgent || "";
      if (/Pickle|AppsInToss|TossApp|KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|; wv\)|WebView/i.test(ua)) return true;
      if (isIOS() && /AppleWebKit/.test(ua) && !/Safari\//.test(ua)) return true;
      return false;
    } catch (e) { return false; }
  }

  var KAKAO_JS_KEY = "9aad009685e2d4042e41670a139945c2";
  var KAKAO_IMAGE = "https://decisionmaker.kr/oracle/kakao-card.jpg?v=1";
  function kakaoReady() {
    try {
      if (!window.Kakao) return false;
      if (typeof window.Kakao.init === "function" && typeof window.Kakao.isInitialized === "function" && !window.Kakao.isInitialized()) {
        window.Kakao.init(KAKAO_JS_KEY);
      }
      if (typeof window.Kakao.isInitialized === "function" && !window.Kakao.isInitialized()) return false;
      return !!(window.Kakao.Share && typeof window.Kakao.Share.sendDefault === "function");
    } catch (e) { return false; }
  }
  function initKakao() {
    try {
      if (window.Kakao && typeof window.Kakao.init === "function" && !window.Kakao.isInitialized()) {
        window.Kakao.init(KAKAO_JS_KEY);
      }
    } catch (e) { /* SDK 없음·초기화 실패 → 링크 복사 폴백 */ }
  }
  function waitForKakao(timeoutMs) {
    return new Promise(function (resolve) {
      if (window.Kakao) return resolve(true);
      var s = null;
      try { s = document.querySelector('script[src*="kakao_js_sdk"]'); } catch (e) { s = null; }
      if (!s || (s.dataset && s.dataset.kakaoFailed === "1")) return resolve(false);
      var done = false;
      function fin(ok) { if (done) return; done = true; resolve(!!ok); }
      var timer = setTimeout(function () { fin(!!window.Kakao); }, timeoutMs || 1800);
      s.addEventListener("load", function () { clearTimeout(timer); fin(!!window.Kakao); }, { once: true });
      s.addEventListener("error", function () { clearTimeout(timer); try { s.dataset.kakaoFailed = "1"; } catch (e) {} fin(false); }, { once: true });
    });
  }
  function kakaoPayload() {
    var r = state.res, pObj = PERIODS[r.period];
    var c1 = r.cards[0], c2 = r.cards[1], c3 = r.cards[2];
    var link = { mobileWebUrl: SHARE_URL, webUrl: SHARE_URL };
    return {
      objectType: "feed",
      content: {
        title: "신비 오라클 45 — " + pObj.label + "의 오라클",
        description: "「" + c1.name + "」 · 「" + c2.name + "」 · 「" + c3.name + "」 — " + c3.essence,
        imageUrl: KAKAO_IMAGE,
        imageWidth: 800,
        imageHeight: 800,
        link: link
      },
      buttons: [{ title: "나도 카드 뽑기", link: link }]
    };
  }

  /* 카카오 폴백: 링크 복사 → 복사마저 막히면 직접 복사 시트 */
  function kakaoFallback(reason) {
    var prefix = reason || "카카오톡 공유가 막혀";
    return copyShareUrl().then(function (ok) {
      if (ok) {
        track("share", "copy", { period: state.period, topic: state.topic });
        setNote(prefix + " 링크를 복사했어요 — 카톡에 붙여넣어 보내 주세요!");
        return false;
      }
      setNote(prefix + " 링크도 복사하지 못했어요. 주소를 길게 눌러 복사해 주세요 — " + SHARE_URL);
      openCopySheet();
      return false;
    });
  }

  function shareKakao() {
    if (!state.res) return Promise.resolve(false);
    if (!window.Kakao) {
      setNote("카카오톡 연결을 준비하고 있어요…");
      return waitForKakao(1800).then(function () {
        if (!kakaoReady()) return kakaoFallback("카카오톡 SDK를 불러오지 못해");
        return sendKakao();
      });
    }
    return sendKakao();
  }

  function sendKakao() {
    if (!kakaoReady()) return kakaoFallback("카카오톡 초기화에 실패해");
    /* PC 브라우저에서 팝업이 차단되면 SDK 가 조용히 아무것도 열지 않는다
       → SDK 가 window.open 을 부르는 순간(비동기 호출 포함)을 지켜보다가 링크 복사로 폴백 */
    var origOpen = window.open, restored = false, watchTimer = 0, blocked = false;
    function restoreOpen() {
      if (restored) return;
      restored = true;
      try { window.open = origOpen; } catch (e) { /* 무시 */ }
      if (watchTimer) clearTimeout(watchTimer);
    }
    try {
      window.open = function () {
        var w = null;
        try { w = origOpen.apply(window, arguments); } catch (e) { w = null; }
        restoreOpen();
        if (!w) {
          blocked = true;
          kakaoFallback("팝업이 차단되어 카카오톡 창을 열지 못했어요.");
        }
        return w;
      };
      watchTimer = setTimeout(restoreOpen, 5000);
    } catch (e) { restoreOpen(); }
    var ret = null, threw = false;
    try { ret = window.Kakao.Share.sendDefault(kakaoPayload()); }
    catch (err) { threw = true; }
    finally { if (threw) restoreOpen(); }
    /* 팝업 차단은 window.open 이 null 을 돌려주는 순간 이미 폴백으로 들어간다 (그 뒤 SDK 가 던지는 오류는 무시) */
    if (blocked) return Promise.resolve(false);
    if (threw) return kakaoFallback("카카오톡 공유가 막혀");
    if (ret && typeof ret.catch === "function") {
      ret.catch(function () {
        restoreOpen();
        if (!blocked) { blocked = true; kakaoFallback("카카오톡 공유가 막혀"); }
      });
    }
    if (!blocked) {
      track("share", "kakao", { period: state.period, topic: state.topic });
      setNote("카카오톡으로 오라클을 보낼 준비가 됐어요!");
    }
    return Promise.resolve(!blocked);
  }

  /* 링크 공유: 브라우저 공유 창(navigator.share)이 없거나·막히면 깔끔하게 링크 복사로 폴백 */
  function linkFallbackCopy(okText) {
    return copyShareUrl().then(function (ok) {
      if (ok) {
        setNote((okText || "링크가 복사됐어요") + " — 카톡에 붙여넣어 보내 주세요! " + SHARE_URL);
        return true;
      }
      setNote("링크를 복사하지 못했어요. 주소를 길게 눌러 복사해 주세요 — " + SHARE_URL);
      openCopySheet();
      return false;
    });
  }
  function shareLink() {
    if (!state.res) return Promise.resolve(false);
    track("share", "link", { period: state.period, topic: state.topic });
    var payload = { title: "신비 오라클 45", text: shareText(), url: SHARE_URL };
    var canNative = false;
    try {
      canNative = typeof navigator.share === "function";
      if (canNative && typeof navigator.canShare === "function") canNative = !!navigator.canShare(payload);
    } catch (e) { canNative = false; }
    if (!canNative) return linkFallbackCopy("링크가 복사됐어요");
    var p;
    try { p = navigator.share(payload); }
    catch (err) { return linkFallbackCopy("공유 창을 열지 못해 링크가 복사됐어요"); }
    if (!p || typeof p.then !== "function") {
      setNote("링크를 보냈어요 — " + SHARE_URL);
      return Promise.resolve(true);
    }
    return p.then(function () {
      setNote("링크를 보냈어요 — " + SHARE_URL);
      return true;
    }).catch(function (err) {
      if (err && err.name === "AbortError") { setNote(""); return false; }
      return linkFallbackCopy("공유 창을 열지 못해 링크가 복사됐어요");
    });
  }
  function copyUrl(url) {
    var val = url || SHARE_URL;
    return new Promise(function (resolve) {
      var done = false;
      function fin(ok) { if (done) return; done = true; resolve(!!ok); }
      var useClip = false;
      try {
        useClip = !!(navigator.clipboard && typeof navigator.clipboard.writeText === "function" && window.isSecureContext !== false);
      } catch (e) { useClip = false; }
      if (useClip) {
        try {
          navigator.clipboard.writeText(val).then(function () { fin(true); }, function () { fin(fallbackCopy(val)); });
          /* 일부 WebView 는 클립보드 프라미스를 영영 끝내지 않는다 → 1.2초 뒤 직접 복사로 마무리 */
          setTimeout(function () { if (!done) fin(fallbackCopy(val)); }, 1200);
          return;
        } catch (e) { /* 아래 직접 복사로 */ }
      }
      fin(fallbackCopy(val));
    });
  }
  function copyShareUrl() { return copyUrl(SHARE_URL); }
  function fallbackCopy(text) {
    var val = text || SHARE_URL;
    var ta = document.createElement("textarea");
    ta.value = val;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "0"; ta.style.left = "-9999px";
    ta.style.opacity = "0"; ta.style.fontSize = "16px";
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, val.length); } catch (e) { /* 무시 */ }
      ok = document.execCommand("copy");
    } catch (e) { ok = false; }
    try { ta.remove(); } catch (e) { /* 무시 */ }
    return !!ok;
  }
  function copyLink() {
    if (!state.res) return Promise.resolve(false);
    track("share", "copy", { period: state.period, topic: state.topic });
    return copyShareUrl().then(function (ok) {
      if (ok) { setNote("링크가 복사됐어요 — " + SHARE_URL); return true; }
      setNote("링크를 복사하지 못했어요. 주소를 길게 눌러 복사해 주세요 — " + SHARE_URL);
      openCopySheet();
      return false;
    });
  }

  /* ── 공유 보조 시트: 카드 미리보기(길게 저장) · 링크 직접 복사 ───────── */
  var cardSheetBlob = null, cardSheetName = "", sheetImgUrl = "";
  function lockBody(on) { try { document.body.classList.toggle("sheet-open", !!on); } catch (e) { /* 무시 */ } }
  function canShareFiles(blob, filename) {
    try {
      if (typeof navigator.share !== "function" || !blob) return false;
      var f = cardFile(blob, filename);
      if (!f) return false;
      if (typeof navigator.canShare === "function") return !!navigator.canShare({ files: [f] });
      return false;
    } catch (e) { return false; }
  }
  function cardFile(blob, filename) {
    try { return new File([blob], filename, { type: "image/png" }); }
    catch (e) {
      try { blob.name = filename; return blob; } catch (e2) { return null; }
    }
  }
  function shareCardFile(blob, filename) {
    return new Promise(function (resolve) {
      try {
        if (typeof navigator.share !== "function") return resolve("unsupported");
        var f = cardFile(blob, filename);
        if (!f) return resolve("unsupported");
        var p = navigator.share({ files: [f], title: "신비 오라클 45" });
        if (!p || typeof p.then !== "function") return resolve("shared");
        p.then(function () { resolve("shared"); }, function (err) {
          resolve(err && err.name === "AbortError" ? "aborted" : "failed");
        });
      } catch (e) { resolve("failed"); }
    });
  }
  function openCopySheet() {
    var sh = $("copySheet"); if (!sh) return;
    var inp = $("copySheetUrl");
    if (inp) inp.value = SHARE_URL;
    sh.hidden = false;
    lockBody(true);
    if (inp) setTimeout(function () {
      try { inp.focus(); inp.select(); inp.setSelectionRange(0, inp.value.length); } catch (e) { /* 무시 */ }
    }, 60);
    var c = $("copySheetClose"); if (c) c.focus();
  }
  function closeCopySheet() {
    var sh = $("copySheet"); if (!sh || sh.hidden) return;
    sh.hidden = true;
    var cs = $("cardSheet");
    if (!cs || cs.hidden) lockBody(false);
    var b = $("btnCopy"); if (b) b.focus();
  }
  function openCardSheet(blob, filename) {
    var sh = $("cardSheet"); if (!sh || !blob) return;
    cardSheetBlob = blob; cardSheetName = filename;
    var img = $("cardSheetImg");
    try {
      if (sheetImgUrl) URL.revokeObjectURL(sheetImgUrl);
      sheetImgUrl = URL.createObjectURL(blob);
    } catch (e) { sheetImgUrl = ""; }
    if (img) {
      if (sheetImgUrl) img.src = sheetImgUrl;
      img.alt = filename + " 미리보기";
    }
    var hint = $("cardSheetHint");
    if (hint) hint.textContent = "저장 창이 뜨지 않으면 아래 이미지를 길게 눌러 ‘이미지 저장’을 탭하세요. 파일 이름은 " + filename + " 입니다.";
    var shb = $("cardSheetShare");
    if (shb) shb.hidden = !canShareFiles(blob, filename);
    sh.hidden = false;
    lockBody(true);
    var c = $("cardSheetClose"); if (c) c.focus();
  }
  function closeCardSheet() {
    var sh = $("cardSheet"); if (!sh || sh.hidden) return;
    sh.hidden = true;
    var img = $("cardSheetImg"); if (img) { try { img.removeAttribute("src"); } catch (e) { /* 무시 */ } }
    if (sheetImgUrl) { try { URL.revokeObjectURL(sheetImgUrl); } catch (e) { /* 무시 */ } sheetImgUrl = ""; }
    cardSheetBlob = null;
    var cs = $("copySheet");
    if (!cs || cs.hidden) lockBody(false);
    var b = $("btnDownload"); if (b) b.focus();
  }

  /* ── 공유용 카드 이미지 (1080×1350 · QR 포함) ──────────────────────── */
  var shareCanvas = null;
  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function diamond(ctx, x, y, r, color) {
    ctx.save(); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error("image load failed")); };
      im.src = src;
    });
  }
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var jobs = [];
    try {
      jobs.push(document.fonts.load('400 64px "Song Myung"', "신비 오라클"));
      jobs.push(document.fonts.load('32px "Nanum Brush Script"', "신비한 샘"));
      jobs.push(document.fonts.load('700 64px Cinzel', "0123456789"));
      jobs.push(document.fonts.load('500 30px "Noto Serif KR"', "오늘의 오라클"));
    } catch (e) { /* 계속 */ }
    return Promise.all(jobs).then(function () { return document.fonts.ready; }).catch(function () { });
  }

  function buildShareCanvas(imgs) {
    var r = state.res;
    var pObj = PERIODS[r.period];
    var W = 1080, H = 1350;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var SERIF = '"Noto Serif KR", serif', SONG = '"Song Myung", "Noto Serif KR", serif',
      BRUSH = '"Nanum Brush Script", cursive', ROMAN = 'Cinzel, Georgia, serif';

    /* 배경 */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0c1120"); g.addColorStop(0.52, "#101728"); g.addColorStop(1, "#1a120c");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(540, 470, 40, 540, 470, 650);
    rg.addColorStop(0, "rgba(201,162,75,.20)"); rg.addColorStop(1, "rgba(201,162,75,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    var srng = mulberry32(45);
    for (var s = 0; s < 130; s++) {
      var sx = srng() * W, sy = srng() * H, rad = srng() < 0.85 ? 1.2 : 2.1;
      ctx.globalAlpha = 0.18 + srng() * 0.4; ctx.fillStyle = "#f0dc96";
      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* 상단 장식 */
    ctx.strokeStyle = "rgba(201,162,75,.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(300, 72); ctx.lineTo(500, 72); ctx.moveTo(580, 72); ctx.lineTo(780, 72); ctx.stroke();
    diamond(ctx, 540, 72, 10, "#ecd08a");

    /* 표제 */
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f6ead0"; ctx.font = '400 62px ' + SONG;
    ctx.fillText("신비 오라클 45", 540, 154);
    ctx.fillStyle = "#dcc493"; ctx.font = '600 30px ' + SERIF;
    ctx.fillText(pObj.label + "의 오라클 · " + dateLabel(r.period), 540, 206);

    /* 카드 3장 */
    var cw = 268, ch = 402, gap = 30, cy = 250;
    var x0 = 540 - (cw * 3 + gap * 2) / 2;
    r.cards.forEach(function (c, i) {
      var x = x0 + i * (cw + gap);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
      roundRectPath(ctx, x, cy, cw, ch, 16); ctx.fillStyle = "#0c1120"; ctx.fill();
      ctx.restore();
      ctx.save(); roundRectPath(ctx, x, cy, cw, ch, 16); ctx.clip();
      ctx.drawImage(imgs[i], x, cy, cw, ch);
      ctx.restore();

      /* 금박 필기체 리본 */
      var rh = 40, rx = x + 12, rw = cw - 24, ry = cy + ch - 16 - rh;
      ctx.save(); roundRectPath(ctx, rx, ry, rw, rh, rh / 2);
      ctx.fillStyle = "rgba(14,11,8,.85)"; ctx.fill();
      ctx.strokeStyle = "rgba(214,175,92,.82)"; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
      var txt = pad2(c.id) + " · " + c.name;
      var fs = 27; ctx.font = '400 ' + fs + 'px ' + BRUSH;
      var guard = 0;
      while (ctx.measureText(txt).width > rw - 18 && fs > 10 && guard < 80) { fs -= 1; ctx.font = '400 ' + fs + 'px ' + BRUSH; guard++; }
      ctx.fillStyle = "#f3d993"; ctx.textBaseline = "middle"; ctx.textAlign = "center";
      ctx.fillText(txt, x + cw / 2, ry + rh / 2 + 1);
      ctx.textBaseline = "alphabetic";

      /* 자리 이름 */
      ctx.fillStyle = "#f0d79b"; ctx.font = '400 27px ' + SONG;
      ctx.fillText(POSITIONS[i].label, x + cw / 2, cy + ch + 44);
      ctx.fillStyle = "#a99b7e"; ctx.font = '500 18px ' + SERIF;
      ctx.fillText(POSITIONS[i].sub, x + cw / 2, cy + ch + 72);
    });

    /* 행운의 숫자 */
    ctx.textAlign = "center";
    ctx.fillStyle = "#f0d79b"; ctx.font = '400 32px ' + SONG;
    var lbl = pObj.luck, lw = ctx.measureText(lbl).width;
    ctx.fillText(lbl, 540, 782);
    diamond(ctx, 540 - lw / 2 - 32, 771, 8, "#ecd08a");
    diamond(ctx, 540 + lw / 2 + 32, 771, 8, "#ecd08a");
    ctx.fillStyle = "#f8e2a8"; ctx.font = '700 96px ' + ROMAN;
    ctx.fillText(pad2(r.luck[0]) + "  ·  " + pad2(r.luck[1]), 540, 886);
    ctx.fillStyle = "#a99b7e"; ctx.font = '500 22px ' + SERIF;
    ctx.fillText("뽑힌 카드가 전하는 두 숫자예요", 540, 932);

    /* 한 줄 정리 */
    var c1 = r.cards[0], c2 = r.cards[1], c3 = r.cards[2];
    var names = "「" + c1.name + "」 · 「" + c2.name + "」 · 「" + c3.name + "」";
    var nfs = 38; ctx.font = '400 ' + nfs + 'px ' + SONG;
    while (ctx.measureText(names).width > 900 && nfs > 24) { nfs -= 2; ctx.font = '400 ' + nfs + 'px ' + SONG; }
    ctx.fillStyle = "#f2e3c2"; ctx.fillText(names, 540, 1004);
    var ess = "— " + c3.essence + " —";
    var efs = 32; ctx.font = '400 ' + efs + 'px ' + SONG;
    while (ctx.measureText(ess).width > 900 && efs > 20) { efs -= 2; ctx.font = '400 ' + efs + 'px ' + SONG; }
    ctx.fillStyle = "#d9bd84"; ctx.fillText(ess, 540, 1058);

    /* 바닥: 주소 + 안내 + QR */
    ctx.strokeStyle = "rgba(201,162,75,.35)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(72, 1132); ctx.lineTo(800, 1132); ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(201,162,75,.95)"; ctx.font = '600 30px ' + ROMAN;
    ctx.fillText("decisionmaker.kr/oracle", 72, 1190);
    ctx.fillStyle = "rgba(184,170,140,.85)"; ctx.font = '400 21px ' + SERIF;
    ctx.fillText("재미와 참고용으로만 즐겨 주세요 · DecisionMaker", 72, 1234);

    var qrMod = 5, qn = QR_MATRIX.length, qpad = 14;
    var plate = qn * qrMod + qpad * 2;
    var qx = W - 72 - plate, qy = H - 56 - plate;
    ctx.save(); roundRectPath(ctx, qx, qy, plate, plate, 14);
    ctx.fillStyle = "#f3e8cd"; ctx.fill();
    ctx.strokeStyle = "rgba(201,162,75,.85)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    ctx.fillStyle = "#241811";
    for (var qr = 0; qr < qn; qr++) {
      for (var qc = 0; qc < qn; qc++) {
        if (QR_MATRIX[qr].charAt(qc) === "1") ctx.fillRect(qx + qpad + qc * qrMod, qy + qpad + qr * qrMod, qrMod, qrMod);
      }
    }

    /* 검증용 읽기 전용 레이아웃 수치 */
    window.__oracleShareMetrics = {
      w: W, h: H, namesFont: nfs, essenceFont: efs,
      namesY: 1004, essenceY: 1058, luckY: 886,
      qr: { x: qx, y: qy, w: plate, h: plate, module: qrMod },
      cardsBottom: cy + ch, positionLabelY: cy + ch + 44,
      luckLabelY: 782, footerY: 1190
    };
    return cv;
  }

  function renderShareCard() {
    if (!state.res) return Promise.resolve(null);
    var r = state.res;
    var srcs = r.cards.map(function (c) { return c.img + "?v=" + CACHE_V; });
    return fontsReady().then(function () {
      return Promise.all(srcs.map(loadImg));
    }).then(function (imgs) {
      shareCanvas = buildShareCanvas(imgs);
      return shareCanvas;
    }).catch(function () { return null; });
  }

  function canvasToBlob(cv) {
    return new Promise(function (resolve) {
      if (!cv) return resolve(null);
      var settled = false;
      function fin(b) { if (settled) return; settled = true; resolve(b || null); }
      try {
        if (cv.toBlob) cv.toBlob(function (b) { fin(b); }, "image/png");
        else fin(null);
      } catch (e) { fin(null); }
      /* toBlob 콜백이 끝내 오지 않는 WebView 대비 */
      setTimeout(function () { fin(null); }, 4000);
    });
  }
  function dataUrlToBlob(dataUrl) {
    try {
      var parts = String(dataUrl).split(","), mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/png";
      var bin = atob(parts[1]), len = bin.length, arr = new Uint8Array(len);
      for (var i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    } catch (e) { return null; }
  }
  function anchorDownload(blob, filename) {
    return new Promise(function (resolve) {
      if (!blob) return resolve(false);
      var url = "";
      try { url = URL.createObjectURL(blob); } catch (e) { return resolve(false); }
      try {
        var a = document.createElement("a");
        a.href = url;
        a.download = filename || ("타로_" + todayKey() + ".png");
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (e) { /* 아래 정리 후 그대로 진행 */ }
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { /* 무시 */ } }, 20000);
      resolve(true);
    });
  }
  function saveCardBlob(blob, filename) { return anchorDownload(blob, filename); }

  /* 자동 저장을 시도한 뒤 안내 문구 — 인앱 WebView 는 <a download> 가 조용히 막히는 경우가 많아
     길게 눌러 저장 안내 시트를 함께 띄운다 */
  function finishCardSave(blob, filename) {
    var inApp = isInAppWebView();
    return anchorDownload(blob, filename).then(function (saved) {
      if (!saved) { setNote("카드 이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요."); return false; }
      if (inApp) {
        openCardSheet(blob, filename);
        return copyShareUrl().then(function (copied) {
          if (copied) setNote("카드 이미지를 준비했어요. 자동으로 저장되지 않으면 아래 이미지를 길게 눌러 저장하고, 링크도 복사했어요!");
          else setNote("카드 이미지를 준비했어요. 자동으로 저장되지 않으면 아래 이미지를 길게 눌러 저장해 주세요.");
          return true;
        });
      }
      return copyShareUrl().then(function (copied) {
        if (copied) setNote("카드 이미지를 저장하고 링크도 복사했어요!");
        else setNote("카드 이미지를 저장했어요. 링크는 주소창에서 복사해 주세요 — " + SHARE_URL);
        return true;
      });
    });
  }

  function downloadCard() {
    if (!state.res) return Promise.resolve(false);
    track("share", "card", { period: state.period, topic: state.topic });
    var filename = "타로_" + todayKey() + ".png";
    var ready = shareCanvas ? Promise.resolve(shareCanvas) : renderShareCard();
    setNote("카드 이미지를 준비하고 있어요…");
    return ready.then(function (cv) {
      if (!cv) { setNote("카드 이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요."); return false; }
      return canvasToBlob(cv).then(function (blob) {
        if (!blob) {
          try { blob = dataUrlToBlob(cv.toDataURL("image/png")); } catch (e) { blob = null; }
        }
        if (!blob) { setNote("카드 이미지를 만들지 못했어요. 화면을 캡처해 주세요."); return false; }
        /* 인앱·iOS 에서는 파일 공유 시트(저장·메신저 전송)가 먼저 통하는 길 → 파일 이름 타로_YYYY-MM-DD.png 유지 */
        if ((isInAppWebView() || isIOS()) && canShareFiles(blob, filename)) {
          return shareCardFile(blob, filename).then(function (r) {
            if (r === "shared") {
              setNote("카드 이미지를 보냈어요 — 메신저로 보내거나 ‘이미지 저장’을 고르세요.");
              return copyShareUrl().then(function (copied) {
                if (copied) setNote("카드 이미지를 보냈어요. 링크도 복사해 두었어요 — " + SHARE_URL);
                return true;
              });
            }
            if (r === "aborted") { setNote(""); return false; }
            return finishCardSave(blob, filename);
          });
        }
        return finishCardSave(blob, filename);
      });
    });
  }

  $("btnKakao").addEventListener("click", shareKakao);
  $("btnShareLink").addEventListener("click", shareLink);
  $("btnDownload").addEventListener("click", downloadCard);
  $("btnCopy").addEventListener("click", copyLink);
  /* 공유 보조 시트(카드 미리보기 · 링크 직접 복사) 닫기 */
  (function () {
    var shareBtn = $("cardSheetShare");
    if (shareBtn) shareBtn.addEventListener("click", function () {
      if (!cardSheetBlob) return;
      shareCardFile(cardSheetBlob, cardSheetName).then(function (r) {
        if (r === "shared") {
          setNote("카드 이미지를 보냈어요 — 메신저로 보내거나 ‘이미지 저장’을 고르세요.");
          closeCardSheet();
        } else if (r === "failed") {
          setNote("공유 시트를 열지 못했어요. 이미지를 길게 눌러 저장해 주세요.");
        }
      });
    });
    ["cardSheetClose", "cardSheetDone"].forEach(function (id) { var b = $(id); if (b) b.addEventListener("click", closeCardSheet); });
    ["copySheetClose", "copySheetDone"].forEach(function (id) { var b = $(id); if (b) b.addEventListener("click", closeCopySheet); });
    var cs = $("cardSheet"); if (cs) cs.addEventListener("click", function (ev) { if (ev.target === cs) closeCardSheet(); });
    var cp = $("copySheet"); if (cp) cp.addEventListener("click", function (ev) { if (ev.target === cp) closeCopySheet(); });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" || ev.key === "Esc") { closeCardSheet(); closeCopySheet(); }
    });
  })();

  /* ══ ✦ 심층 3장 조합 해석 (v6 밤하늘 달빛 카드) ══════════════════════
     · Worker 프록시를 배포하면 아래 DEEP_API_URL 한 줄만 채우면 켜진다.
     · 서버로 보내는 것: 기간 · 주제 · 카드 번호 3개 + 익명 X-Client-Id(랜덤 id, 개인정보 아님).
     · 하루 3/3회: localStorage 로컬 카운트를 Worker 응답 remaining 으로 동기화. 실패는 차감 없음.
     · 상태: 로컬 캐시 → 바로 열림 / 잠금 → 로딩 → 열림 / 실패(안내 문구 + 재시도).
     · 익명 통계(game_events · oracle_45): deep_open_click · deep_open_ok · deep_open_fail (PII 0)
     · 토스 미니앱: window.__TOSS_MINIAPP__ 이 있으면 버튼·보조문이 ‘짧은 광고 보고 열어 보기’로 바뀌고
       requestTossRewardToken() 훅이 준 rewardToken 을 Worker 로 넘겨 일일 한도를 우회한다. */
  var DEEP_API_URL = "https://oracle-deep-proxy.wildwildguy84.workers.dev/api/oracle-deep"; /* Worker 프록시(oracle-deep-proxy) — Gemini 3.5 Flash-Lite · 하루 3회 · 30일 조합 캐시 */
  var DEEP_DAILY_LIMIT = 3;
  var DEEP_STORE_KEY = "oracle45_deep_v1";       /* { date, used } — 하루 열어 본 횟수 */
  var DEEP_CID_KEY = "oracle45_cid_v1";          /* 익명 랜덤 id (X-Client-Id) */
  var DEEP_CACHE_KEY = "oracle45_deep_cache_v1"; /* 기간|주제|카드3 조합별 열림 결과 로컬 캐시 */
  var DEEP_CACHE_MAX = 16;
  var DEEP_MIN_LOADING_MS = 900;
  var deep = { state: "locked", busy: false, combo: "", result: null };
  var DEEP_ERRORS = {
    not_configured: "심층 해석이 아직 준비 중이에요. 조금 뒤에 다시 열어 주세요.",
    daily_limit: "오늘 열 수 있는 횟수를 다 썼어요. 내일 다시 열어 보세요.",
    reward_not_configured: "지금은 광고로 여는 방식이 준비 중이에요. 조금 뒤에 다시 시도해 주세요.",
    invalid_reward_token: "광고 시청 확인이 되지 않았어요. 다시 시도해 주세요.",
    expired_reward_token: "광고 확인 시간이 지났어요. 다시 시도해 주세요.",
    reward_already_used: "이미 사용한 광고 확인이에요. 다시 시도해 주세요.",
    upstream_timeout: "해석이 조금 늦어지고 있어요. 잠시 뒤 다시 시도해 주세요."
  };
  var DEEP_FAIL_DEFAULT = "지금은 심층 해석을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.";
  var DEEP_FAIL_NETWORK = "연결이 잠시 끊겼어요. 다시 시도해 주세요.";
  var DEEP_FAIL_UNCONFIGURED = "심층 해석은 아직 준비 중이에요. 조금 뒤에 다시 열어 보세요.";

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function deepIsToss() { return !!window.__TOSS_MINIAPP__; }
  function deepStore() {
    var rec = readStore(DEEP_STORE_KEY);
    if (!rec || rec.date !== todayKey()) rec = { date: todayKey(), used: 0 };
    rec.used = Math.max(0, Math.min(DEEP_DAILY_LIMIT, parseInt(rec.used, 10) || 0));
    return rec;
  }
  function deepRemaining() { return Math.max(0, DEEP_DAILY_LIMIT - deepStore().used); }
  function deepSaveUsed(used) {
    writeStore(DEEP_STORE_KEY, { date: todayKey(), used: Math.max(0, Math.min(DEEP_DAILY_LIMIT, used | 0)) });
  }
  function deepClientId() {
    var v = "";
    try { v = localStorage.getItem(DEEP_CID_KEY) || ""; } catch (e) { v = ""; }
    if (!/^[A-Za-z0-9._:-]{8,80}$/.test(v)) {
      v = "c-" + ((window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12)));
      try { localStorage.setItem(DEEP_CID_KEY, v); } catch (e) { /* 저장 불가하면 메모리 값만 */ }
    }
    return v;
  }
  function deepCacheRead() {
    var o = readStore(DEEP_CACHE_KEY);
    return (o && typeof o === "object" && !Array.isArray(o)) ? o : {};
  }
  function deepCacheGet(combo) {
    var hit = deepCacheRead()[combo];
    return (hit && hit.result && typeof hit.result.synergy === "string") ? hit.result : null;
  }
  function deepCachePut(combo, result) {
    var o = deepCacheRead();
    o[combo] = { result: result, ts: Date.now() };
    var keys = Object.keys(o);
    if (keys.length > DEEP_CACHE_MAX) {
      keys.sort(function (a, b) { return (o[a].ts || 0) - (o[b].ts || 0); });
      while (keys.length > DEEP_CACHE_MAX) { delete o[keys.shift()]; }
    }
    writeStore(DEEP_CACHE_KEY, o);
  }
  function deepCombo(r) {
    return r.period + "|" + r.topic + "|" + r.cards.map(function (c) { return c.id; }).join("-");
  }

  function deepSetState(s) {
    deep.state = s;
    try { document.body.dataset.aiState = s; } catch (e) { /* 계속 */ }
    var locked = $("aiLocked"), loading = $("aiLoading"), open = $("aiOpen");
    if (locked) { locked.hidden = (s === "loading" || s === "open"); locked.dataset.state = (s === "fail") ? "fail" : "locked"; }
    if (loading) loading.hidden = (s !== "loading");
    if (open) open.hidden = (s !== "open");
  }

  function deepSyncCountUI() {
    var cta = $("aiCta"), count = $("aiCtaCount"), txt = $("aiCtaText"), sep = $("aiCtaSep"), note = $("aiNote");
    if (!cta) return;
    var rem = deepRemaining();
    if (count) count.textContent = "오늘 " + rem + "/" + DEEP_DAILY_LIMIT + "회";
    if (deepIsToss()) {
      if (txt) txt.textContent = "짧은 광고 보고 열어 보기";
      if (sep) sep.hidden = true;
      if (count) count.hidden = true;
      if (note) note.innerHTML = "광고를 끝까지 보면 하루 " + DEEP_DAILY_LIMIT + "번까지 열 수 있어요";
      cta.disabled = !!deep.busy;
    } else {
      if (txt) txt.textContent = (deep.state === "fail") ? "다시 열어 보기" : "심층 해석 열어 보기";
      if (sep) sep.hidden = false;
      if (count) count.hidden = false;
      if (note) note.innerHTML = "토스 미니앱에선 <b>‘짧은 광고 보고 열어 보기’</b>로 바뀌어요";
      cta.disabled = (rem <= 0) || !!deep.busy;
    }
  }

  function deepClear() {
    deep.busy = false; deep.result = null; deep.combo = "";
    deepSetState("locked");
    if ($("aiFail")) { $("aiFail").hidden = true; $("aiFail").textContent = ""; }
    deepSyncCountUI();
  }

  /* 새 결과가 그려질 때: 잠금 카드 준비 + 같은 조합의 로컬 캐시가 있으면 바로 열림 */
  function deepResetFor(r) {
    if (!r || !$("aiSlot")) return;
    deep.busy = false; deep.result = null;
    deep.combo = deepCombo(r);
    var c1 = r.cards[0], c2 = r.cards[1], c3 = r.cards[2];
    var pv = $("aiPreviewText");
    if (pv) {
      var c2j = withJosa(c2.name, "을", "를").slice(c2.name.length);
      var c3j = withJosa(c3.name, "으로", "로").slice(c3.name.length);
      pv.textContent = "‘" + c1.name + "’에서 ‘" + c2.name + "’" + c2j + " 지나 ‘" + c3.name + "’" + c3j +
        " 이어지는 세 장의 흐름을, 순서와 겹치는 기운까지 엮어 읽어 드려요.";
    }
    var oc = [$("aiOc1"), $("aiOc2"), $("aiOc3")];
    [c1, c2, c3].forEach(function (c, i) { if (oc[i]) oc[i].src = c.img + "?v=" + CACHE_V; });
    if ($("aiFail")) { $("aiFail").hidden = true; $("aiFail").textContent = ""; }
    deepSetState("locked");
    deepSyncCountUI();
    var saved = deepCacheGet(deep.combo);
    if (saved) deepShowOpen(saved, true); /* 로컬 캐시 적중 — 네트워크·횟수 차감 없음 */
  }

  function deepBoldHtml(text) {
    return escHtml(text).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }
  function deepNormalizeTags(tags) {
    var out = [];
    (Array.isArray(tags) ? tags : []).forEach(function (t) {
      var s = String(t == null ? "" : t).trim();
      if (!s) return;
      if (s.charAt(0) !== "#") s = "#" + s;
      if (out.length < 2) out.push(s);
    });
    return out;
  }

  function deepShowOpen(result, fromCache) {
    if (!result || !state.res) return;
    var r = state.res;
    deep.result = result;
    var tags = deepNormalizeTags(result.tags);
    $("aiTags").innerHTML = tags.map(function (t) { return '<span class="ai-tag">' + escHtml(t) + "</span>"; }).join("");
    $("aiQuote").textContent = "“" + String(result.headline || "").trim() + "”";
    $("aiSeq").innerHTML = r.cards.map(function (c) {
      return '<span class="nm">' + escHtml(c.name) + "</span>";
    }).join('<i class="ar" aria-hidden="true">→</i>');
    $("aiMetaTopic").textContent = (TOPICS[r.topic] ? TOPICS[r.topic].label : "전체") + " · " + (PERIODS[r.period] ? PERIODS[r.period].label : "");
    $("aiBody").innerHTML = deepBoldHtml(result.synergy || "");
    $("aiAction").textContent = result.action || "";
    $("aiPitfall").textContent = result.pitfall || "";
    if ($("aiFail")) { $("aiFail").hidden = true; $("aiFail").textContent = ""; }
    deepSetState("open");
    deepSyncCountUI();
    return !!fromCache;
  }

  function deepFail(message, canRetry) {
    var f = $("aiFail");
    if (f) { f.textContent = message; f.hidden = false; }
    deep.busy = false;
    deepSetState("fail");
    deepSyncCountUI();
    var cta = $("aiCta");
    if (cta) {
      if (deepIsToss()) cta.disabled = !canRetry;
      else cta.disabled = (!canRetry) || deepRemaining() <= 0;
    }
  }

  /* 토스 미니앱(AppsInToss) 리워드 광고 연동 훅.
     지금은 광고 브리지가 없어 null 을 돌려준다. 앱인토스 리워드 광고의 ‘시청 완료’ 콜백에서
     서버가 발급한 rewardToken 으로 resolve 하면 deepOpen(token) 이 그대로 Worker 로 넘겨
     일일 한도를 우회하고 1회 연다. */
  function requestTossRewardToken() {
    return new Promise(function (resolve) {
      if (typeof window.__ORACLE_TOSS_REWARD__ === "function") {
        try {
          Promise.resolve(window.__ORACLE_TOSS_REWARD__()).then(
            function (t) { resolve(t || null); },
            function () { resolve(null); }
          );
          return;
        } catch (e) { /* 아래 null */ }
      }
      resolve(null);
    });
  }

  /* 서버가 끝내 응답하지 않을 때의 로컬 폴백 — 카드 데이터만으로 조합 해석을 만들어
     오류 화면 없이 열린다. 횟수 차감·캐시 저장 없음(다음엔 다시 AI 해석을 시도). */
  function deepLocalFallback(r) {
    var c1 = r.cards[0], c2 = r.cards[1], c3 = r.cards[2];
    function per(c) { return (c.period && (c.period[r.period] || c.period.today)) || ""; }
    function top(c) { return (c.topic && (c.topic[r.topic] || c.topic.all)) || ""; }
    return {
      headline: c2.essence || c2.name,
      synergy: "**흐름 — " + c1.name + "** " + per(c1) +
        " **현재 — " + c2.name + "** " + per(c2) +
        " **조언 — " + c3.name + "** " + per(c3) +
        " 세 장을 이으면, " + (c1.essence || c1.name) + "에서 출발해 " +
        (c2.essence || c2.name) + "을 지나 " + (c3.essence || c3.name) + "으로 닿는 흐름이에요.",
      action: top(c3),
      pitfall: top(c2),
      tags: ["#" + c2.name.replace(/\s+/g, ""), "#" + c3.name.replace(/\s+/g, "")]
    };
  }
  function deepShowFallback(r, comboAtStart, meta, reason) {
    if (deep.combo !== comboAtStart) return;
    deep.busy = false;
    deepShowOpen(deepLocalFallback(r), false);
    track("deep_open_ok", null, { period: meta.period, topic: meta.topic, cached: false, fallback: reason });
  }

  function deepOpen(rewardToken) {
    if (deep.busy || !state.res) return;
    var r = state.res;
    deep.combo = deepCombo(r);
    var meta = { period: r.period, topic: r.topic };
    var local = deepCacheGet(deep.combo);
    if (local) { /* ① 로컬 캐시 — 네트워크·횟수 차감 없음 */
      track("deep_open_click", null, meta);
      deepShowOpen(local, true);
      track("deep_open_ok", null, { period: r.period, topic: r.topic, cached: true });
      return;
    }
    var isReward = !!rewardToken;
    if (!isReward && !deepIsToss() && deepRemaining() <= 0) {
      deepFail(DEEP_ERRORS.daily_limit, false);
      return;
    }
    var url = window.__ORACLE_DEEP_API_URL || DEEP_API_URL;
    if (!url) {
      deepFail(DEEP_FAIL_UNCONFIGURED, true);
      track("deep_open_fail", null, { period: r.period, topic: r.topic, reason: "unconfigured" });
      return;
    }
    deep.busy = true;
    deepSetState("loading");
    deepSyncCountUI();
    track("deep_open_click", null, meta);
    var started = Date.now();
    var comboAtStart = deep.combo;
    var payload = { period: r.period, topic: r.topic, cards: r.cards.map(function (c) { return c.id; }) };
    var headers = { "Content-Type": "application/json", "X-Client-Id": deepClientId() };
    if (isReward) { payload.rewardToken = rewardToken; headers["X-Reward-Token"] = rewardToken; }
    /* 자동 재시도: 시도당 12초 제한, 최대 3회(간격 0.8초·1.6초).
       네트워크 끊김·타임아웃·서버 5xx만 재시도하고, 한도(429) 등은 바로 처리한다. */
    function deepFetchOnce() {
      var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
      return fetch(url, {
        method: "POST", headers: headers, body: JSON.stringify(payload),
        mode: "cors", credentials: "omit", cache: "no-store",
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (timer) clearTimeout(timer);
        return res.json().catch(function () { return null; }).then(function (data) { return { status: res.status, data: data }; });
      }, function (err) { if (timer) clearTimeout(timer); throw err; });
    }
    function deepFetchRetry(attempt) {
      return deepFetchOnce().then(function (out) {
        var code = out.data && out.data.error;
        var retryable = out.status >= 500 || code === "upstream_timeout";
        if (retryable && attempt < 3) {
          return new Promise(function (res) { setTimeout(res, attempt * 800); })
            .then(function () { return deepFetchRetry(attempt + 1); });
        }
        return out;
      }, function (err) {
        if (attempt < 3) {
          return new Promise(function (res) { setTimeout(res, attempt * 800); })
            .then(function () { return deepFetchRetry(attempt + 1); });
        }
        throw err;
      });
    }

    deepFetchRetry(1)
      .then(function (out) {
        var data = out.data;
        if (out.status === 200 && data && data.ok && data.result) {
          if (typeof data.remaining === "number") deepSaveUsed((data.limit || DEEP_DAILY_LIMIT) - data.remaining);
          deepCachePut(comboAtStart, data.result);
          var wait = Math.max(0, DEEP_MIN_LOADING_MS - (Date.now() - started));
          return new Promise(function (resolve) { setTimeout(resolve, wait); }).then(function () {
            if (deep.combo !== comboAtStart) return; /* 그사이 다시 뽑기로 결과가 바뀌었으면 무시 */
            deep.busy = false;
            deepShowOpen(data.result, !!data.cached);
            track("deep_open_ok", null, { period: meta.period, topic: meta.topic, cached: !!data.cached });
          });
        }
        /* 실패 — 하루 횟수는 차감하지 않는다(서버 카운터도 성공 시에만 증가) */
        if (deep.combo !== comboAtStart) return;
        var code = (data && data.error) || ("http_" + out.status);
        if (out.status === 429) deepSaveUsed(DEEP_DAILY_LIMIT);
        else if (data && typeof data.remaining === "number") deepSaveUsed((data.limit || DEEP_DAILY_LIMIT) - data.remaining);
        if (out.status !== 429) { /* 서버 실패는 오류 화면 대신 로컬 폴백으로 연다 */
          deepShowFallback(r, comboAtStart, meta, code);
          return;
        }
        deepFail(DEEP_ERRORS[code] || DEEP_ERRORS.daily_limit, false);
        track("deep_open_fail", null, { period: meta.period, topic: meta.topic, reason: code });
      })
      .catch(function (err) {
        if (deep.combo !== comboAtStart) return;
        var reason = (err && err.name === "AbortError") ? "timeout" : "network";
        deepShowFallback(r, comboAtStart, meta, reason);
      });
  }

  var aiCtaEl = $("aiCta");
  if (aiCtaEl) {
    aiCtaEl.addEventListener("click", function () {
      if (deep.busy || deep.state === "open") return;
      if (deepIsToss()) {
        requestTossRewardToken().then(function (token) {
          if (!token) {
            deepFail(DEEP_ERRORS.reward_not_configured, true);
            track("deep_open_fail", null, { period: state.period, topic: state.topic, reason: "reward_unavailable" });
            return;
          }
          deepOpen(token);
        });
        return;
      }
      deepOpen();
    });
  }

  /* ── 다시 뽑기 · 오늘 카드 다시 보기 ──────────────────────────────── */
  $("btnAgain").addEventListener("click", function () {
    track("retry", null, { period: state.period, topic: state.topic });
    clearTimers();
    state.res = null;
    state.picks = [];
    state.attempt = 0;
    deepClear();
    renderStreakBadge();
    renderResumeButton();
    show("start");
  });
  $("btnResume").addEventListener("click", function () {
    var last = readStore(LAST_KEY);
    if (!last) return;
    state.period = last.period;
    state.topic = last.topic;
    state.picks = last.picks.slice();
    syncChoiceUI();
    state.res = computeResult(state.picks, state.period, state.topic);
    renderResult();
    show("result");
    renderShareCard();
  });

  /* ── 초기화 ───────────────────────────────────────────────────────── */
  renderStreakBadge();
  renderResumeButton();
  syncChoiceUI();
  initKakao();
  window.addEventListener("load", initKakao);
  deepSetState("locked");
  deepSyncCountUI();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      fitRibbons();
      if (state.res) renderShareCard();
    });
  }

  /* QA·검증용 읽기 전용 핸들 (상태 변경 없음) */
  window.__oracleState = function () {
    return {
      view: document.body.dataset.view,
      period: state.period,
      topic: state.topic,
      deck: state.deck.slice(),
      picks: state.picks.slice(),
      luck: state.res ? state.res.luck.slice() : null,
      cards: state.res ? state.res.cards.map(function (c) { return c.id; }) : null,
      deep: {
        state: deep.state,
        combo: deep.combo,
        busy: deep.busy,
        remaining: deepRemaining(),
        limit: DEEP_DAILY_LIMIT,
        hasResult: !!deep.result,
        api: !!(window.__ORACLE_DEEP_API_URL || DEEP_API_URL),
        toss: deepIsToss()
      }
    };
  };
  window.__oracleKakaoPayload = kakaoPayload;
  window.__oracleShareCanvas = function () { return shareCanvas; };
})();
