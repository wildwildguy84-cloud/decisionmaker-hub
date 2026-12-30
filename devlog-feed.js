/* Public devlog list shared by the home and log pages.
 * New static articles: maintain STATIC_SLUGS / STATIC_POSTS here (not in index.html).
 * Existing Supabase published-post read only; never send visitor form inputs. */
(function(root){
"use strict";
var SUPA_URL = "https://bszikuqbrelwjmwcpkgd.supabase.co";
var SUPA_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzemlrdXFicmVsd2ptd2Nwa2dkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTc0MDYsImV4cCI6MjExMTg5MzQwNn0.ng1OTlHEHbM9tDNJp3mkXK6qupdC8J3cjzs4gjrTtuA";
var LIST_FIELDS = "id,slug,title,summary,category,cover_url,created_at,updated_at";
var STATIC_SLUGS = [
  "why-i-became-indie-dev",
  "ecommerce-order-to-settlement-terms",
  "career-compass-vol1-netlify",
  "ecommerce-settlement-and-fees",
  "ecommerce-detail-page-5-steps",
  "ai-team-settok-division-of-labor",
  "jjanwang-2nd-first-income",
  "past-life-vol2-tarot-49",
  "ecommerce-return-cs-claim-defense",
  "career-compass-vol2-domain-dns-search",
  "k-life-minhwa-reddit",
  "past-life-v21-user-feedback",
  "fortune-2560-paths-v11",
  "past-life-vol1-birth",
  "monetization-prologue-ai-cost",
  "game-platforms-compare-5",
  "ideal-type-vol1-assets-121",
  "jelly-battle-one-day-build",
  "hero-vs-villain-40-originals",
  "jelly-battle-3d-gummy-cube",
  "jelly-battle-v06-valkyrie-pvp",
  "jelly-battle-4themes-sandpit-valkyrie",
  "career-32-types-4096-combinations",
  "ideal-type-schedule-to-conversation",
  "jelly-battle-toss-miniapp-preparation",
  "layout-framework-five-templates",
  "whatever-dinner-64-hd-vote",
  "jelly-battle-7-updates",
  "whatever-dinner-qa-1737",
  "saju-140-compat-oracle-45",
  "jelly-battle-v127-candy-world",
  "jelly-battle-v130-worldmap-boss-valkyrie",
  "indie-game-release-registration-rating-checklist",
  "free-business-email-setup-cloudflare-resend",
  "jelly-battle-v132-terrain-all-skins"
];
/* DB(posts)에 아직 없는 정적 글 — 목록에 함께 노출한다. DB에 같은 slug가 생기면 DB 쪽을 쓴다. */
var STATIC_POSTS = [
  { slug: "career-32-types-4096-combinations", title: "직업 테스트를 32종으로 늘린 날 — 4,096가지 답변을 전부 계산해 보기", summary: "결과가 겹치면 공유할 이유가 사라진다. 직업을 32종으로 늘리고 문항은 12개로 줄인 뒤, 모든 답변 조합 4,096가지를 계산해 32종 전부에 실제로 닿는지 검증한 기록.", category: "개발일지", cover_url: "/career-cover-v2.webp", created_at: "2026-12-24T10:43:00+09:00" },
  { slug: "ideal-type-schedule-to-conversation", title: "이상형 게임, 스케줄을 버리고 대화를 택한 이유", summary: "선택해도 숫자만 오르는 스케줄 방식을 버리고, 대화하다 사건이 일어나는 구조로 갈아엎은 이유. 돈과 라이벌까지 현실 썸처럼 만든 기록.", category: "개발일지", cover_url: "/idealtype-cover-v3.webp", created_at: "2026-12-24T10:42:00+09:00" },
  { slug: "jelly-battle-toss-miniapp-preparation", title: "젤리대전, 토스 미니앱 출시를 준비하며 배운 것들", summary: "게임을 만드는 것과 플랫폼에 출시하는 것은 다른 일이었다. 등급분류부터 광고 조건, 번들 업로드까지 토스 미니앱 출시를 준비하며 배운 것들.", category: "개발일지", cover_url: "/jelly-cover-v3.webp", created_at: "2026-12-24T10:41:00+09:00" },
  { slug: "layout-framework-five-templates", title: "화면이 계속 깨져서 레이아웃 프레임워크를 만든 날", summary: "이미지를 키우면 대사가 잘리고 버튼 아래 빈 공간이 남았다. 장면마다 고치는 대신 레이아웃 다섯 가지 템플릿으로 고정하고, 숫자로 검증하게 된 기록.", category: "개발일지", cover_url: "/idealtype-cover-v3.webp", created_at: "2026-12-24T10:40:00+09:00" }
];
function merge(rows){
  if(!Array.isArray(rows)) throw new Error("작업일지 목록 형식 오류");
  var bySlug=new Map();
  rows.forEach(function(p){if(p&&typeof p.slug==="string"&&p.slug)bySlug.set(p.slug,p);});
  STATIC_POSTS.forEach(function(p){if(!bySlug.has(p.slug))bySlug.set(p.slug,p);});
  return Array.from(bySlug.values()).sort(function(a,b){return (Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0);});
}
function postHref(slug){
  var s=String(slug||"");
  return STATIC_SLUGS.indexOf(s)>=0 ? "/log/"+encodeURIComponent(s)+".html" : "/log.html?post="+encodeURIComponent(s);
}
function load(){
  return fetch(SUPA_URL+"/rest/v1/posts?select="+encodeURIComponent(LIST_FIELDS)+"&published=eq.true&order=created_at.desc&limit=100",{headers:{apikey:SUPA_ANON,Accept:"application/json"},cache:"no-store",credentials:"omit"})
    .then(function(r){if(!r.ok)throw new Error("불러오기 실패 ("+r.status+")");return r.json();}).then(merge);
}
root.DMDevlog={load:load,merge:merge,postHref:postHref};
})(window);
