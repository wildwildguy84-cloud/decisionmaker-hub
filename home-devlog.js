(function(){
"use strict";
var container=document.getElementById("home-devlog-posts"), count=document.getElementById("home-devlog-count"), heading=document.getElementById("devlog-title");
if(!container||!count||!heading||!window.DMDevlog)return;
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function safeImage(raw){
  if(!raw)return "";
  try{var u=new URL(raw,location.origin);if(u.protocol==="https:"&&u.hostname===location.hostname)return u.href;
      if(u.protocol==="https:"&&u.hostname==="bszikuqbrelwjmwcpkgd.supabase.co")return u.href;}catch(e){}
  return "";
}
function date(v){
  var d=new Date(v);if(isNaN(d.getTime()))return "";
  var parts=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);
  var a={};parts.forEach(function(p){a[p.type]=p.value;});return a.year+"."+a.month+"."+a.day;
}
function render(p,i){
  var a=el("article","post"+(i===0?" lead":"")), art=el("div","p-art"), body=el("div","p-body"), meta=el("p","p-meta");
  var src=safeImage(p.cover_url);
  if(src){var im=el("img");im.src=src;im.alt=p.title+" 대표 이미지";im.loading="lazy";im.decoding="async";im.width=1200;im.height=630;art.appendChild(im);}
  else{art.appendChild(el("span","p-placeholder","DecisionMaker · Devlog"));}
  if(p.category)meta.appendChild(el("span","cat",p.category));
  meta.appendChild(el("span","",date(p.created_at)));
  var l=el("a","p-link","글 읽기 ");l.href=DMDevlog.postHref(p.slug);var arrow=el("span","","→");arrow.setAttribute("aria-hidden","true");l.appendChild(arrow);
  body.append(meta,el("h3","p-title",p.title),el("p","p-ex",p.summary||""),l);a.append(art,body);return a;
}
DMDevlog.load().then(function(rows){
  var posts=rows.filter(function(p){return p&&p.title&&p.slug;});
  if(!posts.length)return;
  var fragment=document.createDocumentFragment();posts.slice(0,3).forEach(function(p,i){fragment.appendChild(render(p,i));});
  container.replaceChildren(fragment);count.textContent=String(rows.length)+"편";heading.textContent="작업일지 최신 "+Math.min(posts.length,3)+"편";
}).catch(function(){/* Keep the real editorial links, and avoid displaying a stale count. */});
})();
