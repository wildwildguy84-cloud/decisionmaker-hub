/* ────────────────────────────────────────────────────────────────────────
   2027 정미년 예언서 — 계산·화면·공유 카드
   100% 브라우저 안에서만 계산합니다. 생년월일·이름은 어디에도 저장·전송하지 않습니다.
   (URL 파라미터에 생년월일 없음 · 생년월일을 담은 요청 없음)
   익명 통계(game_events · game_id saju_2027)만 페이지뷰·봉인 열기·예언 열람·
   공유 채널 클릭·다시 점치기의 횟수를 셉니다. 생년월일·띠·일주·이름·생년·점수는
   어떤 이벤트에도 넣지 않습니다. (?notrack · dm_track_off · 봇은 기록하지 않음)
   ──────────────────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var D = window.SAJU_DATA;
  var SHARE_URL = "https://decisionmaker.kr/saju/";

  /* ── 익명 트래킹 (site-track.js 와 같은 Supabase 표·anon 키) ─────────
     POST /rest/v1/game_events · game_id = saju_2027
     보내는 것: game_id · 익명 세션 id · event_type · result_key(공유 채널/등급 키) · meta
     절대 넣지 않는 것: 생년월일(연·월·일) · 띠 · 일주 · 이름 · 점수 · 생년 */
  var TRACK_URL = "https://bszikuqbrelwjmwcpkgd.supabase.co/rest/v1/game_events";
  var TRACK_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzemlrdXFicmVsd2ptd2Nwa2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTc0MDYsImV4cCI6MjExMTg5MzQwNn0.ng1OTlHEHbM9tDNJp3mkXK6qupdC8J3cjzs4gjrTtuA";
  var TRACK_GAME = "saju_2027";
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
     resultKey: result → daegil|sanggil|gil · share → kakao|link|card|copy
     meta: start → { has_name: Boolean(nick) } · 그 외 → { ts } */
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
  /* 총운 등급 키 — 대길(95+) daegil · 상길(90+) sanggil · 길 gil */
  function gradeKey(total) {
    if (total >= 95) return "daegil";
    if (total >= 90) return "sanggil";
    return "gil";
  }

  /* 공유 카드 QR — "https://decisionmaker.kr/saju/" (QR version 2 · ECC L · byte mode · mask 4)
     네트워크·CDN 없이 캔버스에 그대로 그리는 정적 행렬. 다시 만들 때:
     python3 -c "import segno; q=segno.make('https://decisionmaker.kr/saju/', version=2, error='l', mode='byte', boost_error=False); [print(''.join('1' if c else '0' for c in r)) for r in q.matrix]" */
  var QR_MATRIX = [
    "1111111011011111101111111",
    "1000001011100110101000001",
    "1011101011011011001011101",
    "1011101011111110101011101",
    "1011101000010011101011101",
    "1000001010001010001000001",
    "1111111010101010101111111",
    "0000000001100010000000000",
    "1100111000011001000101111",
    "0100010001010111100011010",
    "0100001000011011000001100",
    "0001110110110010000100110",
    "1110001010101001011101111",
    "1111010101010101100010010",
    "0010011010111101010111100",
    "0010010110100001101110110",
    "1101101111100011111111100",
    "0000000011010010100010000",
    "1111111000011110101010000",
    "1000001011001000100011111",
    "1011101011111000111111110",
    "1011101000011011111100111",
    "1011101001010101111001010",
    "1000001011000010011111110",
    "1111111011000001011000111"
  ];

  /* ── 오행 상생·상극 ─────────────────────────────────────────────── */
  var GEN = { wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood" };
  var CTRL = { wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood" };

  function relationOf(me, other) {
    if (me === other) return "비겁";
    if (GEN[me] === other) return "식상";
    if (CTRL[me] === other) return "재성";
    if (CTRL[other] === me) return "관성";
    return "인성"; /* GEN[other] === me */
  }

  /* ── 점수 설계 ──────────────────────────────────────────────────── */
  var REL_W = {
    비겁: { total: 5, money: -3, love: 2, health: 2 },
    식상: { total: 9, money: 6, love: 4, health: -2 },
    재성: { total: 8, money: 12, love: 5, health: -4 },
    관성: { total: 6, money: 5, love: -2, health: -5 },
    인성: { total: 10, money: 2, love: 3, health: 8 }
  };
  var EL_BASE = { wood: 2, fire: -1, earth: 1, metal: -2, water: -1 };
  var MONTH_W = { 인성: 14, 식상: 11, 재성: 9, 비겁: 5, 관성: 1 };

  /* ── 날짜 도구 ──────────────────────────────────────────────────── */
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m) {
    return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  /* 입춘(양력 2월 4일) 경계 — 이 날짜 전에 태어났으면 전년도 간지 */
  function ipchunYear(y, m, d) {
    return (m < 2 || (m === 2 && d < 4)) ? y - 1 : y;
  }
  function yearPillar(y) {
    var idx = (((y - 4) % 60) + 60) % 60;
    return { idx: idx, stem: idx % 10, branch: idx % 12 };
  }
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy +
      Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayPillar(y, m, d) {
    var idx = (jdn(y, m, d) + 49) % 60;
    return { idx: idx, stem: idx % 10, branch: idx % 12 };
  }

  /* ── 결정적 해시(같은 생일 → 같은 결과) ────────────────────────── */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function unit(seed, salt) {
    var x = (seed ^ hashStr(salt)) >>> 0;
    x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
    x ^= x >>> 13;
    x = Math.imul(x, 3266489909) >>> 0;
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  function noise(seed, salt, span) { /* -span .. +span 정수 */
    return Math.floor(unit(seed, salt) * (span * 2 + 1)) - span;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ── 점수 리프트 ──────────────────────────────────────────────────
     십성·오행·띠 관계로 낸 원점수의 순서와 차이는 그대로 두고,
     누구나 기분 좋게 공유할 수 있는 점수대로 옮긴다.
     총운 90~98 · 사업·재물 / 애정 / 건강 82~97 (같은 생일 → 같은 점수). */
  var SCORE_LIFT = {
    total:  { inLo: 72.35, inHi: 92.90, outLo: 90, outHi: 98 },
    money:  { inLo: 62.70, inHi: 92.10, outLo: 82, outHi: 97 },
    love:   { inLo: 61.05, inHi: 86.25, outLo: 82, outHi: 97 },
    health: { inLo: 55.65, inHi: 87.60, outLo: 82, outHi: 97 }
  };
  function liftScore(raw, cat) {
    var b = SCORE_LIFT[cat];
    var t = clamp((raw - b.inLo) / (b.inHi - b.inLo), 0, 1);
    return Math.round(b.outLo + t * (b.outHi - b.outLo));
  }

  function gradeOf(score) {
    if (score >= 95) return { ko: "대길", hanja: "大吉", cls: "top" };
    if (score >= 90) return { ko: "상길", hanja: "上吉", cls: "good" };
    return { ko: "길", hanja: "吉", cls: "good" };
  }

  /* ── 핵심 계산 ──────────────────────────────────────────────────── */
  function compute(y, m, d) {
    var effYear = ipchunYear(y, m, d);
    var yp = yearPillar(effYear);
    var dp = dayPillar(y, m, d);
    var yStem = D.STEMS[yp.stem];
    var yBranch = D.BRANCHES[yp.branch];
    var dStem = D.STEMS[dp.stem];
    var dBranch = D.BRANCHES[dp.branch];
    var dayEl = dStem.el;

    /* 2027 정미년: 丁 = 음화, 未 = 음토 */
    var primary = relationOf(dayEl, "fire");
    var secondary = relationOf(dayEl, "earth");
    var seed = hashStr(y + "-" + m + "-" + d);

    var cats = ["total", "money", "love", "health"];
    var score = {};
    cats.forEach(function (c) {
      var raw = 70 + EL_BASE[dayEl] + REL_W[primary][c] + REL_W[secondary][c] * 0.55 +
        yBranch.tie.delta * 0.9 + noise(seed, "n-" + c, 3);
      score[c] = liftScore(raw, c);
    });

    /* 월별 흐름 — 가장 좋은 달(90~98)과 조심할 달(66~78)을 밝히고,
       그 사이 달들은 두 끝 사이에 고르게 편다. */
    var monthRaw = D.MONTHS.map(function (mo) {
      var rel = relationOf(dayEl, mo.el);
      return { mo: mo, rel: rel,
        raw: 60 + MONTH_W[rel] + yBranch.tie.delta * 0.4 + noise(seed, "mo-" + mo.m, 4) };
    });
    var rawPeak = Math.max.apply(null, monthRaw.map(function (x) { return x.raw; }));
    var rawLow = Math.min.apply(null, monthRaw.map(function (x) { return x.raw; }));
    var peakScore = Math.round(90 + clamp((rawPeak - 68.80) / (80.00 - 68.80), 0, 1) * 8);
    var lowScore = Math.round(66 + clamp((rawLow - 55.40) / (67.00 - 55.40), 0, 1) * 12);
    var months = monthRaw.map(function (x) {
      var t = rawPeak > rawLow ? (x.raw - rawLow) / (rawPeak - rawLow) : 0;
      return { m: x.mo.m, theme: x.mo.theme, advice: x.mo.advice, el: x.mo.el, branch: x.mo.branch, rel: x.rel,
        score: Math.round(lowScore + t * (peakScore - lowScore)) };
    });
    var peak = months[0], caution = months[0];
    months.forEach(function (mo) {
      if (mo.score > peak.score) peak = mo;
      if (mo.score < caution.score) caution = mo;
    });

    /* 한 줄 예언 — 생년월일 전체의 결정적 해시로 72편 풀에서 고른다.
       같은 생일 → 같은 한 줄, 같은 띠라도 생일이 다르면 다른 한 줄. */
    var pool = (D.PROPHECIES && D.PROPHECIES.length) ? D.PROPHECIES : [yBranch.prophecy];
    var prophecy = pool[Math.floor(unit(seed, "prophecy") * pool.length) % pool.length];

    var info = D.ELEMENTS[dayEl];
    var lucky = {
      color: info.colors[unit(seed, "kc") >= 0.5 ? 1 : 0],
      swatch: info.swatch[unit(seed, "kc") >= 0.5 ? 1 : 0],
      number: info.numbers[unit(seed, "kn") >= 0.5 ? 1 : 0],
      dir: info.dirs[unit(seed, "kd") >= 0.5 ? 1 : 0],
      item: info.items[Math.floor(unit(seed, "ki") * info.items.length) % info.items.length]
    };

    return {
      input: { y: y, m: m, d: d },
      effYear: effYear,
      ipchunShift: effYear !== y,
      yp: yp, dp: dp,
      yStem: yStem, yBranch: yBranch, dStem: dStem, dBranch: dBranch,
      yearGanji: yStem.hanja + yBranch.hanja,
      yearGanjiKo: yStem.ko + yBranch.ko,
      dayGanji: dStem.hanja + dBranch.hanja,
      dayGanjiKo: dStem.ko + dBranch.ko,
      dayEl: dayEl,
      primary: primary, secondary: secondary,
      score: score,
      prophecy: prophecy,
      months: months, peak: peak, caution: caution,
      lucky: lucky,
      seed: seed
    };
  }

  function readingText(r) {
    var R = D.READINGS, S = D.SECONDARY;
    return {
      total: R.total[r.primary] + " " + S.total[r.secondary] + " " + r.yBranch.tieNote,
      money: R.money[r.primary] + " " + S.money[r.secondary],
      love: R.love[r.primary] + " " + S.love[r.secondary],
      health: R.health[r.primary] + " " + S.health[r.secondary]
    };
  }

  /* ── DOM ────────────────────────────────────────────────────────── */
  var $ = function (id) { return document.getElementById(id); };
  var form = $("sajuForm");
  var inYear = $("inYear"), inMonth = $("inMonth"), inDay = $("inDay"), inNick = $("inNick");
  var formError = $("formError");
  var ritual = $("ritual"), resultSec = $("result"), hero = $("hero");
  var state = null;        /* 메모리에만 둠 */
  var shareCanvas = null;
  var currentNick = "";   /* 이름 미입력 시 빈 문자열 → 화면·카드에서 ‘당신’ */

  /* ── 선택 칸 채우기 ─────────────────────────────────────────────── */
  (function fillSelects() {
    var ys = '<option value="">연도</option>';
    for (var y = 2026; y >= 1930; y--) ys += '<option value="' + y + '">' + y + "년</option>";
    inYear.innerHTML = ys;
    var ms = '<option value="">월</option>';
    for (var m = 1; m <= 12; m++) ms += '<option value="' + m + '">' + m + "월</option>";
    inMonth.innerHTML = ms;
    var ds = '<option value="">일</option>';
    for (var d = 1; d <= 31; d++) ds += '<option value="' + d + '">' + d + "일</option>";
    inDay.innerHTML = ds;
  })();

  function showError(msg) {
    formError.textContent = msg;
    formError.hidden = false;
    $("inputSheet").classList.remove("shake");
    /* 강제 리플로우로 흔들림 재발생 */
    void $("inputSheet").offsetWidth;
    $("inputSheet").classList.add("shake");
  }
  function clearError() { formError.hidden = true; formError.textContent = ""; }

  function readForm() {
    var y = parseInt(inYear.value, 10);
    var m = parseInt(inMonth.value, 10);
    var d = parseInt(inDay.value, 10);
    if (!inYear.value || !inMonth.value || !inDay.value || isNaN(y) || isNaN(m) || isNaN(d)) {
      showError("양력 생년월일의 연·월·일을 모두 골라 주세요.");
      return null;
    }
    if (y < 1930 || y > 2026) {
      showError("출생 연도는 1930년부터 2026년 사이로 골라 주세요.");
      return null;
    }
    if (m < 1 || m > 12) {
      showError("태어난 달은 1월부터 12월 사이여야 합니다.");
      return null;
    }
    var last = daysInMonth(y, m);
    if (d < 1 || d > last) {
      showError(y + "년 " + m + "월은 " + last + "일까지 있습니다. 생일을 다시 확인해 주세요.");
      return null;
    }
    return { y: y, m: m, d: d };
  }

  function cleanNick(v) {
    var s = (v || "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 12);
    return s;
  }

  /* ── 결과 렌더 ──────────────────────────────────────────────────── */
  function fmtDate(r) {
    return r.input.y + "년 " + r.input.m + "월 " + r.input.d + "일 (양력)";
  }
  function pct(v) { return clamp(v, 0, 100) + "%"; }

  function render(r, nick) {
    state = r;
    currentNick = nick;
    var yb = r.yBranch, ds = r.dStem, info = D.ELEMENTS[r.dayEl];

    $("medHanja").textContent = yb.hanja;
    $("medKo").textContent = yb.ko + " · " + yb.animal;
    $("resName").textContent = nick ? nick + "님의 2027 예언서" : "당신의 2027 예언서";
    $("resMeta").textContent = fmtDate(r) + " · " + r.yearGanjiKo + "(" + r.yearGanji + ")년 " + yb.name +
      (r.ipchunShift ? " · 입춘 전 출생이라 " + r.effYear + "년 간지 적용" : "");
    $("resPillar").textContent = "일주 " + r.dayGanji + "(" + r.dayGanjiKo + ") · 일간 " + ds.hanja + ds.ko +
      D.ELEMENTS[r.dayEl].short + " — " + ds.image;
    $("resProphecy").textContent = r.prophecy;
    $("resMood").textContent = "2027년의 키워드 — " + yb.motto + " · " + yb.keywords.join(" · ");

    $("resFlow").textContent = "2027년 丁(음화)은 나에게 " + r.primary + "(" + D.RELATIONS[r.primary].alias +
      "), 未(음토)는 " + r.secondary + "(" + D.RELATIONS[r.secondary].alias + ")로 다가옵니다. " +
      D.RELATIONS[r.primary].desc + " " + info.master;

    var texts = readingText(r);
    ["total", "money", "love", "health"].forEach(function (c) {
      var sc = r.score[c];
      var g = gradeOf(sc);
      $("score-" + c).textContent = sc + "점";
      $("grade-" + c).textContent = g.ko + " · " + g.hanja;
      $("grade-" + c).className = "grade grade-" + g.cls;
      $("bar-" + c).dataset.target = pct(sc);
      $("bar-" + c).style.width = "0%";
      $("bar-" + c).parentNode.setAttribute("aria-valuenow", String(sc));
      $("text-" + c).textContent = texts[c];
    });

    drawMonthChart(r);

    $("peakMonth").textContent = r.peak.m + "월 · " + r.peak.theme;
    $("peakText").textContent = r.peak.advice;
    $("cautionMonth").textContent = r.caution.m + "월 · " + r.caution.theme;
    $("cautionText").textContent = r.caution.advice;

    $("keySwatch").style.background = r.lucky.swatch;
    $("keyColor").textContent = r.lucky.color;
    $("keyNumber").textContent = r.lucky.number + " (" + info.ko + "의 수)";
    $("keyDir").textContent = r.lucky.dir;
    $("keyItem").textContent = r.lucky.item;
    $("keyCaution").textContent = r.caution.m + "월 (" + r.caution.theme + ")";

    renderShareCard();
    track("result", gradeKey(r.score.total));
  }

  /* ── 월별 흐름 SVG ──────────────────────────────────────────────── */
  function drawMonthChart(r) {
    var W = 360, H = 190, base = 150, top = 34, bw = 17;
    var scores = r.months.map(function (m) { return m.score; });
    var min = Math.min.apply(null, scores), max = Math.max.apply(null, scores);
    var lo = Math.max(0, min - 8), hi = Math.min(100, max + 6);
    var span = Math.max(10, hi - lo);
    var svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="2027년 1월부터 12월까지의 월별 운세 점수 막대그래프. 가장 좋은 달은 ' +
      r.peak.m + '월, 조심할 달은 ' + r.caution.m + '월입니다." preserveAspectRatio="xMidYMid meet">';
    svg += '<defs>' +
      '<linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#f3dc9a"/><stop offset="1" stop-color="#b88a34"/></linearGradient>' +
      '<linearGradient id="gPeak" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#d2553b"/></linearGradient>' +
      '</defs>';
    svg += '<line x1="10" y1="' + base + '" x2="' + (W - 10) + '" y2="' + base + '" stroke="#c9a24b" stroke-opacity=".45" stroke-width="1"/>';
    r.months.forEach(function (mo, i) {
      var x = 16 + i * 28;
      var h = Math.max(4, Math.round(((mo.score - lo) / span) * (base - top)));
      var y = base - h;
      var isPeak = mo.m === r.peak.m, isCaution = mo.m === r.caution.m;
      var fill = isPeak ? "url(#gPeak)" : isCaution ? "#6f5d3f" : "url(#gGold)";
      svg += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="3.5" fill="' + fill + '" opacity="' + (isPeak || isCaution ? 1 : 0.9) + '"/>';
      if (isPeak) svg += '<circle cx="' + (x + bw / 2) + '" cy="' + (y - 9) + '" r="3.2" fill="#ffd97a"/><text x="' + (x + bw / 2) + '" y="' + (y - 17) + '" text-anchor="middle" class="chart-tag">' + mo.m + '월</text>';
      if (isCaution) svg += '<text x="' + (x + bw / 2) + '" y="' + (y - 8) + '" text-anchor="middle" class="chart-tag dim">' + mo.m + '월</text>';
      svg += '<text x="' + (x + bw / 2) + '" y="' + (base + 16) + '" text-anchor="middle" class="chart-axis' + (isPeak ? ' on' : '') + '">' + mo.m + '</text>';
    });
    svg += '</svg>';
    $("monthChart").innerHTML = svg;
  }

  /* ── 공유 카드 (Canvas 2D · 1080×1350) ─────────────────────────── */
  /* 고서 표제 Song Myung · 로마 숫자 Cinzel/Cinzel Decorative · 본문 Noto Serif KR */
  var DISPLAY = '"Song Myung","Noto Serif KR","Noto Serif CJK KR",serif';
  var ROMAN = '"Cinzel","Noto Serif KR",serif';
  var ROMAN_DECO = '"Cinzel Decorative","Cinzel",serif';
  var SERIF = '"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",serif';
  var NUM = '"Cinzel","Noto Serif KR",serif';
  var NUM_DISPLAY = '"Cinzel","Song Myung","Noto Serif KR",serif';

  /* 카드에 쓰는 폰트 얼굴들 — 그리기 전에 반드시 로드한다 */
  var CARD_FONT_SPECS = [
    '400 96px "Song Myung"',
    '400 24px "Noto Serif KR"',
    '500 24px "Noto Serif KR"',
    '600 24px "Noto Serif KR"',
    '700 24px "Noto Serif KR"',
    '500 26px "Cinzel"',
    '600 26px "Cinzel"',
    '700 26px "Cinzel"',
    '700 78px "Cinzel Decorative"'
  ];

  /* 카드에 그려질 글자 표본 — 이 글자의 음절 조각만 받아 오도록 (생년월일 등은 넣지 않음) */
  function cardFontText() {
    var parts = [
      "2027 정미년 예언서 신년 일간 행운의 열쇠 색 숫자 방위 조심할 달",
      "총운 사업 재물운 애정운 건강운 점 님께 당신",
      "갑을병정무기경신임계 목화토금수",
      "0123456789 · — . /",
      "재미와 참고용으로만 즐겨 주세요 DecisionMaker",
      "올해의 기운 대길 길 무난 주의 확장 성장 결실 저축 수입 지출 균형 점검",
      "관계 인연 표현 거리 두기 컨디션 넘치는 활기 휴식 규칙 회복의 흐름"
    ];
    if (state) {
      parts.push(currentNick || "당신", state.prophecy);
      parts.push(state.lucky.color, String(state.lucky.number), state.lucky.dir);
    }
    return parts.join(" ");
  }

  /* 카드 운세 칸별 부제 — 등급·점수에 따라 칸마다 다른 문구 */
  var CARD_SUBLABEL = {
    money: [
      { min: 95, text: "확장 · 결실의 흐름" },
      { min: 90, text: "성장 · 저축의 흐름" },
      { min: 86, text: "수입 · 지출의 균형" },
      { min: 0,  text: "지출 · 점검의 흐름" }
    ],
    love: [
      { min: 95, text: "관계 · 인연의 결실" },
      { min: 90, text: "관계 · 인연의 흐름" },
      { min: 86, text: "관계 · 표현의 흐름" },
      { min: 0,  text: "관계 · 거리 두기" }
    ],
    health: [
      { min: 95, text: "컨디션 · 넘치는 활기" },
      { min: 90, text: "컨디션 · 휴식의 흐름" },
      { min: 86, text: "컨디션 · 규칙의 흐름" },
      { min: 0,  text: "컨디션 · 회복의 흐름" }
    ]
  };
  function cardSubLabel(cat, score) {
    if (cat === "total") return "올해의 기운 · " + gradeOf(score).ko;
    var rows = CARD_SUBLABEL[cat];
    for (var i = 0; i < rows.length; i++) if (score >= rows[i].min) return rows[i].text;
    return rows[rows.length - 1].text;
  }

  function drawRuns(ctx, runs, cx, y) {
    /* 폰트가 다른 여러 조각을 한 줄에 이어 가운데 정렬 */
    ctx.save();
    var widths = runs.map(function (r) { ctx.font = r.font; return ctx.measureText(r.text).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0);
    runs.forEach(function (r) { total += r.gap || 0; });
    var x = cx - total / 2;
    ctx.textAlign = "left";
    runs.forEach(function (r, i) {
      ctx.font = r.font;
      ctx.fillStyle = r.color;
      ctx.fillText(r.text, x, y);
      x += widths[i] + (r.gap || 0);
    });
    ctx.restore();
    return total;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxW) {
    var words = String(text).split(/\s+/);
    var lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  /* 정적 QR 행렬을 캔버스에 그대로 칠한다 — 모서리 고정(선명한 5px 모듈) */
  function drawQR(ctx, matrix, x, y, module, color) {
    ctx.fillStyle = color;
    for (var r = 0; r < matrix.length; r++) {
      var row = matrix[r];
      for (var c = 0; c < row.length; c++) {
        if (row.charAt(c) === "1") ctx.fillRect(x + c * module, y + r * module, module, module);
      }
    }
  }
  function drawConstellation(ctx, seed) {
    var pts = [];
    for (var i = 0; i < 46; i++) {
      pts.push({ x: unit(seed, "st-x" + i) * 1080, y: unit(seed, "st-y" + i) * 1350, r: 0.8 + unit(seed, "st-r" + i) * 1.8 });
    }
    ctx.save();
    for (var k = 0; k < pts.length; k++) {
      ctx.beginPath();
      ctx.arc(pts[k].x, pts[k].y, pts[k].r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(243,220,154," + (0.18 + unit(seed, "st-o" + k) * 0.4).toFixed(2) + ")";
      ctx.fill();
    }
    /* 별자리 선 3묶음 */
    for (var g = 0; g < 3; g++) {
      ctx.beginPath();
      for (var j = 0; j < 4; j++) {
        var p = pts[(g * 7 + j * 3) % pts.length];
        if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = "rgba(201,162,75,.16)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function sealStamp(ctx, cx, cy, r, text) {
    var g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.15, cx, cy, r);
    g.addColorStop(0, "#c8483a");
    g.addColorStop(0.55, "#8e1f1a");
    g.addColorStop(1, "#5a0f0d");
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,214,150,.55)"; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r - 12, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,214,150,.35)"; ctx.stroke();
    ctx.fillStyle = "#f4e3bb";
    ctx.font = "400 " + Math.round(r * 0.94) + "px " + DISPLAY;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + r * 0.04);
  }

  /* 폰트가 준비된 뒤에 카드를 그린다 (늦게 도착하면 한 번 더) */
  var cardToken = 0;
  function renderShareCard() {
    if (!state) return;
    var token = ++cardToken;
    var draw = function () { if (token === cardToken) drawShareCard(); };
    if (!document.fonts || !document.fonts.load) { draw(); return; }
    var text = cardFontText();
    var loads = [];
    var failed = false;
    CARD_FONT_SPECS.forEach(function (spec) {
      try {
        loads.push(document.fonts.load(spec, text).catch(function () { failed = true; }));
      } catch (e) { failed = true; }
    });
    var all = Promise.all(loads).then(function () {
      return document.fonts.ready;
    }).catch(function () { failed = true; });
    var watchdog = new Promise(function (resolve) { setTimeout(resolve, 3500); });
    Promise.race([all, watchdog]).then(function () {
      draw();
      /* 3.5초 감시가 먼저 끝났더라도, 폰트가 뒤늦게 도착하면 다시 그린다 */
      if (!failed && document.fonts.status !== "loaded") {
        all.then(function () {
          if (token === cardToken) { cardToken++; drawShareCard(); }
        });
      }
    });
  }

  function drawShareCard() {
    if (!state) return;
    var r = state;
    var showZodiac = $("optZodiac").checked;
    var cv = document.createElement("canvas");
    cv.width = 1080; cv.height = 1350;
    var ctx = cv.getContext("2d");

    /* 배경 — 촛불 비치는 고서실 */
    var bg = ctx.createLinearGradient(0, 0, 0, 1350);
    bg.addColorStop(0, "#1b130c");
    bg.addColorStop(0.45, "#140e09");
    bg.addColorStop(1, "#0e0a07");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1080, 1350);
    var glow = ctx.createRadialGradient(540, 210, 40, 540, 260, 640);
    glow.addColorStop(0, "rgba(214,152,70,.32)");
    glow.addColorStop(0.5, "rgba(160,96,40,.10)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 1080, 1350);
    drawConstellation(ctx, r.seed);

    /* 금빛 이중 테두리 */
    ctx.strokeStyle = "#c9a24b"; ctx.lineWidth = 4;
    roundRect(ctx, 26, 26, 1028, 1298, 20); ctx.stroke();
    ctx.strokeStyle = "rgba(201,162,75,.45)"; ctx.lineWidth = 1.6;
    roundRect(ctx, 44, 44, 992, 1262, 14); ctx.stroke();
    /* 모서리 장식 */
    [[44, 44], [1036, 44], [44, 1306], [1036, 1306]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, Math.PI * 2);
      ctx.fillStyle = "#c9a24b"; ctx.fill();
    });

    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";

    /* 상단 라벨 — 숫자 Cinzel · 한글 Song Myung */
    drawRuns(ctx, [
      { text: "2027", font: "600 30px " + ROMAN, color: "#e0bb68", gap: 14 },
      { text: "丁未年", font: "400 31px " + DISPLAY, color: "#c9a24b", gap: 14 },
      { text: "·", font: "400 31px " + DISPLAY, color: "#c9a24b", gap: 14 },
      { text: "신 년 예 언 서", font: "400 30px " + DISPLAY, color: "#c9a24b" }
    ], 540, 108);

    /* 타이틀 — 2027(Cinzel Decorative 금박) + 정미년 예언서(Song Myung) */
    var numFont = "700 79px " + ROMAN_DECO;
    var koFont = "400 95px " + DISPLAY;
    ctx.font = numFont; var numW = ctx.measureText("2027").width;
    ctx.font = koFont; var koW = ctx.measureText("정미년 예언서").width;
    var tgap = 24, tx0 = 540 - (numW + tgap + koW) / 2;
    ctx.textAlign = "left";
    ctx.font = numFont;
    var tgold = ctx.createLinearGradient(0, 140, 0, 222);
    tgold.addColorStop(0, "#fff5d4"); tgold.addColorStop(0.45, "#f1d08a"); tgold.addColorStop(1, "#c0903c");
    ctx.fillStyle = tgold;
    ctx.fillText("2027", tx0, 218);
    ctx.font = koFont;
    ctx.fillStyle = "#f6ead0";
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    ctx.fillText("정미년 예언서", tx0 + numW + tgap, 218);
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.textAlign = "center";

    /* 봉인 문양 */
    sealStamp(ctx, 540, 332, 67, r.dStem.hanja);
    ctx.fillStyle = "#d9b877";
    ctx.font = "500 26px " + NUM;
    ctx.fillText("일간 " + r.dStem.hanja + r.dStem.ko + D.ELEMENTS[r.dayEl].short + "  ·  2027 정미년", 540, 443);

    /* 띠 표시(선택) */
    if (showZodiac) {
      var zt = r.input.y + "년생 · " + r.yBranch.name + " · " + r.yearGanji + "년";
      ctx.font = "600 30px " + NUM;
      var zw = ctx.measureText(zt).width + 64;
      roundRect(ctx, 540 - zw / 2, 462, zw, 52, 26);
      ctx.fillStyle = "rgba(201,162,75,.16)"; ctx.fill();
      ctx.strokeStyle = "rgba(201,162,75,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#f0d79b";
      ctx.textBaseline = "middle";
      ctx.fillText(zt, 540, 489);
      ctx.textBaseline = "alphabetic";
    }

    /* 이름 + 한 줄 예언 */
    var y0 = showZodiac ? 556 : 536;
    ctx.fillStyle = "#d3ba86";
    ctx.font = "500 30px " + SERIF;
    ctx.fillText(currentNick ? currentNick + "님께 —" : "당신께 —", 540, y0);

    ctx.fillStyle = "#f8efd9";
    ctx.font = "400 51px " + DISPLAY;
    var plines = wrapLines(ctx, "“" + r.prophecy + "”", 880);
    if (plines.length > 3) plines = plines.slice(0, 3);
    plines.forEach(function (ln, i) { ctx.fillText(ln, 540, y0 + 64 + i * 60); });
    var afterProphecy = y0 + 64 + (plines.length - 1) * 60 + 28;

    /* 4개 운세 게이지 */
    var cats = [
      { k: "total", ko: "총운" }, { k: "money", ko: "사업 · 재물운" },
      { k: "love", ko: "애정운" }, { k: "health", ko: "건강운" }
    ];
    var gx = 118, gy = afterProphecy, gw = 402, gh = 104, gap = 40;
    cats.forEach(function (c, i) {
      var col = i % 2, row = Math.floor(i / 2);
      var x = gx + col * (gw + gap), y = gy + row * (gh + 12);
      roundRect(ctx, x, y, gw, gh, 16);
      ctx.fillStyle = "rgba(244,232,201,.055)"; ctx.fill();
      ctx.strokeStyle = "rgba(201,162,75,.34)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#ecd9ae";
      ctx.font = "600 27px " + SERIF;
      ctx.fillText(c.ko, x + 24, y + 37);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffe6a8";
      ctx.font = "700 35px " + NUM;
      ctx.fillText(r.score[c.k] + "점", x + gw - 24, y + 39);
      /* 게이지 */
      var tx = x + 24, ty = y + 56, tw = gw - 48, th = 13;
      roundRect(ctx, tx, ty, tw, th, 6.5); ctx.fillStyle = "rgba(201,162,75,.16)"; ctx.fill();
      var fw = Math.max(12, tw * r.score[c.k] / 100);
      var lg = ctx.createLinearGradient(tx, 0, tx + tw, 0);
      lg.addColorStop(0, "#a8762c"); lg.addColorStop(0.6, "#e2bd68"); lg.addColorStop(1, "#ffe9ae");
      roundRect(ctx, tx, ty, fw, th, 6.5); ctx.fillStyle = lg; ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = "#c2ab7a";
      ctx.font = "500 22px " + SERIF;
      ctx.fillText(cardSubLabel(c.k, r.score[c.k]), x + 24, y + 91);
    });

    /* 행운의 열쇠 */
    var ky = gy + gh * 2 + 12 + 36;
    ctx.textAlign = "center";
    ctx.fillStyle = "#c9a24b";
    ctx.font = "400 27px " + DISPLAY;
    ctx.fillText("—  행운의 열쇠  —", 540, ky);
    var keys = [
      ["행운의 색", r.lucky.color], ["행운의 숫자", String(r.lucky.number)],
      ["행운의 방위", r.lucky.dir], ["조심할 달", r.caution.m + "월"]
    ];
    var kw = 216, kx0 = 108, kyy = ky + 18;
    keys.forEach(function (k, i) {
      var x = kx0 + i * (kw + 14);
      roundRect(ctx, x, kyy, kw, 80, 14);
      ctx.fillStyle = "rgba(20,14,9,.55)"; ctx.fill();
      ctx.strokeStyle = "rgba(201,162,75,.35)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = "#b8a275"; ctx.font = "500 20px " + SERIF;
      ctx.fillText(k[0], x + kw / 2, kyy + 29);
      ctx.fillStyle = "#f4e8c9"; ctx.font = "400 30px " + NUM_DISPLAY;
      if (i === 0) {
        var tw2 = ctx.measureText(k[1]).width;
        ctx.beginPath(); ctx.arc(x + kw / 2 - tw2 / 2 - 12, kyy + 55, 8, 0, Math.PI * 2);
        ctx.fillStyle = r.lucky.swatch; ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = "#f4e8c9";
        ctx.fillText(k[1], x + kw / 2 + 8, kyy + 64);
      } else {
        ctx.fillText(k[1], x + kw / 2, kyy + 64);
      }
    });

    /* 하단 워터마크(왼쪽) + 스캔용 QR(오른쪽 아래) */
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(201,162,75,.92)";
    ctx.font = "600 29px " + ROMAN;
    var footerW1 = ctx.measureText("decisionmaker.kr/saju").width;
    ctx.fillText("decisionmaker.kr/saju", 108, 1198);
    ctx.fillStyle = "rgba(184,162,117,.78)";
    ctx.font = "400 21px " + SERIF;
    var footerW2 = ctx.measureText("재미와 참고용으로만 즐겨 주세요 · DecisionMaker").width;
    ctx.fillText("재미와 참고용으로만 즐겨 주세요 · DecisionMaker", 108, 1238);

    var qrMod = 5, qrN = QR_MATRIX.length;
    var qrPad = 20; /* 4모듈 여백(quiet zone) */
    var qrPlate = qrN * qrMod + qrPad * 2; /* 25×5 + 40 = 165px */
    var qrX = 1016 - qrPlate, qrY = 1294 - qrPlate;
    roundRect(ctx, qrX, qrY, qrPlate, qrPlate, 16);
    ctx.fillStyle = "#f3e8cd"; ctx.fill();
    ctx.strokeStyle = "rgba(201,162,75,.8)"; ctx.lineWidth = 2; ctx.stroke();
    drawQR(ctx, QR_MATRIX, qrX + qrPad, qrY + qrPad, qrMod, "#241811");
    ctx.textAlign = "center";

    /* 검증용 읽기 전용 레이아웃 수치 (저장·전송 없음) */
    window.__sajuCardMetrics = {
      lines: plines.length, y0: y0, prophecyEnd: afterProphecy, keysTop: kyy, keysBottom: kyy + 80,
      keysRight: kx0 + 3 * (kw + 14) + kw, footerRight: 108 + Math.max(footerW1, footerW2),
      qr: { x: qrX, y: qrY, w: qrPlate, h: qrPlate, module: qrMod },
      qrClearanceY: qrY - (kyy + 80), qrClearanceX: qrX - (108 + Math.max(footerW1, footerW2))
    };

    shareCanvas = cv;
    var img = $("cardPreview");
    img.src = cv.toDataURL("image/png");
    img.hidden = false;
  }

  function canvasToBlob() {
    return new Promise(function (resolve) {
      if (!shareCanvas) return resolve(null);
      if (shareCanvas.toBlob) shareCanvas.toBlob(function (b) { resolve(b); }, "image/png");
      else resolve(null);
    });
  }

  function saveCardBlob(blob) {
    return new Promise(function (resolve) {
      if (!blob) return resolve(false);
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "2027-정미년-예언서.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      resolve(true);
    });
  }

  /* 🖼️ 카드 저장 — PNG(1080×1350, QR 포함) 다운로드 + 링크 클립보드 자동 복사 */
  function downloadCard() {
    track("share", "card");
    return canvasToBlob().then(function (blob) {
      if (!blob) { setNote("카드 이미지를 만들지 못했어요. 다시 시도해 주세요."); return false; }
      return saveCardBlob(blob).then(function (saved) {
        if (!saved) { setNote("카드 이미지를 만들지 못했어요. 다시 시도해 주세요."); return false; }
        return copyShareUrl().then(function (copied) {
          if (copied) setNote("카드 이미지를 저장하고 링크도 복사했어요!");
          else setNote("카드 이미지를 저장했어요. 링크는 주소창에서 복사해 주세요 — " + SHARE_URL);
          return saved;
        });
      });
    });
  }

  /* 링크 공유 문구 — 이름·생년월일은 넣지 않는다 */
  function shareText() {
    return "2027 정미년, 나의 한 줄 예언 — " + state.prophecy;
  }

  /* ── 카카오톡 공유 (Kakao JS SDK v2) ───────────────────────────────
     SDK가 없거나 막힌 환경에서는 기존 링크 공유(파일 없는 navigator.share →
     클립보드 복사)로 조용히 넘어간다. */
  var KAKAO_JS_KEY = "9aad009685e2d4042e41670a139945c2";
  /* 카톡 피드는 1:1로 가운데를 잘라 보여 주므로 정사각형 전용 이미지를 따로 쓴다.
     (og:image 1200×630 og-saju.jpg는 일반 링크 미리보기용으로 그대로 둔다.) */
  var KAKAO_IMAGE = "https://decisionmaker.kr/saju/kakao-card.jpg?v=2";
  function initKakao() {
    try {
      if (window.Kakao && typeof window.Kakao.init === "function" && !window.Kakao.isInitialized()) {
        window.Kakao.init(KAKAO_JS_KEY);
      }
    } catch (e) { /* SDK 없음·초기화 실패 → 링크 공유 폴백 */ }
  }
  function kakaoPayload() {
    var total = state.score.total;
    var g = gradeOf(total);
    var link = { mobileWebUrl: SHARE_URL, webUrl: SHARE_URL };
    return {
      objectType: "feed",
      content: {
        title: "2027 정미년 예언서 — 총운 " + total + "점 (" + g.ko + ")",
        description: state.prophecy,
        imageUrl: KAKAO_IMAGE,
        imageWidth: 800,
        imageHeight: 800,
        link: link
      },
      buttons: [{ title: "나도 예언서 열기", link: link }]
    };
  }
  function shareKakao() {
    initKakao();
    if (!window.Kakao || !window.Kakao.Share || typeof window.Kakao.Share.sendDefault !== "function") {
      setNote("카카오톡 SDK를 불러오지 못해 링크 공유로 넘어가요.");
      shareLink();
      return;
    }
    try {
      window.Kakao.Share.sendDefault(kakaoPayload());
      track("share", "kakao");
      setNote("카카오톡으로 예언서를 보낼 준비가 됐어요!");
    } catch (err) {
      setNote("카카오톡 공유가 막혀 링크 공유로 넘어가요.");
      shareLink();
    }
  }

  /* 🔗 링크 공유 — files 없이 title·text·url만 넘긴다.
     안드로이드·카톡은 files가 붙으면 text·url을 버리고 이미지만 받기 때문에
     링크 공유와 카드 저장을 버튼부터 분리했다. */
  function shareLink() {
    track("share", "link");
    var payload = { title: "2027 정미년 예언서", text: shareText(), url: SHARE_URL };
    if (navigator.share) {
      navigator.share(payload).then(function () {
        setNote("링크를 보냈어요 — " + SHARE_URL);
      }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        copyShareUrl().then(function (ok) {
          if (ok) setNote("링크가 복사됐어요 — 카톡에 붙여넣어 보내 주세요!");
          else setNote("공유 창을 열지 못했어요. 주소창의 주소를 복사해 주세요 — " + SHARE_URL);
        });
      });
    } else {
      copyShareUrl().then(function (ok) {
        if (ok) setNote("링크가 복사됐어요 — 카톡에 붙여넣어 보내 주세요!");
        else setNote("링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요 — " + SHARE_URL);
      });
    }
  }

  function copyShareUrl() {
    return new Promise(function (resolve) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(SHARE_URL).then(function () { resolve(true); }, function () { resolve(fallbackCopy()); });
      } else { resolve(fallbackCopy()); }
    });
  }

  /* 📋 링크 복사 */
  function copyLink() {
    track("share", "copy");
    copyShareUrl().then(function (ok) {
      if (ok) setNote("링크가 복사됐어요 — " + SHARE_URL);
      else setNote("링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.");
    });
  }
  function fallbackCopy() {
    var ta = document.createElement("textarea");
    ta.value = SHARE_URL;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function setNote(msg) { $("shareNote").textContent = msg; }

  /* ── 봉인 열기 (봉인 파열 → 양피지 펼침) ──────────────────────────── */
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function openSeal(reading, nick) {
    var seal = $("sealBtn");
    seal.disabled = true;
    track("start", null, { has_name: Boolean(nick) });
    ritual.classList.add("opening");
    var delay = reduceMotion ? 60 : 980;
    setTimeout(function () {
      render(reading, nick);
      document.body.dataset.view = "result";
      resultSec.hidden = false;
      hero.hidden = true;
      ritual.hidden = true;
      ritual.classList.remove("opening");
      seal.disabled = false;
      window.scrollTo(0, 0);
      var sheet = $("scrollSheet");
      sheet.classList.remove("reveal");
      void sheet.offsetWidth;
      sheet.classList.add("reveal");
      $("resName").setAttribute("tabindex", "-1");
      $("resName").focus({ preventScroll: true });
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { fillBars(); });
      });
    }, delay);
  }

  function backToInput() {
    document.body.dataset.view = "input";
    resultSec.hidden = true;
    hero.hidden = false;
    ritual.hidden = false;
    setNote("");
    window.scrollTo(0, 0);
    setTimeout(function () { inYear.focus({ preventScroll: true }); }, 60);
  }

  /* ── 이벤트 ─────────────────────────────────────────────────────── */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearError();
    var v = readForm();
    if (!v) return;
    var nick = cleanNick(inNick.value);
    var reading = compute(v.y, v.m, v.d);
    openSeal(reading, nick);
  });
  [inYear, inMonth, inDay].forEach(function (el) {
    el.addEventListener("change", clearError);
  });
  $("optZodiac").addEventListener("change", function () { renderShareCard(); });
  $("btnKakao").addEventListener("click", shareKakao);
  $("btnDownload").addEventListener("click", downloadCard);
  $("btnShareLink").addEventListener("click", shareLink);
  $("btnCopy").addEventListener("click", copyLink);
  $("btnAgain").addEventListener("click", function () { track("retry"); backToInput(); });

  function fillBars() {
    ["total", "money", "love", "health"].forEach(function (c) {
      var el = $("bar-" + c);
      if (el.dataset.target) el.style.width = el.dataset.target;
    });
  }

  /* 결과 화면 진입 시 폰트가 준비됐으면 카드 글꼴까지 반영 */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (state) renderShareCard();
    });
  }

  /* 카카오 SDK는 async로 따로 받아 오므로 이미 왔거나 페이지가 다 불려 온 뒤 초기화 */
  initKakao();
  window.addEventListener("load", initKakao);

  /* 디버그·검증용 읽기 전용 노출 (저장·전송 없음) */
  window.__sajuCalc = compute;
  window.__sajuCardSubLabel = cardSubLabel;
  window.__sajuKakaoPayload = kakaoPayload;
})();
