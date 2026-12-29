// 익명 방문 기록: 경로·유입처만, 개인정보 없음
(function(){try{
 if(localStorage.getItem('dm_track_off')||location.search.includes('notrack'))return;
 if(/bot|crawl|spider/i.test(navigator.userAgent))return;
 fetch('https://bzguxdlctjrzzsefoxwy.supabase.co/rest/v1/page_views',{method:'POST',keepalive:true,
  headers:{'Content-Type':'application/json','apikey':'sb_publishable_-t_BtF4SyZx1S9UZJ98mZA_7Qn9mx-L','Authorization':'Bearer sb_publishable_-t_BtF4SyZx1S9UZJ98mZA_7Qn9mx-L'},
  body:JSON.stringify({path:(location.hostname+location.pathname).slice(0,300),referrer:(document.referrer||'').slice(0,300)})}).catch(function(){});
}catch(e){}})();
