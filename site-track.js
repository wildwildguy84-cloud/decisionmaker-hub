/*!
 * site-track.js — decisionmaker.kr 익명 트래픽 기록
 * ------------------------------------------------------------------
 * 하는 일
 *   · 페이지 진입(페이지뷰)과 링크·버튼 클릭을 Supabase public.game_events 에 남긴다.
 *   · 남기는 값은 익명 통계뿐이다. 이름·전화번호·IP·쿠키 같은 개인 식별 정보는 쓰지 않는다
 *     (개인정보처리방침 1항 "접속 환경 정보 — 브라우저·기기 종류, 화면 크기, 접속 시각, 유입 경로 등").
 *
 * 실제 테이블 컬럼 (2026-12-11 확인, past-life-game/supabase-setup.sql 과 동일)
 *   id · game_id · session_id · event_type · question_id · question_text
 *   · choice_text · result_key · meta(jsonb) · created_at
 *
 * 기록 형식
 *   페이지뷰  game_id=site_view , event_type=pageview
 *             result_key = 페이지 키(home/apps/saju/dinner/log/log_post/about/faq/privacy/terms/other)
 *             question_id = 작업일지 글 slug(있을 때) , question_text = 문서 제목
 *             meta = { path, page, slug, ref, vw, vh }
 *   클릭      game_id=site_click , event_type=click
 *             result_key = 이동 대상(같은 사이트면 /경로, 바깥이면 호스트/경로, 버튼은 #버튼:라벨)
 *             question_id = 누른 페이지 키 , question_text = 요소 라벨
 *             choice_text = 원래 href , meta = { tag, label, href, path, page, sec }
 *
 * 붙이는 방법
 *   <script defer src="/site-track.js"></script>  (모든 페이지 </body> 앞)
 *
 * 끄는 방법 (사장님 본인 점검용)
 *   주소 끝에 ?notrack 을 붙이거나, 콘솔에서 localStorage.setItem("dm_track_off","1")
 *   다시 켜려면 localStorage.removeItem("dm_track_off")
 *
 * 함께 켜는 외부 도구 (2026-12-11 추가)
 *   · Google Analytics 4 (GA4)  — 측정 ID G-PKJFSR5489, gtag.js
 *       유입 경로·체류시간·페이지 흐름, 애드센스 연결용
 *   · Microsoft Clarity        — 프로젝트 ID zrb990sii6
 *       히트맵·세션 레코딩(기본 마스킹 ON: 입력값·민감 정보는 가려짐)
 *   위 도구도 아래 끄기 스위치(?notrack·dm_track_off)와 봇 예외를 그대로 따른다.
 *   끄면 스크립트 자체를 불러오지 않으므로 쿠키도 생기지 않는다.
 */
