/* HERO vs VILLAIN v2 — UI controller (original 40-character comic-book personality test) */
(function () {
  'use strict';

  var H = window.HVV;
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------- anonymous game stats
   * public.game_events (survey-games-archive) — past-life · fortune · k-life 와 같은
   * anon 키, 같은 컬럼(game_id, session_id, event_type, question_id, question_text,
   * choice_text, result_key, meta)으로 쌓는다. 실패해도 화면은 막지 않는다. */
  var SUPA_URL = 'https://bszikuqbrelwjmwcpkgd.supabase.co/rest/v1/game_events';
  var SUPA_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzemlrdXFicmVsd2ptd2Nwa2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTc0MDYsImV4cCI6MjExMTg5MzQwNn0.ng1OTlHEHbM9tDNJp3mkXK6qupdC8J3cjzs4gjrTtuA';
  var GAME_ID = 'hero-vs-villain';
  var SHARE_PAGE_URL = 'https://decisionmaker.kr/hero/';
  var TRACK_OFF = (function () {
    try { if (location.search.indexOf('notrack') >= 0) return true; } catch (e) {}
    try { if (localStorage.getItem('dm_track_off') === '1') return true; } catch (e) {}
    return false;
  })();
  var sessionId = (function () {
    try {
      var k = 'hvv_sid';
      var v = sessionStorage.getItem(k);
      if (!v) {
        v = (window.crypto && typeof crypto.randomUUID === 'function')
          ? crypto.randomUUID()
          : 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem(k, v);
      }
      return v;
    } catch (e) {
      return 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }
  })();

  function track(eventType, extra) {
    if (TRACK_OFF) return;
    try {
      var payload = Object.assign({ game_id: GAME_ID, session_id: sessionId, event_type: eventType }, extra || {});
      fetch(SUPA_URL, {
        method: 'POST',
        headers: {
          apikey: SUPA_ANON,
          Authorization: 'Bearer ' + SUPA_ANON,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  /* ------------------------------------------------------------- emblems */

  var EMBLEMS = {
    sun: '<circle cx="60" cy="60" r="21" fill="currentColor"/><path d="M60 8v15M60 97v15M8 60h15M97 60h15M23 23l11 11M86 86l11 11M97 23 86 34M34 86 23 97" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/>',
    shield: '<path d="M60 10 102 24v34c0 28-18 44-42 54-24-10-42-26-42-54V24z" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round"/><path d="M60 32v50" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/>',
    lantern: '<path d="M42 28a18 18 0 0 1 36 0" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><rect x="32" y="28" width="56" height="68" rx="7" fill="none" stroke="currentColor" stroke-width="8"/><path d="M60 44c10 11 12 23 0 34-12-11-10-23 0-34z" fill="currentColor"/>',
    wind: '<path d="M14 40h50a13 13 0 1 0-13-13M14 62h68a13 13 0 1 1-13 13M14 84h42a11 11 0 1 1-11 11" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>',
    wave: '<path d="M12 42c12-15 24-15 36 0s24 15 36 0 18-12 24-6M12 68c12-15 24-15 36 0s24 15 36 0 18-12 24-6M12 94c12-15 24-15 36 0s24 15 36 0 18-12 24-6" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>',
    frost: '<path d="M60 12v96M18 36l84 48M102 36 18 84M44 18l16 16M76 18 60 34M44 102l16-16M76 102 60 86M18 52l18-4M18 68l18 4M102 52l-18-4M102 68l-18 4" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',
    gear: '<circle cx="60" cy="60" r="19" fill="none" stroke="currentColor" stroke-width="8"/><path d="M60 8v16M60 96v16M8 60h16M96 60h16M23 23l12 12M85 85l12 12M97 23 85 35M35 85 23 97" stroke="currentColor" stroke-width="11" stroke-linecap="butt" fill="none"/><circle cx="60" cy="60" r="6" fill="currentColor"/>',
    prism: '<path d="M60 14 108 102H12z" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round"/><path d="M60 46 40 102M60 46l20 56M60 46V14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
    hourglass: '<path d="M30 12h60M30 108h60M36 12c0 27 24 33 24 48s-24 21-24 48M84 12c0 27-24 33-24 48s24 21 24 48" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
    sound: '<circle cx="24" cy="60" r="7" fill="currentColor"/><path d="M40 40a28 28 0 0 1 0 40M58 28a46 46 0 0 1 0 64M76 16a64 64 0 0 1 0 88" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>',
    anvil: '<path d="M14 42h68c0 14-5 22-15 25l7 17H44l7-17c-15-2-25-10-33-25z" fill="currentColor"/><path d="M26 98h68" stroke="currentColor" stroke-width="10" stroke-linecap="round" fill="none"/>',
    leaf: '<path d="M60 12C32 24 20 58 26 90c28 6 64-4 78-34 6-14 2-30-44-44z" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round"/><path d="M40 84c12-22 26-38 44-52" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',
    star: '<path d="M60 10l13 36h38l-31 22 12 37-32-23-32 23 12-37-31-22h38z" fill="currentColor"/>',
    branch: '<path d="M18 102C38 72 62 46 100 20" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M44 74C32 76 22 70 18 60c12-2 22 4 26 14zM58 56c-2-12 4-22 14-26 2 12-4 22-14 26zM76 40c8 6 12 16 10 26-10-6-14-16-10-26zM88 28c10-4 20 0 26 8-10 4-20 0-26-8z" fill="currentColor"/>',
    wing: '<path d="M12 84C38 44 68 28 108 20c-8 18-12 34-20 46-12 18-32 24-52 26l-6 20-8-24z" fill="currentColor"/><path d="M38 72C56 56 74 44 96 34" fill="none" stroke="rgba(20,17,15,.35)" stroke-width="6" stroke-linecap="round"/>',
    moon: '<path d="M78 12a46 46 0 1 0 30 76A40 40 0 0 1 78 12z" fill="currentColor"/>',
    crack: '<path d="M68 8 28 68h27l-11 44 46-64H62z" fill="currentColor"/>',
    ghostlamp: '<path d="M60 10c15 20 22 32 22 46a22 22 0 0 1-44 0c0-14 7-26 22-46z" fill="currentColor"/><path d="M18 96c10-9 20-9 30 0s20 9 30 0 16-7 24-2" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',
    flame: '<path d="M60 8c8 22 27 32 27 58 0 20-12 38-27 38S33 86 33 66c0-14 8-22 14-30 2 10 6 12 8 16 0-18 2-30 5-44z" fill="currentColor"/>',
    storm: '<path d="M30 66a18 18 0 0 1 4-35 24 24 0 0 1 46-6 18 18 0 0 1 10 41z" fill="currentColor"/><path d="M58 64 44 90h14l-7 22 24-32H60z" fill="currentColor"/>',
    whirl: '<path d="M60 60c0-10 8-16 18-16 16 0 26 12 26 28 0 22-18 38-42 38M60 60c0 10-8 16-18 16-16 0-26-12-26-28 0-22 18-38 42-38" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>',
    ghostgear: '<circle cx="60" cy="60" r="27" fill="none" stroke="currentColor" stroke-width="9"/><path d="M60 14v12M60 94v12M14 60h12M94 60h12M27 27l9 9M84 84l9 9M93 27 84 36M36 84 27 93" stroke="currentColor" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="49" cy="56" r="5" fill="currentColor"/><circle cx="71" cy="56" r="5" fill="currentColor"/><path d="M50 72h20" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/>',
    mirror: '<path d="M60 8 108 60 60 112 12 60z" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round"/><path d="M40 60h40M60 40v40" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/>',
    jackal: '<path d="M28 26c18 16 24 38 16 64-2 8-6 14-10 18 12-40 4-62-6-82zM54 20c20 18 28 42 20 70-2 8-6 14-10 18 16-42 6-66-10-88zM82 24c18 16 24 38 18 62-2 8-6 14-10 18 14-38 6-60-8-80z" fill="currentColor"/>',
    thread: '<path d="M12 38c18-12 36 12 54 0s24-8 42 0M12 60c18-12 36 12 54 0s24-8 42 0M12 82c18-12 36 12 54 0s24-8 42 0" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><circle cx="92" cy="60" r="8" fill="none" stroke="currentColor" stroke-width="6"/>',
    crown: '<path d="M16 82 10 30l27 21L60 14l23 37 27-21-6 52z" fill="currentColor"/><path d="M18 94h84" stroke="currentColor" stroke-width="10" stroke-linecap="round" fill="none"/>',
    mushroom: '<path d="M14 62a46 46 0 0 1 92 0z" fill="currentColor"/><rect x="47" y="62" width="26" height="46" rx="10" fill="currentColor"/><circle cx="40" cy="46" r="6" fill="rgba(20,17,15,.4)"/><circle cx="72" cy="40" r="8" fill="rgba(20,17,15,.4)"/><circle cx="86" cy="54" r="4" fill="rgba(20,17,15,.4)"/>',
    void: '<circle cx="60" cy="60" r="36" fill="none" stroke="currentColor" stroke-width="9"/><circle cx="60" cy="60" r="15" fill="currentColor"/><circle cx="94" cy="22" r="4" fill="currentColor"/><circle cx="24" cy="94" r="4" fill="currentColor"/><circle cx="98" cy="88" r="3" fill="currentColor"/>',
    gavel: '<g transform="rotate(-32 60 58)"><rect x="20" y="18" width="80" height="26" rx="4" fill="currentColor"/><rect x="53" y="44" width="14" height="54" rx="4" fill="currentColor"/></g><rect x="18" y="98" width="46" height="10" rx="4" fill="currentColor"/>',
    mantis: '<path d="M22 100C28 56 52 28 100 18 76 40 64 64 60 100z" fill="currentColor"/><path d="M68 102C76 70 90 50 110 42 96 60 88 80 86 102z" fill="currentColor"/>',
    ember: '<path d="M60 30c10 16 18 26 18 40a18 18 0 0 1-36 0c0-12 6-18 18-40z" fill="currentColor"/><path d="M22 26l14 16M98 26 84 42M18 60h18M84 60h18M34 94l12-12M86 94 74 82" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/>',
    veil: '<path d="M16 30c29-12 59-12 88 0 2 32-4 56-26 72-9 6-27 6-36 0-22-16-28-40-26-72z" fill="currentColor"/><path d="M30 48c8-6 16-6 24 0-8 8-16 8-24 0zM66 48c8-6 16-6 24 0-8 8-16 8-24 0z" fill="rgba(20,17,15,.45)"/>',
    scales: '<path d="M60 12v88M22 34h76M40 106h40" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M6 40a16 16 0 0 0 32 0zM82 40a16 16 0 0 0 32 0z" fill="currentColor"/>',
    card: '<g transform="rotate(10 60 60)"><rect x="32" y="14" width="56" height="92" rx="8" fill="none" stroke="currentColor" stroke-width="8"/><path d="M60 40l12 20-12 20-12-20z" fill="currentColor"/><circle cx="60" cy="90" r="5" fill="currentColor"/></g>',
    salt: '<path d="M60 10 84 40 72 82H48L36 40z" fill="currentColor"/><path d="M18 60 36 50l10 24-16 18zM102 60 84 50 74 74l16 18z" fill="currentColor" opacity=".75"/>',
    hush: '<path d="M12 36c12-10 24-10 36 0s24 10 36 0 20-8 24-2M12 62c12-10 24-10 36 0s24 10 36 0 20-8 24-2M12 88c12-10 24-10 36 0s24 10 36 0 20-8 24-2" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M22 16 98 106" stroke="currentColor" stroke-width="10" stroke-linecap="round" fill="none"/>',
    twilight: '<path d="M22 70a38 38 0 0 1 76 0z" fill="currentColor"/><path d="M10 70h100M24 86h72M40 102h40" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/>',
    eclipse: '<circle cx="60" cy="60" r="32" fill="none" stroke="currentColor" stroke-width="9"/><path d="M60 6v14M60 100v14M6 60h14M100 60h14M22 22l10 10M88 88l10 10M98 22 88 32M32 88 22 98" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/>',
    bell: '<path d="M60 12c-18 0-28 14-28 34 0 22-6 30-14 38h84c-8-8-14-16-14-38 0-20-10-34-28-34z" fill="currentColor"/><circle cx="60" cy="98" r="9" fill="currentColor"/><path d="M60 12V6" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/>',
    thorn: '<circle cx="60" cy="60" r="24" fill="none" stroke="currentColor" stroke-width="8"/><path d="M60 4l9 22M112 38l-21 10M112 86l-21-10M60 116l-9-22M8 86l21-10M8 38l21 10" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/>'
  };

  function emblemSvg(key) {
    var inner = EMBLEMS[key] || EMBLEMS.star;
    return '<svg class="emblem-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  /* ------------------------------------------------------------ static i18n */

  var I18N = {
    ko: {
      coverCaption: '어느 날, 당신 안에서 40명의 영웅과 빌런이 깨어난다…',
      startSpeech: '8개의 질문으로 당신 안에 숨은 캐릭터를 깨웁니다. 히어로일지 빌런일지, 끝나야 압니다.',
      coverSub: '오리지널 코믹북 성향 테스트 · 딱 8문항',
      promise1: '개의 질문', promise2: '명의 오리지널', promise3: '개의 정답 힌트',
      startCta: '성향 테스트 시작!',
      codexBtn: '40종 캐릭터 도감 보기',
      codexBtnShort: '40종 도감',
      startFoot: '오리지널 캐릭터 40종 (히어로 15 · 다크 히어로 10 · 빌런 15) · 8문항',
      questionLabel: '질문', backBtn: '이전', oracleSays: '오라클의 질문',
      answerHint: '정답은 없어요. 오늘의 당신, 본능대로 골라 보세요.',
      resultTag: '성향 판독 완료!', flipBtn: '카드 뒤집기', flipBackBtn: '앞면 보기',
      statsTitle: '능력치', skillTitle: '고유 능력', storyTitle: '고유 서사', rivalTitle: '호적수',
      axesTitle: '성향 판독', keyChoicesTitle: '이 결과로 이어진 선택',
      ledShowAll: '내가 고른 8개 선택 모두 보기', ledHideAll: '접기',
      ledAllNote: 'Q1~Q8 · 내가 고른 선택과 성향 기여',
      shareBtn: '공유하기', againBtn: '다시 도전',
      edgeGuard: '수호 쪽 경계', edgeShift: '변혁 쪽 경계',
      codexKicker: 'ORACLE COMICS · ROSTER', codexTitle: '40종 캐릭터 도감',
      filterAll: '전체 40', filterHero: '히어로 15', filterDark: '다크 히어로 10', filterVillain: '빌런 15',
      sheetKicker: 'CHARACTER FILE', close: '닫기',
      rivalKicker: 'RIVAL PREVIEW', rivalModalTitle: '나의 호적수', rivalRelation: '나와의 관계', rivalOpen: '전체 프로필 보기',
      shareKicker: 'SHARE TEXT', shareTitle: '친구에게 보내기',
      shareSheetSub: '아래 문구를 길게 눌러 복사해 친구에게 보내 줘!', shareClose: '확인',
      shareToast: '공유 문구가 복사됐어요!', shareToastFail: '공유 문구를 길게 눌러 복사해 줘!',
      backToApps: 'Apps & Games로 돌아가기', supportLink: '☕ 개발자 응원하기 (커피 한 잔)'
    },
    en: {
      coverCaption: 'One day, forty heroes and villains wake inside you…',
      startSpeech: 'Eight questions will wake the character hidden in you. Hero or villain? You only find out at the end.',
      coverSub: 'ORIGINAL COMIC PERSONALITY TEST · JUST 8 QUESTIONS',
      promise1: 'QUESTIONS', promise2: 'ORIGINALS', promise3: 'HINTS GIVEN',
      startCta: 'START THE TEST!',
      codexBtn: 'VIEW ALL 40 CHARACTERS',
      codexBtnShort: '40 CODEX',
      startFoot: '40 ORIGINAL CHARACTERS (15 HERO · 10 DARK HERO · 15 VILLAIN) · 8 QUESTIONS',
      questionLabel: 'QUESTION', backBtn: 'BACK', oracleSays: 'THE ORACLE ASKS',
      answerHint: 'No wrong answers. Pick what today\'s you would really do.',
      resultTag: 'VERDICT IS IN!', flipBtn: 'FLIP CARD', flipBackBtn: 'FRONT OF CARD',
      statsTitle: 'STATS', skillTitle: 'SIGNATURE ABILITY', storyTitle: 'ORIGIN STORY', rivalTitle: 'RIVAL',
      axesTitle: 'TENDENCY READOUT', keyChoicesTitle: 'CHOICES THAT LED HERE',
      ledShowAll: 'VIEW ALL 8 OF MY CHOICES', ledHideAll: 'COLLAPSE',
      ledAllNote: 'Q1–Q8 · YOUR CHOICES AND TENDENCY CONTRIBUTION',
      shareBtn: 'SHARE', againBtn: 'PLAY AGAIN',
      edgeGuard: 'GUARD-LEANING EDGE', edgeShift: 'TRANSFORM-LEANING EDGE',
      codexKicker: 'ORACLE COMICS · ROSTER', codexTitle: 'THE 40 CHARACTERS',
      filterAll: 'ALL 40', filterHero: 'HEROES 15', filterDark: 'DARK HEROES 10', filterVillain: 'VILLAINS 15',
      sheetKicker: 'CHARACTER FILE', close: 'CLOSE',
      rivalKicker: 'RIVAL PREVIEW', rivalModalTitle: 'YOUR RIVAL', rivalRelation: 'RELATION TO YOU', rivalOpen: 'OPEN FULL PROFILE',
      shareKicker: 'SHARE TEXT', shareTitle: 'SEND TO A FRIEND',
      shareSheetSub: 'Long-press the text below to copy it, then send it to a friend!', shareClose: 'OK',
      shareToast: 'Share text copied!', shareToastFail: 'Long-press the text below to copy it!',
      backToApps: 'Back to Apps & Games', supportLink: '☕ Buy the developer a coffee'
    }
  };

  var STAT_LABELS = [
    { key: 'power', ko: '파워', en: 'POWER' },
    { key: 'agility', ko: '스피드', en: 'SPEED' },
    { key: 'wit', ko: '지혜', en: 'WIT' },
    { key: 'will', ko: '의지', en: 'WILL' }
  ];

  var SFX = ['WHOOSH!', 'ZAP!', 'BAM!', 'AHA!', 'KRAKOOM!', 'ZOKK!', 'BOOM!', 'THUD!'];

  var state = {
    lang: 'ko',
    screen: 'start',
    quiz: null,
    result: null,
    locked: false,
    timer: null,
    flipped: false,
    choicesOpen: false,
    codexFilter: 'all',
    sheetCharId: null,
    rivalContext: null
  };

  var lastFocus = null;
  var toastTimer = null;

  function t(key) {
    var table = I18N[state.lang] || I18N.ko;
    if (table[key] != null) return table[key];
    return I18N.ko[key] != null ? I18N.ko[key] : key;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function charName(c) { return state.lang === 'ko' ? c.ko : c.en; }
  function charNameOther(c) { return state.lang === 'ko' ? c.en : c.ko; }
  function charEpithet(c) { return state.lang === 'ko' ? c.epithetKo : c.epithetEn; }
  function charEpithetOther(c) { return state.lang === 'ko' ? c.epithetEn : c.epithetKo; }
  function charQuote(c) { return state.lang === 'ko' ? c.quoteKo : c.quoteEn; }
  function charSkill(c) { return state.lang === 'ko' ? c.skillKo : c.skillEn; }
  function charSkillDesc(c) { return state.lang === 'ko' ? c.skillDescKo : c.skillDescEn; }
  function charStory(c) { return state.lang === 'ko' ? c.storyKo : c.storyEn; }
  function charRivalLine(c) { return state.lang === 'ko' ? c.rivalLineKo : c.rivalLineEn; }
  function factionLabel(f) { return state.lang === 'ko' ? H.FACTIONS[f].ko : H.FACTIONS[f].en; }
  function factionBadge(c) { return state.lang === 'ko' ? H.FACTIONS[c.faction].badgeKo : H.FACTIONS[c.faction].badgeEn; }
  function factionDesc(f) { return state.lang === 'ko' ? H.FACTIONS[f].descKo : H.FACTIONS[f].descEn; }
  function edgeLabel(c) { return c.edge === 'shift' ? t('edgeShift') : t('edgeGuard'); }
  function isDark(c) { return c.faction === 'dark'; }

  /* --------------------------------------------------------- oracle cuts */

  /* Four 16:9 comic-book cuts of the Oracle's crystal orb, one per two questions:
   * q1-q2 -> oracle_q1, q3-q4 -> oracle_q2, q5-q6 -> oracle_q3, q7-q8 -> oracle_q4. */
  var ORACLE_CUTS = ['oracle_q1.jpg', 'oracle_q2.jpg', 'oracle_q3.jpg', 'oracle_q4.jpg'];

  function oracleCutIndex(no) {
    var idx = Math.floor((no - 1) / 2);
    if (idx < 0) idx = 0;
    if (idx > ORACLE_CUTS.length - 1) idx = ORACLE_CUTS.length - 1;
    return idx;
  }

  function oracleAlt() {
    return state.lang === 'ko' ? '오라클의 수정 마법 구슬' : "The Oracle's crystal orb";
  }

  /* ------------------------------------------------------------ art loader
   * 2026-12-20 모바일·인앱 브라우저(인스타그램 웹뷰, 느린 5G)에서 이미지 요청이
   * 한 번 끊겼을 때 문양(placeholder)만 남고 그림이 끝내 안 뜨던 문제 대응.
   *  - 분리된 new Image() probe 제거 → 화면의 <img>에 직접 바인딩
   *  - 경로 끝 슬래시가 없는 주소(/hero)로 열려도 assets/ 가 깨지지 않는 절대 경로
   *  - onerror·지연(타임아웃) 시 캐시버스터를 붙여 최대 2회 재시도
   *  - 그래도 실패하면 online 복귀·탭 복귀 시점에 한 번 더 시도
   *  - img.onload + naturalWidth > 0 을 확인한 뒤에만 has-art 표시 */
  var artSeq = 0;
  var ART_RETRY_MAX = 2;
  var ART_RETRY_DELAY = [350, 900];
  var ART_TIMEOUT = [10000, 15000, 20000];
  var artRetryQueue = [];

  var ART_BASE = (function () {
    try {
      var base = document.baseURI || location.href;
      var u = new URL(base);
      var path = u.pathname || '/';
      if ((u.protocol === 'http:' || u.protocol === 'https:') &&
          !/\/$/.test(path) && !/\.html?$/i.test(path)) {
        /* https://decisionmaker.kr/hero 처럼 끝 슬래시가 없으면 상대경로
         * assets/ 가 https://decisionmaker.kr/assets/ 로 풀려 404 가 난다. */
        return u.origin + path + '/assets/';
      }
      return new URL('assets/', base).href;
    } catch (e) {
      return 'assets/';
    }
  })();

  function artUrl(file, attempt) {
    return ART_BASE + file + (attempt ? ('?r=' + attempt + '&t=' + Date.now()) : '');
  }

  function retryPendingArt() {
    var q = artRetryQueue.slice();
    artRetryQueue.length = 0;
    for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} }
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('online', retryPendingArt);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) retryPendingArt();
    });
  }

  function bindArt(frame, img, file, alt, cls, tokenAttr, fileAttr) {
    var token = String(++artSeq);
    frame.setAttribute(tokenAttr, token);
    frame.classList.remove(cls);
    img.hidden = true;
    img.alt = alt || '';
    try { img.loading = 'eager'; } catch (e) {}
    var attempt = 0;
    var timer = null;

    function isCurrent() { return frame.getAttribute(tokenAttr) === token; }
    function clearTimer() { if (timer) { clearTimeout(timer); timer = null; } }
    function detach() { img.onload = null; img.onerror = null; }

    function finish() {
      clearTimer();
      detach();
      frame.classList.add(cls);
      img.hidden = false;
      frame.setAttribute(fileAttr, file);
    }

    function scheduleRetry() {
      if (!isCurrent()) return;
      if (attempt >= ART_RETRY_MAX) {
        /* 최종 실패 — 문양을 남긴 채로 온라인 복귀·탭 복귀 때 한 번 더 시도 */
        artRetryQueue.push(function () {
          if (!isCurrent() || frame.classList.contains(cls)) return;
          attempt = 0;
          start();
        });
        return;
      }
      attempt += 1;
      var delay = ART_RETRY_DELAY[attempt - 1] || 900;
      timer = setTimeout(start, delay);
    }

    function onFail(myAttempt) {
      if (!isCurrent() || myAttempt !== attempt) return;
      clearTimer();
      detach();
      scheduleRetry();
    }

    function start() {
      if (!isCurrent()) return;
      clearTimer();
      detach();
      var myAttempt = attempt;
      img.onload = function () {
        if (!isCurrent() || myAttempt !== attempt) return;
        if (img.naturalWidth > 0) finish();
        else onFail(myAttempt);
      };
      img.onerror = function () { onFail(myAttempt); };
      img.src = artUrl(file, attempt);
      if (img.complete && img.naturalWidth > 0) { finish(); return; }
      timer = setTimeout(function () { onFail(myAttempt); }, ART_TIMEOUT[Math.min(attempt, ART_TIMEOUT.length - 1)]);
    }

    start();
  }

  function attachOracleArt(no) {
    var fig = $('oracleCut');
    var img = $('oracleImg');
    if (!fig || !img) return;
    var idx = oracleCutIndex(no);
    var file = ORACLE_CUTS[idx];
    var label = $('oracleCutLabel');
    if (label) label.textContent = 'CUT ' + pad2(idx + 1);
    var alt = oracleAlt();
    if (fig.getAttribute('data-oracle-file') === file && fig.classList.contains('has-art')) {
      img.alt = alt;
      return;
    }
    bindArt(fig, img, file, alt, 'has-art', 'data-oracle-token', 'data-oracle-file');
  }

  var oraclePreload = [];
  function preloadOracleCuts() {
    for (var i = 0; i < ORACLE_CUTS.length; i++) {
      var im = new Image();
      im.src = artUrl(ORACLE_CUTS[i], 0);
      oraclePreload.push(im); /* Safari 인앱 브라우저에서 GC 로 사라지지 않게 참조 유지 */
    }
  }

  /* ------------------------------------------------------------- art loader */

  function attachArt(frame, img, file, alt) {
    bindArt(frame, img, file, alt, 'has-art', 'data-art-token', 'data-art-file');
  }

  function attachCoverArt() {
    var cover = $('cover');
    var img = $('coverImg');
    if (!cover || !img) return;
    bindArt(cover, img, 'cover.jpg', '', 'has-cover', 'data-art-token', 'data-art-file');
  }

  function placeholderHTML(c) {
    return '<div class="ph" style="--ph1:' + c.colors[0] + ';--ph2:' + c.colors[1] + '">' +
      '<div class="ph-burst"></div>' +
      '<div class="ph-dots"></div>' +
      '<div class="ph-ring"><div class="ph-emblem">' + emblemSvg(c.emblem) + '</div></div>' +
      '</div>';
  }

  /* ------------------------------------------------------------- language */

  function applyStaticI18n() {
    document.documentElement.lang = state.lang;
    $$('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var table = I18N[state.lang] || I18N.ko;
      if (table[key] != null) el.textContent = table[key];
    });
    $('langSwitch').setAttribute('aria-label', state.lang === 'ko' ? '언어 선택' : 'Language');
    $$('.lang-btn').forEach(function (btn) {
      var on = btn.getAttribute('data-lang') === state.lang;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('shareBtn').setAttribute('aria-label', state.lang === 'ko' ? '결과 공유하기' : 'Share result');
  }

  function setLang(lang) {
    if (lang !== 'ko' && lang !== 'en') return;
    if (state.lang === lang) return;
    state.lang = lang;
    try { sessionStorage.setItem('hvv_lang', lang); } catch (e) {}
    refreshLanguage();
  }

  function refreshLanguage() {
    applyStaticI18n();
    if (state.screen === 'quiz') renderQuestionView(false);
    if (state.screen === 'result' && state.result) renderResult();
    if (!$('codexModal').hidden) buildCodex();
    if (!$('charModal').hidden && state.sheetCharId) renderCharModal(H.getChar(state.sheetCharId));
    if (!$('rivalModal').hidden) renderRivalModal();
    if (!$('shareModal').hidden && state.result) $('shareText').textContent = buildShareMessage();
  }

  /* --------------------------------------------------------------- screens */

  function setScreen(name) {
    state.screen = name;
    $('app').setAttribute('data-screen', name);
    $('screenStart').hidden = name !== 'start';
    $('screenQuiz').hidden = name !== 'quiz';
    $('screenResult').hidden = name !== 'result';
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function openModal(id) {
    lastFocus = document.activeElement;
    $(id).hidden = false;
    var focusTarget = $(id).querySelector('.modal-x');
    if (focusTarget) {
      setTimeout(function () { try { focusTarget.focus({ preventScroll: true }); } catch (e) {} }, 30);
    }
  }

  function closeModal(id) {
    var modal = $(id);
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function topOpenModal() {
    if (!$('charModal').hidden) return 'charModal';
    if (!$('rivalModal').hidden) return 'rivalModal';
    if (!$('codexModal').hidden) return 'codexModal';
    if (!$('shareModal').hidden) return 'shareModal';
    return null;
  }

  /* ------------------------------------------------------------------ quiz */

  function startGame() {
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    ['codexModal', 'charModal', 'rivalModal', 'shareModal'].forEach(function (id) { $(id).hidden = true; });
    state.quiz = H.createEngine();
    state.result = null;
    state.locked = false;
    state.flipped = false;
    state.choicesOpen = false;
    $('flipCard').classList.remove('is-flipped');
    setScreen('quiz');
    renderQuestionView(true);
  }

  function renderProgress(answered, total) {
    var dots = $$('#progressDots i');
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('is-done', i < answered);
      dots[i].classList.toggle('is-current', i === answered && answered < total);
    }
  }

  function renderQuestionView(pop) {
    if (!state.quiz) return;
    var q = state.quiz.nextQuestion();
    if (!q) return;
    var lang = state.lang;
    var answered = state.quiz.progress();
    $('qNum').textContent = String(q.no);
    $('qSceneNo').textContent = 'SCENE ' + pad2(q.no);
    $('qScene').textContent = lang === 'ko' ? q.sceneKo : q.sceneEn;
    $('questionText').textContent = lang === 'ko' ? q.textKo : q.textEn;
    $('optA').textContent = lang === 'ko' ? q.opts[0].labelKo : q.opts[0].labelEn;
    $('optB').textContent = lang === 'ko' ? q.opts[1].labelKo : q.opts[1].labelEn;
    $('quizSfx').textContent = SFX[(q.no - 1) % SFX.length];
    attachOracleArt(q.no);
    renderProgress(answered, H.QUIZ_LENGTH);
    $('quizBack').disabled = answered <= 0;
    if (pop) {
      var panel = $('questionPanel');
      panel.style.animation = 'none';
      void panel.offsetWidth;
      panel.style.animation = 'pageIn .2s ease-out';
    }
  }

  function handleAnswer(optId, btn) {
    if (state.locked || !state.quiz || state.screen !== 'quiz') return;
    var qNow = state.quiz.nextQuestion();
    var res = state.quiz.answer(optId);
    state.locked = true;
    if (qNow) {
      var chosen = null;
      for (var oi = 0; oi < qNow.opts.length; oi++) if (qNow.opts[oi].id === optId) chosen = qNow.opts[oi];
      track('answer', {
        question_id: qNow.id,
        question_text: state.lang === 'ko' ? qNow.textKo : qNow.textEn,
        choice_text: chosen ? (state.lang === 'ko' ? chosen.labelKo : chosen.labelEn) : optId,
        result_key: optId,
        meta: { step: qNow.no, scene: state.lang === 'ko' ? qNow.sceneKo : qNow.sceneEn, lang: state.lang }
      });
    }
    if (btn) {
      btn.classList.add('is-pressed');
      setTimeout(function () { btn.classList.remove('is-pressed'); }, 120);
    }
    if (res.done) {
      state.timer = setTimeout(finishQuiz, 190);
    } else {
      state.timer = setTimeout(function () {
        state.locked = false;
        renderQuestionView(true);
      }, 160);
    }
  }

  function handleBack() {
    if (state.locked || !state.quiz || state.screen !== 'quiz') return;
    if (state.quiz.goBack()) renderQuestionView(false);
  }

  function trackResult() {
    var r = state.result;
    if (!r) return;
    var c = r.char;
    track('result', {
      question_id: 'result',
      choice_text: factionBadge(c) + ' / ' + charName(c) + ' / ' + charEpithet(c),
      result_key: c.id,
      meta: {
        faction: c.faction, name_ko: c.ko, name_en: c.en, rival: c.rival,
        answers: r.answers.join(''), profile: r.profile, axisPct: r.axisPct, lang: state.lang
      }
    });
  }

  function finishQuiz() {
    state.timer = null;
    state.locked = false;
    state.result = state.quiz.getResult();
    if (!state.result) return;
    state.flipped = false;
    state.choicesOpen = false;
    $('flipCard').classList.remove('is-flipped');
    setScreen('result');
    renderResult();
    trackResult();
  }

  /* ---------------------------------------------------------------- result */

  function statsHTML(c) {
    var h = '';
    for (var i = 0; i < STAT_LABELS.length; i++) {
      var st = STAT_LABELS[i];
      var v = c.stats[st.key];
      h += '<div class="stat-row">' +
        '<span class="stat-label">' + esc(state.lang === 'ko' ? st.ko : st.en) + '</span>' +
        '<span class="stat-bar"><span class="stat-fill" style="display:block;width:' + (v * 10) + '%;--fc-bar:' + c.colors[0] + '"></span></span>' +
        '<span class="stat-val">' + v + '</span>' +
        '</div>';
    }
    return h;
  }

  function renderResult() {
    var r = state.result;
    if (!r) return;
    var c = r.char;
    var rival = r.rival;
    var lang = state.lang;

    $('flipCard').classList.toggle('is-flipped', state.flipped);

    /* ---- front ---- */
    $('frontPlaceholder').innerHTML = placeholderHTML(c);
    attachArt($('frontArt'), $('frontImg'), c.file, charName(c));
    var badge = $('frontBadge');
    badge.textContent = factionBadge(c);
    badge.className = 'faction-badge fb-' + c.faction;
    $('frontNo').textContent = 'No. ' + pad2(c.no) + ' / 40';
    $('frontQuote').textContent = charQuote(c);
    var eyebrowParts = [factionBadge(c)];
    if (isDark(c)) eyebrowParts.push(edgeLabel(c));
    eyebrowParts.push(charEpithet(c));
    $('frontEyebrow').textContent = eyebrowParts.join(' · ');
    var nameEl = $('frontName');
    nameEl.textContent = charName(c);
    nameEl.classList.toggle('is-en', lang === 'en');
    $('frontSub').textContent = charNameOther(c) + ' · ' + charEpithetOther(c);

    /* ---- back ---- */
    $('backBadge').textContent = factionBadge(c);
    $('backBadge').className = 'back-badge fb-' + c.faction;
    $('backBadge').style.setProperty('--fc-badge', c.colors[0]);
    var backName = $('backName');
    backName.textContent = charName(c);
    backName.classList.toggle('is-en', lang === 'en');
    $('statsList').innerHTML = statsHTML(c);
    var skillEl = $('skillName');
    skillEl.textContent = charSkill(c);
    skillEl.classList.toggle('is-en', lang === 'en');
    $('skillDesc').textContent = charSkillDesc(c);
    $('storyText').textContent = charStory(c);

    $('rivalThumb').innerHTML = emblemSvg(rival.emblem);
    $('rivalThumb').style.setProperty('--rv1', rival.colors[0]);
    $('rivalThumb').style.setProperty('--rv2', rival.colors[1]);
    var rn = $('rivalName');
    rn.textContent = charName(rival);
    rn.classList.toggle('is-en', lang === 'en');
    $('rivalLine').textContent = charRivalLine(c);

    /* ---- verdict ---- */
    var verdict = lang === 'ko'
      ? '판독 결과 — <b>[' + esc(factionBadge(c)) + '] ' + esc(charName(c)) + '</b> · ' + esc(charEpithet(c))
      : 'VERDICT — <b>[' + esc(factionBadge(c)) + '] ' + esc(charName(c)) + '</b> · ' + esc(charEpithet(c));
    $('verdictLine').innerHTML = verdict;

    /* ---- tendency readout ---- */
    var rf = $('readoutFaction');
    rf.textContent = factionDesc(c.faction) + (isDark(c) ? ' · ' + edgeLabel(c) : '');

    var axesHtml = '';
    for (var i = 0; i < H.AXES.length; i++) {
      var ax = H.AXES[i];
      var val = r.profile[ax.key];
      var posPct = H.axisPercent(ax.key, val);
      var negPct = 100 - posPct;
      var posName = lang === 'ko' ? ax.posKo : ax.posEn;
      var negName = lang === 'ko' ? ax.negKo : ax.negEn;
      var posOn = val > 0, negOn = val < 0;
      axesHtml += '<div class="axis-row" data-axis="' + ax.key + '">' +
        '<div class="axis-top">' +
          '<span class="axis-side' + (posOn ? ' is-on' : '') + '"><b>' + esc(posName) + '</b><span class="axis-pct">' + posPct + '%</span></span>' +
          '<span class="axis-side' + (negOn ? ' is-on' : '') + '"><span class="axis-pct">' + negPct + '%</span><b>' + esc(negName) + '</b></span>' +
        '</div>' +
        '<div class="axis-track" style="background:linear-gradient(90deg,#2a63e8 0%,#fbf4e2 50%,#e3242b 100%)">' +
          '<span class="axis-dot" style="left:' + posPct + '%"></span>' +
        '</div>' +
      '</div>';
    }
    $('axesList').innerHTML = axesHtml;

    var ledHtml = '';
    for (var j = 0; j < r.keyChoices.length; j++) {
      var kc = r.keyChoices[j];
      var scene = lang === 'ko' ? kc.q.sceneKo : kc.q.sceneEn;
      var optLabel = lang === 'ko' ? kc.opt.labelKo : kc.opt.labelEn;
      ledHtml += '<div class="led-row">' +
        '<span class="led-no">Q' + kc.q.no + '</span>' +
        '<div class="led-body">' +
          '<div class="led-q">' + esc(scene) + '</div>' +
          '<div class="led-a">' + esc(optLabel) + '</div>' +
        '</div>' +
      '</div>';
    }
    $('ledList').innerHTML = ledHtml;

    /* all 8 choices (collapsed by default) with each choice's tendency contribution */
    var allHtml = '';
    if (r.allChoices) {
      for (var k = 0; k < r.allChoices.length; k++) {
        var ac = r.allChoices[k];
        var acScene = lang === 'ko' ? ac.q.sceneKo : ac.q.sceneEn;
        var acLabel = lang === 'ko' ? ac.opt.labelKo : ac.opt.labelEn;
        allHtml += '<div class="led-row led-all-row' + (ac.isKey ? ' is-key' : '') + '">' +
          '<span class="led-no">Q' + ac.q.no + '</span>' +
          '<div class="led-body">' +
            '<div class="led-q">' + esc(acScene) + '</div>' +
            '<div class="led-a">' + esc(acLabel) + '</div>' +
          '</div>' +
          '<span class="led-contrib" data-axis="' + ac.axis + '">' + esc(axisContribution(ac.axis, ac.delta)) + '</span>' +
        '</div>';
      }
    }
    $('ledAllList').innerHTML = allHtml;
    applyLedToggle();
    $('resultStep').textContent = '8 / 8';
  }

  function axisContribution(axisKey, dv) {
    var ax = null;
    for (var i = 0; i < H.AXES.length; i++) if (H.AXES[i].key === axisKey) ax = H.AXES[i];
    if (!ax) return '';
    var posName = state.lang === 'ko' ? ax.posKo : ax.posEn;
    var negName = state.lang === 'ko' ? ax.negKo : ax.negEn;
    var label = dv > 0 ? posName : negName;
    return label + ' ' + (dv > 0 ? '+' : '−') + Math.abs(dv);
  }

  function applyLedToggle() {
    var btn = $('ledToggle');
    var panel = $('ledAll');
    if (!btn || !panel) return;
    panel.hidden = !state.choicesOpen;
    btn.setAttribute('aria-expanded', state.choicesOpen ? 'true' : 'false');
    var txt = $('ledToggleText');
    if (txt) txt.textContent = t(state.choicesOpen ? 'ledHideAll' : 'ledShowAll');
    var arrow = $('ledToggleArrow');
    if (arrow) arrow.textContent = state.choicesOpen ? '▴' : '▾';
  }

  function setFlipped(flipped) {
    state.flipped = !!flipped;
    $('flipCard').classList.toggle('is-flipped', state.flipped);
  }

  /* --------------------------------------------------------------- codex */

  function openCodex() {
    state.codexFilter = state.codexFilter || 'all';
    buildCodex();
    openModal('codexModal');
  }

  function buildCodex() {
    var grid = $('codexGrid');
    if (!grid) return;
    $$('#codexFilters .codex-chip').forEach(function (chip) {
      chip.classList.toggle('is-on', chip.getAttribute('data-filter') === state.codexFilter);
    });
    var list = H.CHARS.filter(function (c) {
      return state.codexFilter === 'all' || c.faction === state.codexFilter;
    });
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      html += '<button class="codex-tile" type="button" data-char-id="' + c.id + '" aria-label="' + esc(charName(c)) + '">' +
        '<span class="ct-thumb" style="--ct1:' + c.colors[0] + ';--ct2:' + c.colors[1] + '">' + emblemSvg(c.emblem) + '</span>' +
        '<span class="ct-info">' +
          '<span class="ct-no">No. ' + pad2(c.no) + '</span>' +
          '<span class="ct-name">' + esc(charName(c)) + '</span>' +
          '<span class="ct-faction">' + esc(factionLabel(c.faction)) + (isDark(c) ? ' · ' + esc(edgeLabel(c)) : '') + '</span>' +
        '</span>' +
      '</button>';
    }
    grid.innerHTML = html;
  }

  /* ------------------------------------------------------- character sheet */

  function openCharModal(id) {
    var c = H.getChar(id);
    if (!c) return;
    state.sheetCharId = id;
    renderCharModal(c);
    openModal('charModal');
    var body = $('charSheetBody');
    if (body) body.scrollTop = 0;
  }

  function renderCharModal(c) {
    if (!c) return;
    var lang = state.lang;
    var rival = H.getRival(c);
    var name = charName(c);
    var epithet = charEpithet(c) + (isDark(c) ? ' · ' + edgeLabel(c) : '');
    var badge = factionBadge(c);

    var rivalBlock = '';
    if (rival) {
      rivalBlock = '<div class="sheet-section">' +
        '<div class="section-title">' + esc(t('rivalTitle')) + '</div>' +
        '<button class="sheet-rival-btn" type="button" data-rival-id="' + rival.id + '">' +
          '<span class="ct-thumb" style="--ct1:' + rival.colors[0] + ';--ct2:' + rival.colors[1] + '">' + emblemSvg(rival.emblem) + '</span>' +
          '<span class="rival-texts">' +
            '<span class="sheet-rival-name' + (lang === 'en' ? ' is-en' : '') + '">' + esc(charName(rival)) + ' <small>' + esc(factionBadge(rival)) + '</small></span>' +
            '<span class="sheet-rival-line">' + esc(charRivalLine(c)) + '</span>' +
          '</span>' +
          '<span class="rival-arrow" aria-hidden="true">›</span>' +
        '</button>' +
      '</div>';
    }

    $('charSheetBody').innerHTML =
      '<div class="sheet-hero" style="--s1:' + c.colors[0] + ';--s2:' + c.colors[1] + '">' +
        '<div class="sheet-hero-top">' +
          '<div class="sheet-emblem">' + emblemSvg(c.emblem) + '</div>' +
          '<div style="min-width:0">' +
            '<span class="sheet-badge fb-' + c.faction + '">' + esc(badge) + '</span>' +
            '<div class="sheet-name' + (lang === 'en' ? ' is-en' : '') + '" id="charSheetName">' + esc(name) + '</div>' +
            '<div class="sheet-epithet">' + esc(epithet) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="sheet-quote">' + esc(charQuote(c)) + '</div>' +
      '</div>' +

      '<div class="sheet-section">' +
        '<div class="section-title">' + esc(t('statsTitle')) + '</div>' +
        '<div class="stats-list">' + statsHTML(c) + '</div>' +
      '</div>' +

      '<div class="sheet-section">' +
        '<div class="section-title">' + esc(t('skillTitle')) + '</div>' +
        '<div class="skill-block">' +
          '<div class="skill-name' + (lang === 'en' ? ' is-en' : '') + '">' + esc(charSkill(c)) + '</div>' +
          '<p class="skill-desc">' + esc(charSkillDesc(c)) + '</p>' +
        '</div>' +
      '</div>' +

      '<div class="sheet-section">' +
        '<div class="section-title">' + esc(t('storyTitle')) + '</div>' +
        '<p class="sheet-story">' + esc(charStory(c)) + '</p>' +
      '</div>' +
      rivalBlock;
  }

  /* -------------------------------------------------------- rival preview */

  function openRivalFor(myChar) {
    if (!myChar) return;
    var rival = H.getRival(myChar);
    if (!rival) return;
    state.rivalContext = { myCharId: myChar.id, rivalId: rival.id };
    renderRivalModal();
    openModal('rivalModal');
  }

  function renderRivalModal() {
    var ctx = state.rivalContext;
    if (!ctx) return;
    var rival = H.getChar(ctx.rivalId);
    var myChar = H.getChar(ctx.myCharId);
    if (!rival) return;
    var lang = state.lang;
    var badge = factionBadge(rival);
    var relText = myChar ? charRivalLine(myChar) : charRivalLine(rival);

    $('rivalPreviewBody').innerHTML =
      '<div class="rp-hero" style="--rp1:' + rival.colors[0] + ';--rp2:' + rival.colors[1] + '">' +
        '<div class="rp-emblem">' + emblemSvg(rival.emblem) + '</div>' +
        '<div class="rp-info">' +
          '<span class="rp-badge">' + esc(badge) + (isDark(rival) ? ' · ' + esc(edgeLabel(rival)) : '') + '</span>' +
          '<div class="rp-name' + (lang === 'en' ? ' is-en' : '') + '">' + esc(charName(rival)) + '</div>' +
          '<div class="rp-epithet">' + esc(charEpithet(rival)) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="rp-quote">' + esc(charQuote(rival)) + '</div>' +
      '<div class="rp-relation">' +
        '<div class="rp-relation-label">' + esc(t('rivalRelation')) + '</div>' +
        '<div class="rp-relation-text">' + esc(relText) + '</div>' +
      '</div>';
  }

  /* ----------------------------------------------------------------- share */

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-2000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ta.setSelectionRange(0, ta.value.length); } catch (e) {}
      var ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  function canNativeShare() {
    if (!navigator.share) return false;
    try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return false; }
  }

  function shareUrl() {
    /* 공식 주소로 고정 — og:url / og:image 와 같은 주소라 미리보기 카드가 붙는다 */
    return SHARE_PAGE_URL;
  }

  function buildShareMessage() {
    if (!state.result) return '';
    var c = state.result.char;
    var rival = state.result.rival;
    var lang = state.lang;
    if (lang === 'ko') {
      return [
        '내 안의 캐릭터는 [' + factionBadge(c) + '] ' + charName(c) + ' (' + charEpithet(c) + ')!',
        '\u201c' + charQuote(c) + '\u201d',
        '호적수: ' + charName(rival),
        'HERO vs VILLAIN · 40종 오리지널 성향 테스트'
      ].join('\n');
    }
    return [
      'My inner character is [' + factionBadge(c) + '] ' + charName(c) + ' (' + charEpithet(c) + ')!',
      '\u201c' + charQuote(c) + '\u201d',
      'Rival: ' + charName(rival),
      'HERO vs VILLAIN · 40 original characters · 8-question personality test'
    ].join('\n');
  }

  function showToast(msg, top) {
    var el = $('comicToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-top', !!top);
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function copyShareText(text, done) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
        return;
      }
    } catch (e) {}
    done(legacyCopy(text));
  }

  /* 1) touch devices: native share sheet (navigator.share),
   * 2) otherwise clipboard copy (navigator.clipboard → execCommand) + toast,
   * 3) if copying is blocked, open a selectable plain-text sheet for long-press copy. */
  function handleShare() {
    if (!state.result) return;
    var c = state.result.char;
    var text = buildShareMessage();
    var url = shareUrl();
    var full = url ? text + '\n' + url : text;
    var btn = $('shareBtn');
    if (btn) {
      btn.classList.add('is-pressed');
      setTimeout(function () { btn.classList.remove('is-pressed'); }, 150);
    }
    /* 공유 창이 뜨기 전에 기록한다 (keepalive 전송) */
    track('share', {
      question_id: 'share',
      choice_text: factionBadge(c) + ' / ' + charName(c) + ' / ' + charEpithet(c),
      result_key: c.id,
      meta: { share_url: url, lang: state.lang }
    });
    function showSelectableSheet() {
      $('shareText').textContent = full;
      openModal('shareModal');
      showToast(t('shareToastFail'), true);
    }
    function copyPath() {
      copyShareText(full, function (ok) {
        if (ok) showToast(t('shareToast'));
        else showSelectableSheet();
      });
    }
    if (canNativeShare()) {
      var p = null;
      try {
        p = url
          ? navigator.share({ title: 'HERO vs VILLAIN', text: text, url: url })
          : navigator.share({ title: 'HERO vs VILLAIN', text: text });
      } catch (e) { p = null; }
      if (p && typeof p.then === 'function') {
        p.then(function () {}, function (err) {
          var n = err && err.name ? err.name : '';
          if (n === 'AbortError') return;
          copyPath();
        });
        return;
      }
    }
    copyPath();
  }

  /* ------------------------------------------------------------- listeners */

  function bindEvents() {
    $('langKo').addEventListener('click', function () { setLang('ko'); });
    $('langEn').addEventListener('click', function () { setLang('en'); });

    $('startBtn').addEventListener('click', function () {
      track('start', { meta: { lang: state.lang } });
      startGame();
    });
    $('codexBtn').addEventListener('click', openCodex);
    $('codexBtn2').addEventListener('click', openCodex);
    $('againBtn').addEventListener('click', function () {
      var prev = state.result && state.result.char ? state.result.char : null;
      track('retry', { result_key: prev ? prev.id : null, meta: { lang: state.lang } });
      startGame();
    });
    $('shareBtn').addEventListener('click', handleShare);

    $('quizBack').addEventListener('click', handleBack);
    $('answerList').addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-opt]') : null;
      if (!btn) return;
      handleAnswer(btn.getAttribute('data-opt'), btn);
    });

    $('flipBtn').addEventListener('click', function () { setFlipped(true); });
    $('flipBackBtn').addEventListener('click', function () { setFlipped(false); });
    $('rivalBtn').addEventListener('click', function () {
      if (state.result) openRivalFor(state.result.char);
    });
    $('ledToggle').addEventListener('click', function () {
      state.choicesOpen = !state.choicesOpen;
      applyLedToggle();
    });

    $('codexFilters').addEventListener('click', function (ev) {
      var chip = ev.target.closest ? ev.target.closest('[data-filter]') : null;
      if (!chip) return;
      state.codexFilter = chip.getAttribute('data-filter');
      buildCodex();
    });
    $('codexGrid').addEventListener('click', function (ev) {
      var tile = ev.target.closest ? ev.target.closest('[data-char-id]') : null;
      if (!tile) return;
      openCharModal(tile.getAttribute('data-char-id'));
    });
    $('charSheetBody').addEventListener('click', function (ev) {
      var rbtn = ev.target.closest ? ev.target.closest('[data-rival-id]') : null;
      if (!rbtn) return;
      var c = H.getChar(state.sheetCharId);
      if (c) {
        /* roster view: show the rival's preview with this character's rival line */
        var rival = H.getRival(c);
        if (rival) {
          state.rivalContext = { myCharId: c.id, rivalId: rival.id };
          renderRivalModal();
          openModal('rivalModal');
        }
      }
    });
    $('rivalOpenFull').addEventListener('click', function () {
      if (!state.rivalContext) return;
      var rid = state.rivalContext.rivalId;
      closeModal('rivalModal');
      openCharModal(rid);
    });

    $$('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(btn.getAttribute('data-close'));
      });
    });
    ['codexModal', 'charModal', 'rivalModal', 'shareModal'].forEach(function (id) {
      $(id).addEventListener('click', function (ev) {
        if (ev.target === $(id)) closeModal(id);
      });
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        var top = topOpenModal();
        if (top) closeModal(top);
      }
    });
  }

  function init() {
    try {
      var saved = sessionStorage.getItem('hvv_lang');
      if (saved === 'en' || saved === 'ko') state.lang = saved;
    } catch (e) {}

    var dots = $('progressDots');
    for (var i = 0; i < H.QUIZ_LENGTH; i++) dots.appendChild(document.createElement('i'));

    $('coverGlyphHero').innerHTML = emblemSvg('sun');
    $('coverGlyphVillain').innerHTML = emblemSvg('moon');

    bindEvents();
    setScreen('start');
    applyStaticI18n();
    attachCoverArt();
    preloadOracleCuts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
