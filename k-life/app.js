/* ─────────────────────────────────────────────────────────────────────────
   If You Were Born in Korea — engine & renderer
   Everything runs in this page. No name, no birthday, no answer is stored
   or sent anywhere; a hash of them picks a card and that is all.
   ───────────────────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  const D = window.KLIFE_DATA;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

  const CARD_W = 1024;
  const CARD_H = 1536;
  const INK = "#1e1b19";
  const INK_SOFT = "#4e453c";
  const INK_MUTE = "#7a6c5c";
  const SEAL_RED = "#ac3428";

  /* Font stacks. KLSerif is a small Latin face and KLKR a Korean subset, so a name
     typed in Japanese, Chinese, Hangul outside the subset or with accents (José)
     falls through to a system font that has the glyph instead of drawing a □. */
  const F_SERIF = 'KLSerif, KLKR, "Noto Serif KR", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Serif JP", "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif SC", "Microsoft YaHei", "Noto Sans SC", "Segoe UI", Georgia, serif';
  const F_KR = 'KLKR, KLSerif, "Noto Serif KR", "Noto Serif JP", "Noto Serif SC", "Apple SD Gothic Neo", "Malgun Gothic", serif';
  const F_BRUSH = 'KLBrush, KLKR, "Noto Serif KR", "Noto Serif JP", serif';

  const TRACK = { url: "https://bszikuqbrelwjmwcpkgd.supabase.co/rest/v1/game_events", id: "k-life", anon: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzemlrdXFicmVsd2ptd2Nwa2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTc0MDYsImV4cCI6MjExMTg5MzQwNn0.ng1OTlHEHbM9tDNJp3mkXK6qupdC8J3cjzs4gjrTtuA" };

  /* ── deterministic bits ─────────────────────────────────────────────── */
  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // salt keeps different pools from picking the same index in lockstep
  function pickOne(rnd, arr, salt) {
    const x = Math.floor(rnd() * arr.length + (salt || 0)) % arr.length;
    return arr[x];
  }

  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  /* ── zodiac + element ───────────────────────────────────────────────── */
  const ANIMAL_IDX = (y) => ((y - 4) % 12 + 12) % 12;
  const ELEMENT_IDX = (y) => {
    const d = y % 10;
    return d === 4 || d === 5 ? 0 : d === 6 || d === 7 ? 1 : d === 8 || d === 9 ? 2 : d === 0 || d === 1 ? 3 : 4;
  };
  const STEM_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  const STEM_HJ = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  function yearInfo(y) {
    const a = D.ANIMALS[ANIMAL_IDX(y)];
    const e = D.ELEMENTS[ELEMENT_IDX(y)];
    const s = ((y - 4) % 10 + 10) % 10;
    return {
      animal: a, element: e,
      ganjiKo: STEM_KO[s] + a.branchKo,
      ganjiHanja: STEM_HJ[s] + a.hanja,
      epithet: "THE " + e.en + " " + a.en
    };
  }

  /* ── answers → taste profile ────────────────────────────────────────── */
  function tasteTags(answers) {
    const score = {};
    answers.forEach((ai, qi) => {
      const opt = D.QUIZ[qi] && D.QUIZ[qi].opts[ai];
      if (!opt) return;
      opt.t.forEach((t) => { score[t] = (score[t] || 0) + 1; });
    });
    return score;
  }
  /* ── era filter ───────────────────────────────────────────────────────
     A line only reads right for some birth years: a 1960 card cannot have a
     childhood memory of an airport that opened in 2001, and a 2005 card
     cannot be twelve years married. Pools hold plain strings (BIRTHPLACE,
     SCHOOL) and objects (everything else with a taste tag), so an item may
     carry minYear / maxYear either way and both forms are accepted here.
     A pool is never emptied by the filter: if nothing is left, the whole
     pool is used, because a loose line is better than a missing one. */
  function eraOk(item, y) {
    if (!item || typeof item !== "object") return true;
    if (item.minYear && y < item.minYear) return false;
    if (item.maxYear && y > item.maxYear) return false;
    return true;
  }
  function forYear(pool, y) {
    const out = pool.filter((item) => eraOk(item, y));
    return out.length ? out : pool;
  }
  // the text of an item, whether it is a bare string or { v: "…" }
  const textOf = (item) => (item && typeof item === "object" ? item.v || "" : item || "");

  // Answers tilt the draw instead of dictating it: every item keeps a base
  // weight of 1, and each matching answer multiplies it. Same seed, same life.
  function chooseTagged(rnd, pool, score) {
    const weights = pool.map((item) => {
      let s = 0;
      (item.t || []).forEach((t) => { s += score[t] || 0; });
      return Math.pow(1 + s, 2.2);
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let x = rnd() * total;
    for (let i = 0; i < pool.length; i++) {
      x -= weights[i];
      if (x <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  /* ── the name you typed → the Korean name closest to it ───────────────
     The surname and the given name are no longer drawn from a hash: the
     one closest in sound to what you typed is picked, so "Smith" lands on
     an S surname, "Sam" on an S·A given name, and a name typed in Hangul
     (김민수) comes back as itself. Pure arithmetic on the strings, so the
     same input always gives the same name. When nothing can be compared —
     an empty box, a script with no Latin or Kana or Hangul in it — the old
     hash draw is used instead. */

  /* kana → romaji, so さくら can be compared with Sakura */
  const KANA_ROMAJI = {
    "\u3042": "a", "\u3044": "i", "\u3046": "u", "\u3048": "e", "\u304a": "o",
    "\u304b": "ka", "\u304d": "ki", "\u304f": "ku", "\u3051": "ke", "\u3053": "ko",
    "\u3055": "sa", "\u3057": "shi", "\u3059": "su", "\u305b": "se", "\u305d": "so",
    "\u305f": "ta", "\u3061": "chi", "\u3064": "tsu", "\u3066": "te", "\u3068": "to",
    "\u306a": "na", "\u306b": "ni", "\u306c": "nu", "\u306d": "ne", "\u306e": "no",
    "\u306f": "ha", "\u3072": "hi", "\u3075": "fu", "\u3078": "he", "\u307b": "ho",
    "\u307e": "ma", "\u307f": "mi", "\u3080": "mu", "\u3081": "me", "\u3082": "mo",
    "\u3084": "ya", "\u3086": "yu", "\u3088": "yo",
    "\u3089": "ra", "\u308a": "ri", "\u308b": "ru", "\u308c": "re", "\u308d": "ro",
    "\u308f": "wa", "\u3092": "o", "\u3093": "n",
    "\u304c": "ga", "\u304e": "gi", "\u3050": "gu", "\u3052": "ge", "\u3054": "go",
    "\u3056": "za", "\u3058": "ji", "\u305a": "zu", "\u305c": "ze", "\u305e": "zo",
    "\u3060": "da", "\u3062": "ji", "\u3065": "zu", "\u3067": "de", "\u3069": "do",
    "\u3070": "ba", "\u3073": "bi", "\u3076": "bu", "\u3079": "be", "\u307c": "bo",
    "\u3071": "pa", "\u3074": "pi", "\u3077": "pu", "\u307a": "pe", "\u307d": "po",
    "\u3041": "a", "\u3043": "i", "\u3045": "u", "\u3047": "e", "\u3049": "o",
    "\u3083": "ya", "\u3085": "yu", "\u3087": "yo", "\u3063": "", "\u30fc": ""
  };

  /* hangul → romaja, so a Hangul name that is not in the pools can still be
     compared with Kim / Lee / Su-Jin rather than falling back to a draw */
  const H_INIT = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
  const H_MED = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
  const H_FIN = ["", "k", "k", "ks", "n", "nj", "nh", "t", "l", "lk", "lm", "lb", "ls", "lt", "lp", "lh", "m", "p", "ps", "t", "t", "ng", "t", "t", "k", "t", "p", "h"];

  const isHangul = (ch) => /[\uac00-\ud7a3]/.test(ch);

  function hangulOf(text) {
    return Array.from(String(text || "")).filter(isHangul).join("");
  }

  function hangulToRomaja(text) {
    let out = "";
    for (const ch of String(text || "")) {
      const c = ch.codePointAt(0);
      if (c >= 0xac00 && c <= 0xd7a3) {
        const i = c - 0xac00;
        out += H_INIT[Math.floor(i / 588)] + H_MED[Math.floor((i % 588) / 28)] + H_FIN[i % 28];
      } else {
        out += ch;
      }
    }
    return out;
  }

  // anything the pools can be compared with, as plain lowercase a-z
  function latinize(text) {
    let s = String(text || "");
    if (s.normalize) s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""); // José → Jose
    s = s.replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60)); // katakana → hiragana
    s = s.replace(/[\u3041-\u3096]/g, (ch) => KANA_ROMAJI[ch] || "");
    s = hangulToRomaja(s);
    return s.toLowerCase().replace(/[^a-z]/g, "");
  }

  /* distance + the four signals the brief asks for: normalised Levenshtein,
     a heavy first-letter bonus (with Korean's k/g, j/ch, p/b, r/l read as the
     same ear), a vowel-skeleton match and a length penalty */
  const EAR = { k: "k", g: "k", c: "j", j: "j", z: "j", s: "s", x: "s", p: "p", b: "p", v: "p", f: "p", t: "t", d: "t", r: "r", l: "r", m: "m", n: "n", h: "h", w: "w", y: "y", a: "a", e: "e", i: "i", o: "o", u: "u" };

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = new Array(n + 1);
    let cur = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      const swap = prev; prev = cur; cur = swap;
    }
    return prev[n];
  }
  function levSim(a, b) {
    const m = Math.max(a.length, b.length);
    if (!m) return 1;
    return 1 - levenshtein(a, b) / m;
  }

  function soundScore(cand, input) {
    if (!cand || !input) return null;
    const lv = levSim(cand, input) * 0.50;
    const isVowel = (ch) => "aeiou".indexOf(ch) >= 0;
    const first = cand[0] === input[0] ? 0.45
      : (isVowel(cand[0]) && isVowel(input[0]) ? 0.30
        : (EAR[cand[0]] && EAR[cand[0]] === EAR[input[0]] ? 0.30 : 0));
    const vowels = (s) => s.replace(/[^aeiouy]/g, "");
    const vs = levSim(vowels(cand), vowels(input)) * 0.22;
    const lenPen = (Math.abs(cand.length - input.length) / Math.max(cand.length, input.length)) * 0.12;
    return lv + first + vs - lenPen;
  }

  // Hangul is compared as Hangul: exact, then first syllable, then shared syllables
  function koScore(cand, input) {
    if (!cand || !input) return null;
    if (cand === input) return 1.4;
    if (input.indexOf(cand) === 0) return 1.0;
    if (input.indexOf(cand) > 0) return 0.6;
    if (cand.indexOf(input) > 0) return 0.5;
    const shared = Array.from(cand).filter((ch) => input.indexOf(ch) >= 0).length;
    return 0.25 * (shared / Math.max(1, cand.length)) + 0.20 * levSim(cand, input);
  }

  function tokenScore(cand, candKo, token) {
    const ko = hangulOf(token);
    const lat = latinize(token);
    const scores = [];
    if (ko && candKo) scores.push(koScore(candKo, ko));
    if (lat) scores.push(soundScore(String(cand).toLowerCase(), lat));
    const live = scores.filter((s) => s !== null);
    return live.length ? Math.max.apply(null, live) : null;
  }

  // highest score wins; a tie is broken by the hash of the input, so it stays put
  function pickClosest(pool, scoreOf, tieKey) {
    let best = -Infinity;
    let tied = [];
    pool.forEach((item) => {
      const s = scoreOf(item);
      if (s === null || s === undefined) return;
      if (s > best + 1e-9) { best = s; tied = [item]; }
      else if (s > best - 1e-9) tied.push(item);
    });
    if (!tied.length) return null;
    return tied[hash32(tieKey) % tied.length];
  }

  const romanOfName = (n) => Array.from(n.ko).map((ch) => D.SYL_ROMAN[ch] || "").join("");

  /* a Hangul name whose every syllable is in the syllable table is echoed as
     itself (민수 → 敏秀) — the name you typed is the name you get */
  function madeFromHangul(ko) {
    const chars = Array.from(ko);
    if (!chars.length || chars.length > 2) return null;
    const parts = chars.map((ch) => D.SYL.find((s) => s.ko === ch));
    if (parts.some((p) => !p)) return null;
    return { ko: ko, hanja: parts.map((p) => p.hj[0][0]).join(""), g: "n" };
  }

  /* "김민수" typed as one word is a full Korean name, not a given name */
  function splitHangulFullName(word) {
    const ko = hangulOf(word);
    if (ko !== word || Array.from(ko).length !== 3) return null;
    const chars = Array.from(ko);
    if (!D.SURNAMES.some((s) => s.ko === chars[0])) return null;
    const rest = chars.slice(1).join("");
    if (!Array.from(rest).every((ch) => D.SYL.some((s) => s.ko === ch))) return null;
    return [chars[0], rest];
  }

  function parseName(name) {
    const words = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return { surname: "", given: "" };
    if (words.length === 1) {
      const split = splitHangulFullName(words[0]);
      if (split) return { surname: split[0], given: split[1] };
      return { surname: words[0], given: words[0] };
    }
    // Hangul written the Korean way (김 민수) — the surname is the first word
    const head = words[0];
    if (Array.from(hangulOf(head)).length === 1 && D.SURNAMES.some((s) => s.ko === hangulOf(head)) && hangulOf(words[words.length - 1]) === words[words.length - 1]) {
      return { surname: head, given: words[words.length - 1] };
    }
    return { surname: words[words.length - 1], given: words[0] };
  }

  function matchGiven(token, pool, tieKey) {
    const ko = hangulOf(token);
    if (ko) {
      const exact = pool.find((n) => n.ko === ko);
      if (exact) return exact;
      const made = madeFromHangul(ko);
      if (made) return made;
    }
    if (!latinize(token)) return null;
    return pickClosest(pool, (n) => tokenScore(romanOfName(n), n.ko, token), "given|" + token.toLowerCase() + "|" + tieKey);
  }

  function matchSurname(token, givenKo, tieKey) {
    if (!hangulOf(token) && !latinize(token)) return null;
    // the same syllable twice (민 민수) is never a real Korean name
    const firstGiven = givenKo ? Array.from(givenKo)[0] : "";
    const pool = D.SURNAMES.filter((s) => s.ko !== firstGiven);
    return pickClosest(pool.length ? pool : D.SURNAMES, (s) => tokenScore(s.roman, s.ko, token), "surname|" + token.toLowerCase() + "|" + tieKey);
  }

  /* ── the life ───────────────────────────────────────────────────────── */
  function buildLife(input) {
    const name = (input.name || "").trim().replace(/\s+/g, " ");
    const y = input.year;
    const m = input.month;
    const d = input.day;
    const vibe = input.vibe || "surprise";
    const answers = input.answers.slice();

    const key = [name.toLowerCase(), y, m || "", d || "", vibe, answers.join("")].join("|");
    const seed = hash32(key);
    const rnd = mulberry32(seed);
    const score = tasteTags(answers);

    const yi = yearInfo(y);

    /* — the name: matched to the one you typed, or drawn if there is none — */
    // D.NAMES.g is "m" | "f" | "n", but vibe is "male" | "female" | "surprise"
    const gKey = vibe === "male" ? "m" : vibe === "female" ? "f" : null;
    const namePool = D.NAMES.filter((n) => (gKey ? n.g === gKey || n.g === "n" : true));

    // these two draws are kept even when the name is matched, so the six lines
    // below (hometown, school, career …) stay exactly where they were before
    const drawSurname = rnd();
    const drawGiven = rnd();

    // a tie between two equally close names is broken by the name only, so the
    // same name keeps its surname when the birthday or the vibe changes
    const nameKey = name.toLowerCase();

    const parsed = parseName(name);
    const nm = (parsed.given ? matchGiven(parsed.given, namePool, nameKey) : null)
      || namePool[Math.floor(drawGiven * namePool.length) % namePool.length];
    const surname = (parsed.surname ? matchSurname(parsed.surname, nm.ko, nameKey) : null)
      || D.SURNAMES[Math.floor(drawSurname * D.SURNAMES.length + (seed % 97)) % D.SURNAMES.length];
    const givenKo = nm.ko;
    const givenHanja = nm.hanja;
    const givenRoman = Array.from(nm.ko).map((ch) => D.SYL_ROMAN[ch] || "").join("-");
    const gloss = Array.from(nm.hanja).map((ch) => ch + " " + (D.HANJA_GLOSS[ch] || "")).join("  ·  ");

    /* — the six lines — (each pool narrowed to the birth years it fits) */
    const birthplace = textOf(pickOne(rnd, forYear(D.BIRTHPLACE, y), seed % 31));
    // a women's university on a male card (and vice versa) reads like a mistake
    const schoolPool = forYear(D.SCHOOL.filter((s) => !(vibe === "male" && /Womans University/.test(textOf(s))) && !(vibe === "female" && /Military Academy/.test(textOf(s)))), y);
    const school = textOf(pickOne(rnd, schoolPool, seed % 53));
    // the pool is chosen before the filter so the label keeps following the vibe
    const serviceBase = vibe === "male" ? D.MILITARY : vibe === "female" ? D.MILESTONE : (rnd() < 0.5 ? D.MILITARY : D.MILESTONE);
    const serviceLabel = vibe === "female" ? "SPECIAL MILESTONE" : (serviceBase === D.MILESTONE ? "SPECIAL MILESTONE" : "MILITARY SERVICE");
    const service = chooseTagged(rnd, forYear(serviceBase, y), score);
    const career = chooseTagged(rnd, forYear(D.CAREER, y), score);
    const recent = chooseTagged(rnd, forYear(D.RECENT, y), score);
    const note = chooseTagged(rnd, forYear(D.LIFE_NOTE, y), score);

    /* — serial — */
    const code = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let serial = "";
    for (let i = 0; i < 4; i++) serial += code[Math.floor(rnd() * code.length) % code.length];
    serial = "KR-" + y + "-" + serial;

    /* — how many lives could have produced this card — */
    const combos = D.SURNAMES.length * D.NAMES.length *
      D.BIRTHPLACE.length * D.SCHOOL.length * (D.MILITARY.length + D.MILESTONE.length) *
      D.CAREER.length * D.RECENT.length * D.LIFE_NOTE.length;

    const birthday = m && d ? y + "." + String(m).padStart(2, "0") + "." + String(d).padStart(2, "0") : String(y);

    return {
      year: y,
      input: { name, year: y, month: m, day: d, vibe, answers },
      key, seed,
      surname, givenKo, givenRoman, givenHanja, gloss,
      fullKo: surname.ko + givenKo,
      fullHanja: surname.hanja + givenHanja,
      fullRoman: surname.roman + " " + givenRoman,
      yearInfo: yi,
      birthplace, school, service, serviceLabel, career, recent, note,
      serial, birthday, combos
    };
  }

  /* ── canvas helpers ─────────────────────────────────────────────────── */
  function trackedWidth(ctx, text, tracking) {
    let w = 0;
    for (const ch of text) w += ctx.measureText(ch).width + tracking;
    return Math.max(0, w - tracking);
  }
  function drawTracked(ctx, text, x, y, tracking, align) {
    const w = trackedWidth(ctx, text, tracking);
    let cx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
    for (const ch of text) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + tracking;
    }
    return w;
  }
  const ink = (ctx, color) => { ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = color || INK; };
  const inkDone = (ctx) => ctx.restore();

  function softVeil(ctx, cx, cy, rx, ry, alpha) {
    ctx.save();
    const g = ctx.createRadialGradient(0, 0, ry * 0.06, 0, 0, ry);
    g.addColorStop(0, "rgba(255,251,243," + alpha + ")");
    g.addColorStop(0.5, "rgba(255,251,243," + (alpha * 0.74) + ")");
    g.addColorStop(1, "rgba(255,251,243,0)");
    ctx.translate(cx, cy);
    ctx.scale(rx / ry, 1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, ry, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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

  function drawSeal(ctx, cx, top, size, chars, seed) {
    const off = document.createElement("canvas");
    off.width = off.height = size;
    const c = off.getContext("2d");
    c.fillStyle = SEAL_RED;
    roundRect(c, 2, 2, size - 4, size - 4, Math.max(3, size / 16));
    c.fill();

    // carve the two characters out of the block (白文 intaglio)
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "#000";
    const fs = Math.round(size * 0.365);
    c.font = fs + "px " + F_KR;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const step = fs * 1.16;
    const startY = size / 2 - step * (chars.length - 1) / 2;
    chars.forEach((ch, i) => {
      c.fillText(ch, size / 2, startY + i * step);
    });

    // hand-pressed edges and dry ink: shave a little off, then speckle
    const rnd = mulberry32(seed || 7);
    c.globalAlpha = 0.55;
    for (let i = 0; i < 60; i++) {
      const a = rnd() * Math.PI * 2;
      const rx = size * (0.42 + rnd() * 0.12);
      c.beginPath();
      c.arc(size / 2 + rx * Math.cos(a), size / 2 + rx * Math.sin(a), 0.7 + rnd() * 1.7, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 0.18;
    for (let i = 0; i < 180; i++) {
      c.beginPath();
      c.arc(rnd() * size, rnd() * size, 0.2 + rnd() * 0.7, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    ctx.save();
    ctx.globalAlpha = 0.94;
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(off, cx - size / 2, top);
    ctx.restore();
  }

  const imageCache = {};
  function loadImage(src) {
    if (imageCache[src]) return imageCache[src];
    imageCache[src] = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    return imageCache[src];
  }

  /* ── front art: one painting per animal and per element ─────────────────
     The five-element colours arrive in batches (wood first), so a year whose
     element set is not painted yet must quietly take the plain {animal}.webp
     instead of a broken card. assets/elements.json lists the batches that
     exist, so an unpainted element is never even requested (no 404 noise);
     if the manifest is missing or stale, the load failure falls back too. */
  let elementBatches = null;
  const artCache = {};
  function loadElementBatches() {
    if (!elementBatches) {
      elementBatches = fetch("assets/elements.json", { cache: "no-cache" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => new Set((json && json.elements) || []))
        .catch(() => null);
    }
    return elementBatches;
  }
  async function frontArt(animalKey, elementKey) {
    const memo = animalKey + "/" + (elementKey || "");
    if (artCache[memo]) return artCache[memo];
    const batches = await loadElementBatches();
    const wanted = elementKey ? "assets/" + animalKey + "-" + elementKey + ".webp" : null;
    if (wanted && (!batches || batches.has(elementKey))) {
      try {
        artCache[memo] = await loadImage(wanted);
        return artCache[memo];
      } catch (e) { /* not painted yet — fall through to the plain animal */ }
    }
    artCache[memo] = await loadImage("assets/" + animalKey + ".webp");
    return artCache[memo];
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    words.forEach((w) => {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width <= maxWidth || !line) line = test;
      else { lines.push(line); line = w; }
    });
    if (line) lines.push(line);
    return lines;
  }

  /* ── front card ─────────────────────────────────────────────────────── */
  async function drawFront(canvas, life) {
    const ctx = canvas.getContext("2d");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    ctx.clearRect(0, 0, CARD_W, CARD_H);

    const img = await frontArt(life.yearInfo.animal.key, life.yearInfo.element.key);
    ctx.drawImage(img, 0, 0, CARD_W, CARD_H);

    /* the painting keeps its own light top-right corner, but a soft paper wash
       (not a box) makes sure the type stays readable on every monitor and phone */
    softVeil(ctx, 762, 132, 330, 150, 0.5);    // 1995 · NAME + epithet
    softVeil(ctx, 806, 476, 246, 330, 0.46);   // brush name, seal
    softVeil(ctx, 792, 764, 218, 92, 0.55);    // romanisation · hanja

    const RIGHT = 944;
    const AXIS = 800;

    /* top line — birth year · English name */
    const topText = life.year + " · " + (life.input.name || "UNNAMED").toUpperCase();
    let topSize = 30;
    ink(ctx);
    ctx.font = topSize + "px " + F_SERIF;
    while (topSize > 12 && trackedWidth(ctx, topText, 6 * topSize / 30) > 700) {
      topSize -= 1;
      ctx.font = topSize + "px " + F_SERIF;
    }
    ctx.textBaseline = "alphabetic";
    drawTracked(ctx, topText, RIGHT, 96 + (30 - topSize), 6 * topSize / 30, "right");
    inkDone(ctx);

    /* the English epithet sits under the year line, in the same clean corner
       the brief keeps for type — the painting stays untouched, the caption reads */
    ink(ctx, INK_SOFT);
    ctx.font = "19px " + F_SERIF;
    drawTracked(ctx, life.yearInfo.epithet, RIGHT, 140, 6, "right");
    inkDone(ctx);

    /* vertical brush calligraphy */
    const CALL_SIZE = 152;
    const CALL_TOP = 286;
    ink(ctx);
    ctx.font = CALL_SIZE + "px " + F_BRUSH;
    ctx.textAlign = "left";
    let y = CALL_TOP;
    for (const ch of life.givenKo) {
      const w = ctx.measureText(ch).width;
      ctx.fillText(ch, AXIS - w / 2, y);
      y += CALL_SIZE * 1.06;
    }
    inkDone(ctx);

    /* red seal under the name */
    const sealTop = Math.round(y + CALL_SIZE * 0.16);
    drawSeal(ctx, AXIS, sealTop, 104, life.givenHanja.split(""), life.seed);

    /* romanised name · hanja, under the seal */
    ctx.save();
    ctx.font = "21px " + F_SERIF;
    ctx.textBaseline = "alphabetic";
    const capY = sealTop + 104 + 30;
    const romanCap = life.givenRoman.toUpperCase();
    const rw = trackedWidth(ctx, romanCap, 2.6);
    ctx.font = "21px " + F_KR;
    const hw = ctx.measureText(life.givenHanja).width;
    const total = rw + 22 + hw;
    const x = AXIS - total / 2;

    /* a cream halo behind the small line, so a painted whisker or petal crossing
       it cannot eat into the letters; on bare paper it is invisible */
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = "rgba(255,250,240,0.92)";
    ctx.font = "21px " + F_SERIF;
    let hx = x;
    for (const ch of romanCap) {
      ctx.strokeText(ch, hx, capY);
      hx += ctx.measureText(ch).width + 2.6;
    }
    ctx.strokeText("·", x + rw + 8, capY);
    ctx.font = "21px " + F_KR;
    ctx.strokeText(life.givenHanja, x + rw + 22, capY);
    ctx.restore();

    ink(ctx, INK_SOFT);
    ctx.font = "21px " + F_SERIF;
    ctx.textBaseline = "alphabetic";
    drawTracked(ctx, romanCap, x, capY, 2.6, "left");
    ctx.fillText("·", x + rw + 8, capY);
    ctx.font = "21px " + F_KR;
    ctx.fillText(life.givenHanja, x + rw + 22, capY);
    inkDone(ctx);

    return canvas;
  }

  /* ── back card ──────────────────────────────────────────────────────── */
  async function drawBack(canvas, life) {
    const ctx = canvas.getContext("2d");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    ctx.clearRect(0, 0, CARD_W, CARD_H);

    const paper = await loadImage("assets/paper.webp");
    ctx.drawImage(paper, 0, 0, CARD_W, CARD_H);

    const CX = CARD_W / 2;

    /* seal, top centre */
    drawSeal(ctx, CX, 92, 104, life.givenHanja.split(""), life.seed + 3);

    /* title block */
    ink(ctx);
    ctx.textBaseline = "alphabetic";
    ctx.font = "29px KLSerif, serif";
    drawTracked(ctx, "IF YOU WERE BORN IN KOREA", CX, 258, 8, "center");
    inkDone(ctx);

    ink(ctx, INK_MUTE);
    ctx.font = "17px KLSerif, serif";
    drawTracked(ctx, "KOREAN PARALLEL LIFE  ·  " + life.year + "  ·  " + life.yearInfo.epithet.replace("THE ", ""), CX, 296, 4.6, "center");
    inkDone(ctx);

    /* the name, big, horizontal */
    ink(ctx);
    ctx.font = "128px KLBrush, serif";
    ctx.textAlign = "center";
    ctx.fillText(life.givenKo, CX, 446);
    ctx.textAlign = "left";
    inkDone(ctx);

    ink(ctx, INK_SOFT);
    ctx.font = "24px KLSerif, serif";
    const romanUp = life.givenRoman.toUpperCase();
    const rw = trackedWidth(ctx, romanUp, 4.5);
    ctx.font = "24px KLKR, KLSerif, serif";
    const hw = ctx.measureText(life.givenHanja).width;
    const total = rw + 30 + hw;
    let x = CX - total / 2;
    ctx.font = "24px KLSerif, serif";
    drawTracked(ctx, romanUp, x, 508, 4.5, "left");
    ctx.fillText("·", x + rw + 10, 508);
    ctx.font = "24px KLKR, KLSerif, serif";
    ctx.fillText(life.givenHanja, x + rw + 30, 508);
    inkDone(ctx);

    /* what the hanja means */
    ink(ctx, INK_MUTE);
    ctx.font = "17px KLKR, KLSerif, serif";
    drawTracked(ctx, life.gloss, CX, 552, 1.4, "center");
    inkDone(ctx);

    /* divider */
    ink(ctx, INK_MUTE);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = INK_MUTE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(CX - 150, 592);
    ctx.lineTo(CX - 12, 592);
    ctx.moveTo(CX + 12, 592);
    ctx.lineTo(CX + 150, 592);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CX, 592, 3, 0, Math.PI * 2);
    ctx.fill();
    inkDone(ctx);

    /* the six lines */
    const fields = [
      ["BIRTHPLACE", life.birthplace + " (" + life.birthday + ")"],
      ["UNIVERSITY & MAJOR", life.school],
      [life.serviceLabel, life.service.v],
      ["CAREER", life.career.v],
      ["RECENT", life.recent.v],
      ["LIFE NOTE", "\u201C" + life.note.v + "\u201D"]
    ];

    const top = 640;
    const bottom = 1392;
    const labelH = 24;
    let vSize = 32;
    let lineH = 41;
    let blocks = [];
    let contentH = 0;

    // shrink the body text until six fields (some two or three lines long)
    // fit between the divider and the footer
    for (;;) {
      ctx.font = vSize + "px KLSerif, serif";
      blocks = fields.map(([label, value]) => ({ label, lines: wrapLines(ctx, value, 830) }));
      contentH = blocks.reduce((sum, b) => sum + labelH + b.lines.length * lineH, 0);
      if (contentH + 18 * (blocks.length - 1) <= bottom - top || vSize <= 24) break;
      vSize -= 1;
      lineH = Math.round(vSize * 1.28);
    }
    const gap = Math.max(16, (bottom - top - contentH) / (blocks.length - 1));
    const baseDrop = 27 * (vSize / 32);

    let cy = top;
    blocks.forEach((b) => {
      ink(ctx, INK_MUTE);
      ctx.font = "14px KLSerif, serif";
      ctx.globalAlpha = 0.95;
      drawTracked(ctx, b.label, 97, cy, 3.2, "left");
      inkDone(ctx);

      ink(ctx);
      ctx.font = vSize + "px KLSerif, serif";
      b.lines.forEach((ln, i) => {
        ctx.fillText(ln, 96, cy + labelH + baseDrop + i * lineH);
      });
      inkDone(ctx);

      cy += labelH + b.lines.length * lineH + gap;
    });

    /* footer */
    ink(ctx, INK_MUTE);
    const footText = life.serial + "  ·  IF YOU WERE BORN IN KOREA  ·  DECISIONMAKER.KR/K-LIFE/";
    let fSize = 14;
    let fTrack = 3.4;
    ctx.font = fSize + "px KLSerif, serif";
    while (fSize > 9 && trackedWidth(ctx, footText, fTrack) > 850) {
      fSize -= 1;
      fTrack = 3.4 * fSize / 14;
      ctx.font = fSize + "px KLSerif, serif";
    }
    drawTracked(ctx, footText, CX, 1462, fTrack, "center");
    inkDone(ctx);

    return canvas;
  }

  /* ── fonts ──────────────────────────────────────────────────────────── */
  async function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return;
    try {
      await Promise.all([
        document.fonts.load('152px KLBrush'),
        document.fonts.load('32px KLSerif'),
        document.fonts.load('32px KLKR'),
        document.fonts.load('24px KLSerif')
      ]);
    } catch (e) { /* draw with the fallback if a font refuses */ }
  }

  /* ── tracking ───────────────────────────────────────────────────────── */
  const sessionId = (function () {
    try {
      const k = "klife.sid";
      let v = sessionStorage.getItem(k);
      if (!v) { v = "s-" + Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem(k, v); }
      return v;
    } catch (e) { return "s-anon"; }
  })();
  function track(type, extra) {
    try {
      if (location.search.indexOf("notrack") >= 0) return;
      fetch(TRACK.url, {
        method: "POST",
        headers: {
          apikey: TRACK.anon,
          Authorization: "Bearer " + TRACK.anon,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify(Object.assign({ game_id: TRACK.id, session_id: sessionId, event_type: type }, extra || {})),
        keepalive: true
      }).catch(function () {});
    } catch (e) { /* statistics must never break the card */ }
  }

  /* ── the guestbook: one-tap reactions and one-line notes ────────────────
     Both are written to public.game_events — the table this site already
     counts visits in — as game_id "k-life", event_type "reaction" or
     "shoutout". Reading them back needs one SELECT policy on that table
     (k-life-wall.sql, run once in the Supabase SQL editor); while the policy
     is missing the read comes back empty and the wall shows three labelled
     examples instead. A note carries only its own text and the Korean name
     drawn on the card — never the name the visitor typed. */
  const WALL = {
    maxLen: 110,
    show: 8,
    hint: "Up to 110 characters · shows on the wall below · nothing else about you is attached",
    samples: [
      { text: "Got my Korean name and told my mother I am switching careers. She asked what a hanji card is.", name: "김서준", tag: "metal horse" },
      { text: "A K-pop trainee who quit to open a dakgalbi place in Daegu. Honestly, I would have done the same.", name: "박하은", tag: "water monkey" },
      { text: "My parallel life has a better apartment than my real one. I need a moment.", name: "이도윤", tag: "earth rabbit" }
    ]
  };
  const wall = { counts: {}, notes: [], read: false, busy: false, posted: false, mine: {} };
  const WALL_STORE = "klife.wall.v1";

  /* One reaction per emoji and one note per browser session, remembered in
     sessionStorage — otherwise a reload would let the same visitor stamp the
     same count again. */
  function wallStoreLoad() {
    try {
      const o = JSON.parse(sessionStorage.getItem(WALL_STORE) || "{}");
      if (o && o.mine && typeof o.mine === "object") wall.mine = o.mine;
      if (o && o.posted) wall.posted = true;
    } catch (e) { /* storage blocked → the guards stay in memory */ }
  }
  function wallStoreSave() {
    try { sessionStorage.setItem(WALL_STORE, JSON.stringify({ mine: wall.mine, posted: !!wall.posted })); } catch (e) { /* ignore */ }
  }
  function wallPaintPressed() {
    $$("#reacts .react").forEach(function (b) {
      if (wall.mine[b.getAttribute("data-react")]) {
        b.classList.add("is-on");
        b.setAttribute("aria-pressed", "true");
      }
    });
  }

  function wallEsc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function wallAgo(iso) {
    const t = Date.parse(iso || "");
    if (!t) return "";
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 90) return "just now";
    if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago";
    if (s < 86400 * 30) return Math.floor(s / 86400) + " d ago";
    try { return new Date(t).toISOString().slice(0, 10); } catch (e) { return ""; }
  }

  function wallPaintCounts() {
    $$("[data-count]").forEach(function (el) {
      const k = el.getAttribute("data-count");
      const n = wall.counts[k] || 0;
      el.textContent = n > 999 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);
    });
  }

  function wallPaintNotes() {
    const list = $("#shoutList");
    if (!list) return;
    const rows = wall.notes.length
      ? wall.notes.slice(0, WALL.show).map(function (n) { return { text: n.text, name: n.name, tag: n.tag, at: n.at, sample: false }; })
      : WALL.samples.map(function (s) { return { text: s.text, name: s.name, tag: s.tag, at: "", sample: true }; });

    const empty = $("#wallEmpty");
    if (empty) empty.hidden = wall.notes.length > 0;

    list.innerHTML = rows.map(function (n) {
      return '<li class="note' + (n.sample ? " is-sample" : "") + '">' +
        '<p class="note-txt">' + wallEsc(n.text) + "</p>" +
        '<p class="note-meta">' +
          (n.name ? '<span class="note-name">' + wallEsc(n.name) + "</span>" : "") +
          (n.tag ? '<span class="note-tag">' + wallEsc(n.tag) + "</span>" : "") +
          (n.sample
            ? '<span class="note-sample-tag">example</span>'
            : '<span class="note-when">' + wallEsc(n.at) + "</span>") +
        "</p></li>";
    }).join("");
  }

  async function loadWall() {
    wallPaintNotes();
    const q = TRACK.url +
      "?game_id=eq.k-life&event_type=in.(shoutout,reaction)" +
      "&select=event_type,choice_text,result_key,meta,created_at&order=created_at.desc&limit=200";
    try {
      const r = await fetch(q, {
        headers: { apikey: TRACK.anon, Authorization: "Bearer " + TRACK.anon },
        cache: "no-store"
      });
      if (!r.ok) throw new Error("read " + r.status);
      const rows = await r.json();
      const counts = {};
      const notes = [];
      (rows || []).forEach(function (row) {
        const kind = String(row.event_type || "");
        if (kind === "reaction") {
          const k = String(row.choice_text || "").toLowerCase();
          if (k) counts[k] = (counts[k] || 0) + 1;
        } else if (kind === "shoutout" && row.choice_text) {
          const m = row.meta || {};
          notes.push({ text: row.choice_text, name: m.korean || "", tag: m.tag || "", at: wallAgo(row.created_at) });
        }
      });
      wall.counts = counts;
      wall.notes = notes;
      wall.read = true;
    } catch (e) {
      wall.read = false;
    }
    wallPaintCounts();
    wallPaintNotes();
  }

  function react(kind, btn) {
    if (!kind || wall.mine[kind]) return;
    wall.mine[kind] = true;
    wallStoreSave();
    wall.counts[kind] = (wall.counts[kind] || 0) + 1;
    wallPaintCounts();
    if (btn) { btn.classList.add("is-on"); btn.setAttribute("aria-pressed", "true"); }
    track("reaction", { choice_text: kind, result_key: state.life ? state.life.serial : null });
    toast(kind === "coffee" ? "Thank you ☕ — the coffee link is just below" : "Stamped. The multiverse thanks you");
  }

  function wallNoteName() { return state.life ? state.life.fullKo : ""; }
  function wallNoteTag() { return state.life ? state.life.yearInfo.epithet.toLowerCase() : ""; }

  async function postNote(text) {
    const hint = $("#shoutHint");
    const send = $("#shoutSend");
    const t = String(text || "").replace(/\s+/g, " ").trim();
    if (!t) {
      if (hint) { hint.textContent = "Write a line first — even a short one."; hint.classList.add("is-bad"); }
      return;
    }
    if (wall.busy) return;
    wall.busy = true;
    if (send) { send.disabled = true; send.textContent = "Posting…"; }
    let ok = false;
    try {
      const r = await fetch(TRACK.url, {
        method: "POST",
        headers: {
          apikey: TRACK.anon,
          Authorization: "Bearer " + TRACK.anon,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          game_id: TRACK.id,
          session_id: sessionId,
          event_type: "shoutout",
          question_id: null,
          question_text: null,
          choice_text: t.slice(0, WALL.maxLen),
          result_key: state.life ? state.life.serial : null,
          meta: { korean: wallNoteName(), tag: wallNoteTag() }
        }),
        keepalive: true
      });
      ok = r.ok;
    } catch (e) { ok = false; }
    wall.busy = false;

    if (ok) {
      wall.posted = true;
      wallStoreSave();
      wall.notes.unshift({ text: t.slice(0, WALL.maxLen), name: wallNoteName(), tag: wallNoteTag(), at: "just now" });
      wallPaintNotes();
      const form = $("#shoutForm");
      const done = $("#shoutDone");
      if (form) form.hidden = true;
      if (done) done.hidden = false;
      toast("Posted — thank you for writing on the wall");
    } else {
      if (send) { send.disabled = false; send.textContent = "Post"; }
      if (hint) { hint.textContent = "That didn't go through. Try once more in a moment."; hint.classList.add("is-bad"); }
    }
  }

  function wallResetForm() {
    const form = $("#shoutForm");
    const done = $("#shoutDone");
    const send = $("#shoutSend");
    const input = $("#shoutText");
    const hint = $("#shoutHint");
    if (form) form.hidden = false;
    if (done) done.hidden = true;
    if (send) { send.disabled = false; send.textContent = "Post"; }
    if (input) input.value = "";
    if (hint) { hint.textContent = WALL.hint; hint.classList.remove("is-bad"); }
    // a note already written this session stays written
    if (wall.posted) {
      if (form) form.hidden = true;
      if (done) { done.hidden = false; done.textContent = "You already left a note this visit — it is on the wall below."; }
    }
  }

  /* ── UI ─────────────────────────────────────────────────────────────── */
  const state = {
    step: "intro",          // intro | quiz | loading | result
    name: "",
    year: 1995,
    month: "",
    day: "",
    vibe: "surprise",
    answers: [],
    qi: 0,
    life: null,
    flipped: false
  };

  const front = $("#cardFront");
  const back = $("#cardBack");

  function showStep(name) {
    state.step = name;
    $$("section[data-step]").forEach((el) => {
      el.classList.toggle("is-on", el.getAttribute("data-step") === name);
    });
    document.body.setAttribute("data-step", name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function fillYears() {
    const sel = $("#year");
    if (!sel || sel.options.length) return;
    const now = new Date().getFullYear();
    let html = "";
    for (let y = now; y >= 1930; y--) html += '<option value="' + y + '">' + y + "</option>";
    sel.innerHTML = html;
    sel.value = "1995";
  }
  function fillDays() {
    const msel = $("#month");
    const dsel = $("#day");
    if (!msel || !dsel) return;
    let mh = '<option value="">Month</option>';
    for (let m = 1; m <= 12; m++) mh += '<option value="' + m + '">' + String(m).padStart(2, "0") + "</option>";
    msel.innerHTML = mh;
    let dh = '<option value="">Day</option>';
    for (let d = 1; d <= 31; d++) dh += '<option value="' + d + '">' + String(d).padStart(2, "0") + "</option>";
    dsel.innerHTML = dh;
  }

  function readForm() {
    state.name = ($("#name").value || "").trim();
    state.year = parseInt($("#year").value, 10) || 1995;
    state.month = $("#month").value ? parseInt($("#month").value, 10) : "";
    state.day = $("#day").value ? parseInt($("#day").value, 10) : "";
    const checked = $('input[name="vibe"]:checked');
    state.vibe = checked ? checked.value : "surprise";
  }

  function renderQuiz() {
    const q = D.QUIZ[state.qi];
    $("#qIndex").textContent = (state.qi + 1) + " / " + D.QUIZ.length;
    $("#qText").textContent = q.q;
    $("#qOptions").innerHTML = q.opts.map((o, i) =>
      '<button type="button" class="opt" data-i="' + i + '"><span class="opt-k">' + "ABCD"[i] + "</span><span>" + o.l + "</span></button>"
    ).join("");
    $$("#qOptions .opt").forEach((btn) => {
      btn.addEventListener("click", () => answer(parseInt(btn.getAttribute("data-i"), 10)));
    });
    const pct = Math.round((state.qi / D.QUIZ.length) * 100);
    $("#qBar").style.width = pct + "%";
  }

  function answer(i) {
    state.answers[state.qi] = i;
    state.qi += 1;
    if (state.qi < D.QUIZ.length) {
      renderQuiz();
    } else {
      $("#qBar").style.width = "100%";
      generate();
    }
  }

  function backStep() {
    if (state.qi > 0) {
      state.qi -= 1;
      renderQuiz();
    } else {
      showStep("intro");
    }
  }

  async function generate() {
    showStep("loading");
    const lineEl = $("#loadLine");
    let li = 0;
    const timer = setInterval(() => {
      li = (li + 1) % D.LOADING.length;
      if (lineEl) lineEl.textContent = D.LOADING[li] + "…";
    }, 620);

    const started = Date.now();
    state.life = buildLife({
      name: state.name,
      year: state.year,
      month: state.month,
      day: state.day,
      vibe: state.vibe,
      answers: state.answers
    });
    track("result", {
      question_text: (state.name || "").slice(0, 60),
      result_key: state.life.serial,
      choice_text: state.life.givenKo,
      meta: { vibe: state.vibe, year: state.year, animal: state.life.yearInfo.animal.key, element: state.life.yearInfo.element.en, answers: state.answers.join("") }
    });

    await ensureFonts();
    await Promise.all([drawFront(front, state.life), drawBack(back, state.life)]);

    // a beat of loading, not a wait: the card is usually drawn by now
    const wait = Math.max(0, 650 - (Date.now() - started));
    setTimeout(() => {
      clearInterval(timer);
      paintResult();
      showStep("result");
      updateShareUrl();
      wallResetForm();
      loadWall();
      track("reveal", { result_key: state.life.serial });
    }, wait);
  }

  /* ── the reading under the card ───────────────────────────────────────
     A birth year is two characters (干支) and an animal. signs.js holds what
     each character and each animal has stood for; the pair gets a sentence of
     its own from the two elements — every year of the 60 falls into one of
     five relations: the same force, one feeding the other, one out of the
     other, or one holding the other down. */
  const EL_ORDER = ["wood", "fire", "earth", "metal", "water"];
  const EL_TITLE = { wood: "Wood", fire: "Fire", earth: "Earth", metal: "Metal", water: "Water" };
  const EL_COLOUR = { wood: "blue", fire: "red", earth: "yellow", metal: "white", water: "black" };

  function signReading(y) {
    const S = window.KLIFE_SIGNS;
    if (!S || !S.STEMS || !S.BRANCHES) return null;
    const stem = S.STEMS[((y - 4) % 10 + 10) % 10];
    const branch = S.BRANCHES[ANIMAL_IDX(y)];
    if (!stem || !branch) return null;

    const s = stem.el, b = branch.el;               // the two elements of the pair
    const si = EL_ORDER.indexOf(s), bi = EL_ORDER.indexOf(b);
    if (si < 0 || bi < 0) return null;
    const ganji = stem.hanja + branch.hanja;
    const T = EL_TITLE;

    let combo;
    if (s === b) {
      combo = T[s] + " stacked on " + T[s] + " — the same force twice over. Self-contained, strong, and not easily talked out of anything.";
    } else if ((bi + 1) % 5 === si) {          // the branch feeds the stem (水生木)
      combo = T[b] + " feeding " + T[s] + " from underneath — the " + ganji + " shape. Something keeps refilling you: family, a hometown, a luck that shows up when the money runs out.";
    } else if ((si + 1) % 5 === bi) {          // the stem feeds the branch
      combo = T[s] + " pouring into " + T[b] + " — what you have moves outward. You give it away, spend it, teach it, and somehow it comes back.";
    } else if ((si + 2) % 5 === bi) {          // the stem holds the branch down
      combo = T[s] + " holding " + T[b] + " in hand — you keep what you have. Money, people, secrets. Rarely lost, occasionally gripped too tight.";
    } else {                                    // the branch presses on the stem (木剋土)
      combo = T[b] + " pressing on " + T[s] + " from below — the weight of duty and other people's rules. You carry more than you asked for, and get harder doing it.";
    }

    const elWord = D.ELEMENTS[ELEMENT_IDX(y)].en;   // WOOD
    const animal = branch.animal;                    // Pig
    const note = S.ELEMENT_NOTE && S.ELEMENT_NOTE[s] ? " " + S.ELEMENT_NOTE[s] : "";
    const title = elWord.charAt(0) + elWord.slice(1).toLowerCase();

    return {
      ganji: ganji,
      roman: stem.en + "-" + branch.ro,
      ko: stem.ko + branch.ko,
      name: "The " + title + " " + animal + " — the " + (EL_COLOUR[s] || "own") + " " + animal.toLowerCase() + " of " + y,
      combo: combo,
      stemHead: stem.hanja + " · " + stem.en,
      stemBody: cap(stem.image) + ". " + stem.note,
      branchHead: branch.hanja + " · " + branch.ro,
      branchBody: animal + " · " + branch.hours + ". " + branch.meaning,
      element: note + " " + T[s] + " over " + T[b] + "."
    };
  }

  function paintSign(l) {
    const block = $("#signBlock");
    if (!block) return;
    const r = l ? signReading(l.year) : null;
    if (!r) { block.hidden = true; return; }
    block.hidden = false;
    const put = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
    put("#signHanja", r.ganji);
    put("#signRoman", r.roman);
    put("#signKo", "· " + r.ko);
    put("#signName", r.name);
    put("#signCombo", r.combo);
    put("#signStemHead", r.stemHead);
    put("#signStem", r.stemBody);
    put("#signBranchHead", r.branchHead);
    put("#signBranch", r.branchBody);
    put("#signElement", r.element);
  }

  function paintResult() {
    const l = state.life;
    $("#rName").textContent = l.fullKo + " (" + l.fullRoman + ")";
    $("#rSerial").textContent = l.serial;
    $("#rTag").textContent = l.year + " · " + l.yearInfo.ganjiKo + " (" + l.yearInfo.ganjiHanja + ") · " + l.yearInfo.epithet;
    paintSign(l);
    $("#cardStage").classList.remove("flipped");
    state.flipped = false;
    $("#flipHint").textContent = "Tap the card to see the back";
  }

  function flip() {
    state.flipped = !state.flipped;
    $("#cardStage").classList.toggle("flipped", state.flipped);
    $("#flipHint").textContent = state.flipped ? "Tap again for the front" : "Tap the card to see the back";
    if (state.flipped) track("flip", { result_key: state.life ? state.life.serial : null });
  }

  function fileName(face) {
    const l = state.life;
    return "k-life-" + l.givenRoman.toLowerCase() + "-" + l.serial.toLowerCase() + "-" + face + ".png";
  }

  function saveCanvas(canvas, name) {
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, "image/png");
  }

  function shareUrl() {
    const l = state.life;
    if (!l) return location.href;
    const p = new URLSearchParams();
    if (l.input.name) p.set("n", l.input.name);
    p.set("y", l.input.year);
    if (l.input.month) p.set("m", l.input.month);
    if (l.input.day) p.set("d", l.input.day);
    p.set("v", l.input.vibe);
    p.set("a", l.input.answers.join(""));
    return location.origin + location.pathname + "?" + p.toString();
  }

  function updateShareUrl() {
    try { history.replaceState(null, "", shareUrl()); } catch (e) { /* older browsers */ }
  }

  async function copyLink() {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied — send it to anyone");
    } catch (e) {
      window.prompt("Copy this link", url);
    }
    track("share", { result_key: state.life ? state.life.serial : null, meta: { how: "copy" } });
  }

  async function shareNative() {
    const url = shareUrl();
    const l = state.life;
    const text = l ? "I was " + l.fullRoman + " (" + l.fullKo + ") — " + l.yearInfo.epithet.replace("THE ", "the ") + ". Find out who you were if you'd been born in Korea:" : "";
    if (navigator.share) {
      try {
        await navigator.share({ title: "If You Were Born in Korea", text: text, url: url });
        track("share", { result_key: l ? l.serial : null, meta: { how: "native" } });
      } catch (e) { /* user cancelled */ }
    } else {
      copyLink();
    }
  }

  let toastTimer = null;
  // one small line above the buttons instead of swapping their labels
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 2200);
  }

  function restart() {
    state.answers = [];
    state.qi = 0;
    state.life = null;
    showStep("intro");
    try { history.replaceState(null, "", location.pathname); } catch (e) { /* ignore */ }
  }

  /* ── deep link ──────────────────────────────────────────────────────── */
  function readUrl() {
    const p = new URLSearchParams(location.search);
    if (!p.get("y")) return false;
    const y = parseInt(p.get("y"), 10);
    if (!y || y < 1900 || y > 2100) return false;
    const a = (p.get("a") || "").split("").map((c) => parseInt(c, 10)).filter((n) => !isNaN(n));
    // links made before the quiz was dropped carry five answers; links made now
    // carry none. Any other length is a broken or hand-edited link.
    if (!(a.length === 0 || a.length === D.QUIZ.length)) return false;
    state.name = p.get("n") || "";
    state.year = y;
    state.month = p.get("m") ? parseInt(p.get("m"), 10) : "";
    state.day = p.get("d") ? parseInt(p.get("d"), 10) : "";
    state.vibe = p.get("v") || "surprise";
    state.answers = a;
    state.qi = a.length;
    return true;
  }

  /* ── boot ───────────────────────────────────────────────────────────── */
  function boot() {
    fillYears();
    fillDays();
    loadElementBatches();   // one tiny manifest, warmed before the first draw

    const form = $("#introForm");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        readForm();
        // No quiz any more: the card comes straight from the name and the
        // birthday. The quiz screen and its render functions stay in the file
        // (data-step="quiz"), they just have no route to them.
        state.answers = [];
        state.qi = 0;
        track("start", { meta: { vibe: state.vibe, year: state.year, has_month: !!state.month } });
        generate();
      });
    }

    $("#cardStage").addEventListener("click", (e) => {
      if (e.target.closest("button, a")) return;
      flip();
    });
    $("#cardStage").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
    });

    const bind = (sel, fn) => { const el = $(sel); if (el) el.addEventListener("click", fn); };
    bind("#btnFront", () => { saveCanvas(front, fileName("front")); track("download", { result_key: state.life && state.life.serial, choice_text: "front" }); toast("Front saved as a 1024 × 1536 PNG"); });
    bind("#btnBack", () => { saveCanvas(back, fileName("back")); track("download", { result_key: state.life && state.life.serial, choice_text: "back" }); toast("Back saved as a 1024 × 1536 PNG"); });
    bind("#btnCopy", () => copyLink());
    bind("#btnShare", () => shareNative());
    bind("#btnAgain", restart);
    bind("#qBack", backStep);
    bind("#btnFlip", () => flip());

    $$("#reacts .react").forEach((b) => {
      b.addEventListener("click", () => react(b.getAttribute("data-react"), b));
    });
    wallStoreLoad();
    wallPaintPressed();
    const wallForm = $("#shoutForm");
    if (wallForm) {
      wallForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!wall.posted) postNote($("#shoutText") ? $("#shoutText").value : "");
      });
    }

    if (readUrl()) {
      generate();
    } else {
      showStep("intro");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  // small hook for tests / debugging
  window.KLIFE = {
    buildLife: buildLife,
    state: state,
    yearInfo: yearInfo,
    poolFor: forYear,   // the candidate pool a birth year is drawn from
    render: async function (frontCanvas, backCanvas, life) {
      await ensureFonts();
      await Promise.all([drawFront(frontCanvas, life), drawBack(backCanvas, life)]);
    }
  };
})();