(function () {
  "use strict";

  var GA4_ID     = "G-PKJFSR5489";
  var CLARITY_ID = "zrb990sii6";
  var SUPA_URL  = "https://bszikuqbrelwjmwcpkgd.supabase.co";
  var SUPA_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzemlrdXFicmVsd2ptd2Nwa2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTc0MDYsImV4cCI6MjExMTg5MzQwNn0.ng1OTlHEHbM9tDNJp3mkXK6qupdC8J3cjzs4gjrTtuA";
  var ENDPOINT   = SUPA_URL + "/rest/v1/game_events";

  var GAME_VIEW  = "site_view";
  var GAME_CLICK = "site_click";

  var SID_KEY    = "dm_track_sid";
  var OFF_KEY    = "dm_track_off";
  var MIN_CLICK_GAP = 400;   // 같은 요소 연타 중복 방지(ms)

  /* ── 작은 도우미 ───────────────────────────────────── */
  function clip(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n) : s;
  }
  function nowIso() { try { return new Date().toISOString(); } catch (e) { return ""; } }

  /* ── 기록하지 않는 경우 ─────────────────────────────
     · 사장님 점검용 끄기 스위치
     · 크롤러·미리보기 봇·헤드리스 브라우저
     · 오프라인
  */
  function shouldSkip() {
    try {
      if (localStorage.getItem(OFF_KEY) === "1") return true;
    } catch (e) { /* 저장소 차단 → 계속 */ }
    if (location.search.indexOf("notrack") >= 0) return true;
    if (typeof navigator === "undefined") return true;
    if (navigator.onLine === false) return true;
    if (navigator.webdriver) return true;
    var ua = navigator.userAgent || "";
    // 사이트 미리보기(Lighthouse·모니터링)와 검색·SNS 크롤러는 통계에서 뺀다
    if (/bot|crawler|spider|crawling|preview|headless|phantomjs|prerender|lighthouse|pagespeed|monitor/i.test(ua)) return true;
    if (document.visibilityState === "prerender") return true;
    return false;
  }

  /* ── 방문 세션 id (탭을 닫으면 새 세션) ───────────── */
  var memSid = "";
  function sessionId() {
    try {
      var v = sessionStorage.getItem(SID_KEY);
      if (v) return v;
      v = newId();
      sessionStorage.setItem(SID_KEY, v);
      return v;
    } catch (e) {
      if (!memSid) memSid = newId();
      return memSid;
    }
  }
  function newId() {
    try {
      if (window.crypto && crypto.randomUUID) return "s-" + crypto.randomUUID();
    } catch (e) { /* 아래로 */ }
    var r = "";
    for (var i = 0; i < 4; i++) r += Math.random().toString(36).slice(2, 10);
    return "s-" + r.slice(0, 32);
  }

  /* ── 투표방 링크는 분석에 포함하지 않는다. 생성 후 주소도 바뀔 수 있다. ── */
  function dinnerPath(path) {
    return /^\/dinner(?:\/|$)/i.test(String(path || ""));
  }
  function dinnerLink(raw) {
    if (!raw) return null;
    try {
      var u = new URL(raw, location.href);
      return u.origin === location.origin && dinnerPath(u.pathname) ? u : null;
    } catch (e) { return null; }
  }
  function safeRef(raw) {
    var u = dinnerLink(raw);
    return u ? u.origin + u.pathname : raw;
  }

  /* ── 지금 페이지가 어디인지 ───────────────────────── */
  function pageInfo() {
    var path = location.pathname || "/";
    var p = path.toLowerCase();
    var page = "other", slug = "";
    var q = "";
    try { q = new URLSearchParams(location.search || "").get("post") || new URLSearchParams(location.search || "").get("slug") || ""; }
    catch (e) { q = ""; }

    if (p === "/" || p === "/index.html") page = "home";
    else if (p === "/apps.html") page = "apps";
    else if (p === "/log.html" || p === "/log/") page = "log";
    else if (p === "/saju" || p.indexOf("/saju/") === 0) page = "saju";
    else if (p === "/dinner" || p.indexOf("/dinner/") === 0) page = "dinner";
    else if (p === "/about.html") page = "about";
    else if (p === "/faq.html") page = "faq";
    else if (p === "/privacy.html") page = "privacy";
    else if (p === "/terms.html") page = "terms";
    else if (p.indexOf("/log/") === 0) {
      page = "log_post";
      slug = p.slice(5).replace(/index\.html?$/, "").replace(/\.html?$/, "").replace(/\/+$/, "");
    }

    // 작업일지 상세는 목록 위에서 열린다(?post=slug / ?slug=slug)
    if (q && !dinnerPath(path)) { page = "log_post"; slug = q; }

    return {
      path: path + (dinnerPath(path) ? "" : (location.search || "")),
      page: page,
      slug: clip(slug, 120).replace(/^\/+|\/+$/g, "")
    };
  }

  /* ── 전송 (keepalive: 페이지를 떠나도 요청이 살아남는다) ── */
  function send(payload) {
    if (shouldSkip()) return;
    try {
      var body = JSON.stringify(payload);
      var opt = {
        method: "POST",
        headers: {
          "apikey": SUPA_ANON,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: body,
        keepalive: body.length < 60000,
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: dinnerPath(location.pathname) ? "no-referrer" : undefined
      };
      var r = fetch(ENDPOINT, opt);
      if (r && r.catch) r.catch(function () { /* 통계 실패는 화면에 알리지 않는다 */ });
    } catch (e) { /* 조용히 넘어간다 */ }
  }

  function viewport() {
    return {
      vw: window.innerWidth || 0,
      vh: window.innerHeight || 0
    };
  }

  /* ── 페이지뷰 ─────────────────────────────────────── */
  var lastLogged = "", aggregateSeen=false;
  var AGGREGATE_PAGES=new Set(["/","/apps.html","/hero/","/jelly/","/saju/","/oracle/","/dart100/","/k-life/","/playtest/","/log.html","/log/free-business-email-setup-cloudflare-resend.html","/log/indie-game-release-registration-rating-checklist.html","/log/jelly-battle-v130-worldmap-boss-valkyrie.html","/log/jelly-battle-v127-candy-world.html","/log/saju-140-compat-oracle-45.html","/log/whatever-dinner-qa-1737.html","/log/jelly-battle-7-updates.html","/log/whatever-dinner-64-hd-vote.html","/log/jelly-battle-4themes-sandpit-valkyrie.html","/log/jelly-battle-v06-valkyrie-pvp.html","/log/jelly-battle-3d-gummy-cube.html","/log/hero-vs-villain-40-originals.html","/log/jelly-battle-one-day-build.html","/log/ideal-type-vol1-assets-121.html","/log/game-platforms-compare-5.html","/log/monetization-prologue-ai-cost.html","/about.html","/faq.html","/log/past-life-vol1-birth.html","/log/fortune-2560-paths-v11.html","/log/past-life-v21-user-feedback.html","/log/k-life-minhwa-reddit.html","/log/career-compass-vol2-domain-dns-search.html","/log/ecommerce-return-cs-claim-defense.html","/log/past-life-vol2-tarot-49.html","/log/jjanwang-2nd-first-income.html","/log/ai-team-settok-division-of-labor.html","/log/ecommerce-detail-page-5-steps.html","/log/ecommerce-settlement-and-fees.html","/log/career-compass-vol1-netlify.html","/log/ecommerce-order-to-settlement-terms.html","/log/why-i-became-indie-dev.html","/terms.html","/contact.html","/apps/pastlife.html","/apps/career.html","/apps/idealtype.html","/apps/fortune.html","/apps/k-life.html","/apps/hero-vs-villain.html","/log/career-32-types-4096-combinations.html","/log/ideal-type-schedule-to-conversation.html","/log/jelly-battle-toss-miniapp-preparation.html","/log/layout-framework-five-templates.html","/log/jelly-battle-v132-terrain-all-skins.html"]);
  // Only the last eligible public page and local time are kept in this tab, not an ID.
  function flowPayload(path,allowed){
   var body={path:path},key='dm_tik_flow_v1',now=Date.now(),today=new Date(now+9*3600000).toISOString().slice(0,10);
   try{
    var previous=JSON.parse(sessionStorage.getItem(key)||'null');
    if(previous&&typeof previous.at==='number'&&now>=previous.at&&now-previous.at<1800000&&allowed.has(previous.path)&&[today,new Date(now+9*3600000-86400000).toISOString().slice(0,10)].includes(previous.day)){
     body.prev=previous.path;body.prevDay=previous.day;
    }
    sessionStorage.setItem(key,JSON.stringify({path:path,day:today,at:now}));body.flow=1;
   }catch(_){body={path:path};}
   return body;
  }
  function trackDailyAggregate(){
    if(shouldSkip()){try{sessionStorage.removeItem('dm_tik_flow_v1')}catch(_){}return;}
    if(aggregateSeen||!["decisionmaker.kr","www.decisionmaker.kr"].includes(location.hostname))return;
    var p=(location.pathname||"/").replace(/\/index\.html$/,"/");
    if(!AGGREGATE_PAGES.has(p)&&AGGREGATE_PAGES.has(p+"/"))p+="/";
    if(!AGGREGATE_PAGES.has(p))return;
    aggregateSeen=true;
    fetch("https://troubleinkorea.com/api/tik-stats/record-dm",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(flowPayload(p,AGGREGATE_PAGES)),keepalive:true,mode:"cors",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer"}).catch(function(){});
  }
  function trackPageview(force) {
    if (shouldSkip()) return;
    var info = pageInfo();
    var key = info.page + "|" + info.path;
    if (!force && key === lastLogged) return;   // 같은 화면에서 두 번 세지 않는다
    lastLogged = key;
    try { trackDailyAggregate(); } catch(e) {}

    var vp = viewport();
    send({
      game_id: GAME_VIEW,
      session_id: sessionId(),
      event_type: "pageview",
      question_id: info.slug || null,
      question_text: clip(document.title, 200) || null,
      choice_text: null,
      result_key: info.page,
      meta: {
        path: info.path,
        page: info.page,
        slug: info.slug || "",
        ref: clip(safeRef(document.referrer || ""), 300),
        vw: vp.vw,
        vh: vp.vh,
        ts: nowIso()
      }
    });

    gaPageview(info);
  }

  /* ── 클릭 ─────────────────────────────────────────── */
  function closestEl(node, sel) {
    while (node && node.nodeType === 1) {
      if (node.matches ? node.matches(sel) : false) return node;
      node = node.parentElement;
    }
    return null;
  }
  function labelOf(el) {
    var t = el.getAttribute("data-track") || el.getAttribute("aria-label") || "";
    if (!t) {
      // 글 카드처럼 큰 덩어리를 누르면 안쪽 제목을 라벨로 쓴다(카드 전문이 라벨이 되지 않게)
      var h = el.querySelector ? el.querySelector("h1,h2,h3,h4,.app-title,.p-title") : null;
      if (h) t = (h.innerText || h.textContent || "").replace(/\s+/g, " ").trim();
    }
    if (!t) t = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    if (!t) t = el.getAttribute("title") || "";
    if (!t) {
      var img = el.querySelector ? el.querySelector("img[alt]") : null;
      if (img) t = img.getAttribute("alt") || "";
    }
    return clip(t, 90);
  }
  function sectionOf(el) {
    var n = el, hops = 0;
    while (n && n.nodeType === 1 && hops < 8) {
      var tag = (n.tagName || "").toLowerCase();
      if (tag === "nav" || tag === "footer" || tag === "header") {
        return clip(n.getAttribute("aria-label") || tag, 40);
      }
      if (n.id) return "#" + clip(n.id, 40);
      n = n.parentElement; hops++;
    }
    return "";
  }
  function destOf(href) {
    if (!href) return "";
    var raw = String(href).trim();
    if (!raw || raw.charAt(0) === "#") return "#" + raw.replace(/^#/, "");
    if (/^(javascript|data):/i.test(raw)) return "";
    try {
      var u = new URL(raw, location.href);
      if (u.origin === location.origin) {
        var h = u.pathname.replace(/\/index\.html$/, "/");
        return clip(h + (u.search || ""), 200);
      }
      if (u.protocol === "mailto:") return "mailto";
      if (u.protocol === "tel:") return "tel";
      return clip(u.host + u.pathname + (u.search || ""), 200);
    } catch (e) {
      return clip(raw, 200);
    }
  }

  var lastClickKey = "", lastClickAt = 0;
  function onClick(ev) {
    try {
      // 투표방 화면의 버튼 라벨·링크·입력값은 일반 클릭 분석에서 제외한다.
      // dinner 앱 자체의 제한된 start/result/share 통계는 그대로 유지된다.
      if (dinnerPath(location.pathname) || !ev.target) return;
      var el = closestEl(ev.target, "a,button,[role='button'],summary");
      if (!el) return;
      // 직접 입력한 글(예: 사용자가 추가한 메뉴 이름)을 품은 요소는 기록하지 않는다
      if (el.hasAttribute("data-track-skip") || closestEl(ev.target, "[data-track-skip]")) return;

      // 화면에 보이는 '누를 수 있는 것'이 맞는지: 링크는 href, 버튼은 언제나
      var tag = (el.tagName || "").toLowerCase();
      var rawHref = el.getAttribute ? (el.getAttribute("href") || "") : "";
      if (tag === "a" && !rawHref) return;
      var roomLink = dinnerLink(rawHref);
      if (roomLink && (roomLink.search || roomLink.hash)) return;
      if (el.disabled) return;

      var label = labelOf(el);
      var dest = tag === "a" ? destOf(rawHref) : ("#버튼:" + (label || tag));
      if (!label && !dest) return;

      var info = pageInfo();
      var key = info.path + "|" + dest + "|" + label;
      var t = Date.now();
      if (key === lastClickKey && (t - lastClickAt) < MIN_CLICK_GAP) return;
      lastClickKey = key; lastClickAt = t;

      send({
        game_id: GAME_CLICK,
        session_id: sessionId(),
        event_type: "click",
        question_id: info.page,
        question_text: label || null,
        choice_text: clip(rawHref, 300) || null,
        result_key: dest || null,
        meta: {
          tag: tag,
          label: label,
          href: clip(rawHref, 300),
          path: info.path,
          page: info.page,
          slug: info.slug || "",
          sec: sectionOf(el),
          ts: nowIso()
        }
      });
    } catch (e) { /* 클릭 기록 실패는 무시 */ }
  }

  /* ── 외부 분석 도구 (GA4 · Clarity) ──────────────────
     사이트 자체 통계와 같은 판단(shouldSkip)을 쓴다.
     봇·미리보기·?notrack·dm_track_off 이면 아예 로드하지 않는다.
  */
  var vendorsOn = false;

  function loadVendors() {
    // GA4 자동 페이지뷰·SPA 이동 및 Clarity 화면 기록이 방 정보에 접근하지 않도록
    // dinner 진입 전체에서 제외한다(방이 나중에 만들어지는 경우 포함).
    var fromDinner = dinnerLink(document.referrer || "");
    if (vendorsOn || shouldSkip() || dinnerPath(location.pathname) || (fromDinner && (fromDinner.search || fromDinner.hash))) return;
    vendorsOn = true;
    try { loadGA4(); } catch (e) { /* 광고 차단기 등으로 실패해도 화면은 그대로 */ }
    try { loadClarity(); } catch (e) { /* 위와 같음 */ }
  }

  function loadGA4() {
    if (!GA4_ID) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    gtag("js", new Date());
    // 익명 통계 목적: 구글 신호·광고 개인화 신호는 끈다(리마케팅 쿠키 최소화)
    gtag("config", GA4_ID, {
      send_page_view: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    (document.head || document.documentElement).appendChild(s);
  }

  function loadClarity() {
    if (!CLARITY_ID) return;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", CLARITY_ID);
  }

  // 주소만 바뀌는 이동(작업일지 상세 등)을 GA4에도 페이지뷰로 남긴다
  var gaSeen = "";
  function gaPageview(info) {
    if (!vendorsOn) return;
    var key = info.page + "|" + info.path;
    if (key === gaSeen) return;
    gaSeen = key;
    try {
      gtag("event", "page_view", {
        page_path: info.path,
        page_title: document.title,
        page_location: location.href
      });
    } catch (e) { /* 통계 실패는 무시 */ }
  }

  /* ── 시작 ─────────────────────────────────────────── */
  function boot() {
    loadVendors();
    // 첫 화면은 GA4 config의 send_page_view가 이미 세므로 중복으로 보내지 않는다
    try { var first = pageInfo(); gaSeen = first.page + "|" + first.path; } catch (e) { gaSeen = ""; }
    trackPageview();
    // SPA처럼 주소만 바뀌는 경우(작업일지 상세 등)도 자동으로 다시 센다
    window.addEventListener("popstate", function () { trackPageview(); });
    window.addEventListener("hashchange", function () { trackPageview(); });
    // click 한 번으로 마우스·터치·키보드(Enter)가 모두 잡힌다
    document.addEventListener("click", onClick, true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  // 필요하면 다른 스크립트에서 직접 호출할 수 있게 열어 둔다
  window.dmTrack = {
    pageview: function () { trackPageview(true); },
    page: pageInfo,
    vendors: function () { return vendorsOn; }
  };
})();
