/* ────────────────────────────────────────────────────────────────────────
   2027 정미년 궁합 — 정적 궁합 엔진 (100% 브라우저 계산 · 서버/AI 호출 0)
   12띠 관계(육합·삼합·방합·상생·평합·상충·원진·상해) × 일간 오행 상생·상극 ×
   2027 정미년(붉은 양의 해) 화(火)·토(土) 기운 조합으로 점수와 문장을 고른다.
   · 같은 두 생년월일 → 언제나 같은 결과 (결정적 해시)
   · 순서를 바꿔 넣어도(나↔상대) 총점·세부점수·문장이 똑같다 (대칭)
   · 생년월일·이름은 어떤 저장·전송에도 쓰지 않는다
   ──────────────────────────────────────────────────────────────────────── */
window.SAJU_COMPAT_ENGINE = (function () {
  "use strict";

  var GEN = { wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood" };
  var CTRL = { wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood" };
  var EL_ORDER = ["wood", "fire", "earth", "metal", "water"];

  /* ── 날짜 도구 (saju-data.js 와 같은 규칙: 입춘 2월 4일 경계) ─────── */
  function ipchunYear(y, m, d) {
    return (m < 2 || (m === 2 && d < 4)) ? y - 1 : y;
  }
  function yearBranch(y, m, d) {
    var idx = ((((ipchunYear(y, m, d) - 4) % 60) + 60) % 60);
    return idx % 12;
  }
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy +
      Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayStem(y, m, d) {
    var idx = (jdn(y, m, d) + 49) % 60;
    return idx % 10;
  }

  /* ── 결정적 해시 ───────────────────────────────────────────────── */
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
  function noise(seed, salt, span) {
    return Math.floor(unit(seed, salt) * (span * 2 + 1)) - span;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ── 12지 관계 표 (지지 인덱스: 子0 丑1 寅2 卯3 辰4 巳5 午6 未7 申8 酉9 戌10 亥11) ── */
  var COMBINE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];           /* 육합(六合) */
  var TRIPLE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];                /* 삼합(三合) */
  var BANG = [[2, 3, 4], [5, 6, 7], [8, 9, 10], [11, 0, 1]];                  /* 방합(方合) */
  var CLASH = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];             /* 상충(相沖) */
  var WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];            /* 원진(怨嗔) */
  var HARM = [[2, 5], [3, 4], [8, 11], [9, 10]];                              /* 상해(相害) */

  function isPair(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)) return true;
    }
    return false;
  }
  function inGroup(groups, a, b) {
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (a !== b && g.indexOf(a) >= 0 && g.indexOf(b) >= 0) return true;
    }
    return false;
  }

  /* 두 띠의 관계 — 순서와 무관한 대칭 판정 */
  function branchTie(a, b, D) {
    if (a === b) return { code: "same", label: "평합(平和)", hanja: "和", score: 2.5, tone: "good" };
    if (isPair(COMBINE, a, b)) return { code: "combine", label: "육합(六合)", hanja: "合", score: 5, tone: "good" };
    if (inGroup(TRIPLE, a, b)) return { code: "triple", label: "삼합(三合)", hanja: "合", score: 4, tone: "good" };
    if (inGroup(BANG, a, b)) return { code: "bang", label: "방합(方合)", hanja: "合", score: 3.5, tone: "good" };
    if (isPair(CLASH, a, b)) return { code: "clash", label: "상충(相沖)", hanja: "沖", score: -3, tone: "warn" };
    if (isPair(WONJIN, a, b)) return { code: "wonjin", label: "원진(怨嗔)", hanja: "嗔", score: -2, tone: "warn" };
    if (isPair(HARM, a, b)) return { code: "harm", label: "상해(相害)", hanja: "害", score: -1, tone: "warn" };
    var ea = D.BRANCHES[a].el, eb = D.BRANCHES[b].el;
    if (GEN[ea] === eb || GEN[eb] === ea) return { code: "gen", label: "상생(相生)", hanja: "生", score: 3, tone: "good" };
    return { code: "neutral", label: "평온(平穩)", hanja: "穩", score: 1, tone: "neutral" };
  }

  /* 일간 오행 두 개의 관계 — 상생·상극·같은 기운 (대칭) */
  function elemPair(ea, eb) {
    if (ea === eb) return { code: "same", score: 1.5, label: "같은 기운" };
    if (GEN[ea] === eb || GEN[eb] === ea) return { code: "gen", score: 2.5, label: "상생" };
    return { code: "ctrl", score: -1.5, label: "상극" };
  }
  function relationOf(me, other) {
    if (me === other) return "비겁";
    if (GEN[me] === other) return "식상";
    if (CTRL[me] === other) return "재성";
    if (CTRL[other] === me) return "관성";
    return "인성";
  }
  /* 2027 정미년(丁 화 · 未 토)과 내 일간의 인연 점수 */
  var AFF_2027 = { 식상: 1.5, 재성: 1.5, 인성: 1.5, 비겁: 0.5, 관성: 0 };

  /* ── 점수 리프트 (후한 점수 정책) ─────────────────────────────────
     총 궁합 80~98점 · 세부 3지표 78~97점. 원점수의 순서와 차이는 그대로 두고
     누구나 기분 좋게 공유할 수 있는 점수대로 옮긴다. */
  var LIFT = {
    chem:      { inLo: 59.5, inHi: 85.0, outLo: 78, outHi: 97 },
    synergy:   { inLo: 63.5, inHi: 82.5, outLo: 78, outHi: 97 },
    stability: { inLo: 62.5, inHi: 82.5, outLo: 78, outHi: 97 },
    total:     { inLo: 63.0, inHi: 86.0, outLo: 80, outHi: 98 }
  };
  function liftScore(raw, cat) {
    var b = LIFT[cat];
    var t = clamp((raw - b.inLo) / (b.inHi - b.inLo), 0, 1);
    return Math.round(b.outLo + t * (b.outHi - b.outLo));
  }

  function gradeOf(total) {
    if (total >= 94) return { key: "top", ko: "천생연분", hanja: "天作之合", cls: "top" };
    if (total >= 88) return { key: "great", ko: "아주 좋음", hanja: "上上緣", cls: "good" };
    return { key: "good", ko: "좋은 인연", hanja: "良緣", cls: "good" };
  }

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function personInfo(p, D, sortedEls) {
    var b = yearBranch(p.y, p.m, p.d);
    var br = D.BRANCHES[b];
    var dsi = dayStem(p.y, p.m, p.d);
    var ds = D.STEMS[dsi];
    var fireRel = relationOf(ds.el, "fire");
    var earthRel = relationOf(ds.el, "earth");
    return {
      branch: b, branchHanja: br.hanja, branchKo: br.ko, animal: br.animal, branchName: br.name,
      branchEl: br.el, tie2027: br.tie,
      dayStemHanja: ds.hanja, dayStemKo: ds.ko, dayEl: ds.el, dayElInfo: D.ELEMENTS[ds.el],
      rel2027: { fire: fireRel, earth: earthRel },
      aff2027: (AFF_2027[fireRel] + AFF_2027[earthRel]) / 2
    };
  }

  function elemText(ea, eb, D) {
    if (ea === eb) return "같은 " + D.ELEMENTS[ea].ko;
    var a = EL_ORDER.indexOf(ea) <= EL_ORDER.indexOf(eb) ? ea : eb;
    var b = a === ea ? eb : ea;
    return D.ELEMENTS[a].ko + "과 " + D.ELEMENTS[b].ko;
  }

  /* ── 핵심 계산: computeCompat(내 생일, 상대 생일, 관계, SAJU_DATA, SAJU_COMPAT) ── */
  function computeCompat(a, b, relKey, D, C) {
    var rel = (C.RELATIONS[relKey] ? relKey : "couple");
    var R = C.RELATIONS[rel];

    var ka = a.y + "-" + pad2(a.m) + "-" + pad2(a.d);
    var kb = b.y + "-" + pad2(b.m) + "-" + pad2(b.d);
    var loKey = ka <= kb ? ka : kb;
    var hiKey = ka <= kb ? kb : ka;
    /* 시드는 날짜 순서와 무관(정렬) → 나↔상대를 바꿔도 똑같은 결과 */
    var seed = hashStr(loKey + "|" + hiKey + "|" + rel);

    var A = personInfo(a, D), B = personInfo(b, D);
    var bt = branchTie(A.branch, B.branch, D);
    var ep = elemPair(A.dayEl, B.dayEl);
    var tie27 = (A.tie2027.delta + B.tie2027.delta) / 2;
    var aff = (A.aff2027 + B.aff2027) / 2;

    var chemRaw = 70 + bt.score * 1.7 + ep.score * 1.2 + noise(seed, "chem", 3);
    var synRaw = 70 + bt.score * 0.9 + ep.score * 1.0 + aff * 2.0 + noise(seed, "syn", 3);
    var stabRaw = 70 + bt.score * 1.2 + (ep.code === "same" ? 2 : (ep.code === "gen" ? 1 : 0)) +
      tie27 * 0.45 + noise(seed, "stab", 3);
    var totalRaw = 0.34 * chemRaw + 0.34 * synRaw + 0.32 * stabRaw +
      bt.score * 0.6 + tie27 * 0.25 + noise(seed, "total", 2);

    var score = {
      chem: liftScore(chemRaw, "chem"),
      synergy: liftScore(synRaw, "synergy"),
      stability: liftScore(stabRaw, "stability"),
      total: liftScore(totalRaw, "total")
    };
    var grade = gradeOf(score.total);

    var headline = R.headlines[Math.floor(unit(seed, "headline") * R.headlines.length) % R.headlines.length];
    var flowTpl = R.flows[Math.floor(unit(seed, "flow") * R.flows.length) % R.flows.length];
    var flow = flowTpl.replace("{tie}", bt.label).replace("{el}", elemText(A.dayEl, B.dayEl, D));

    var ns = R.synergies.length;
    var i1 = Math.floor(unit(seed, "syn-1") * ns) % ns;
    var i2 = Math.floor(unit(seed, "syn-2") * (ns - 1)) % (ns - 1);
    if (i2 >= i1) i2++;
    var synergy = [R.synergies[i1], R.synergies[i2]];

    var caution = R.cautions[Math.floor(unit(seed, "caution") * R.cautions.length) % R.cautions.length];

    var L = C.LUCKY;
    var lucky = {
      place: L.place[Math.floor(unit(seed, "lk-place") * L.place.length) % L.place.length],
      activity: L.activity[Math.floor(unit(seed, "lk-act") * L.activity.length) % L.activity.length],
      time: L.time[Math.floor(unit(seed, "lk-time") * L.time.length) % L.time.length]
    };

    return {
      rel: rel,
      input: { a: { y: a.y, m: a.m, d: a.d }, b: { y: b.y, m: b.m, d: b.d } },
      a: A, b: B,
      tie: bt,
      elem: { code: ep.code, score: ep.score, label: ep.label, text: elemText(A.dayEl, B.dayEl, D) },
      tie2027: tie27,
      score: score,
      grade: grade,
      headline: headline,
      flow: flow,
      synergy: synergy,
      caution: caution,
      lucky: lucky,
      seed: seed
    };
  }

  function subText(cat, score, C) {
    var rows = C.SUB_TEXT[cat] || [];
    for (var i = 0; i < rows.length; i++) if (score >= rows[i].min) return rows[i].text;
    return rows.length ? rows[rows.length - 1].text : "";
  }

  return {
    computeCompat: computeCompat,
    subText: subText,
    gradeOf: gradeOf,
    branchTie: branchTie,
    elemPair: elemPair,
    yearBranch: yearBranch,
    dayStem: dayStem,
    _LIFT: LIFT
  };
})();
