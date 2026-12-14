/* KamuHavuzu - kişisel ilan durum takibi */
(function(){
"use strict";
var STATES=[
 {id:"applied",label:"Başvuru yaptım",short:"Başvurdum",cls:"applied"},
 {id:"unsuitable",label:"Bana uygun değil",short:"Uygun değil",cls:"unsuitable"},
 {id:"waiting",label:"Başvurunun açılmasını bekliyorum",short:"Açılmasını bekliyorum",cls:"waiting"}
];
var KEY="k_basvuru";
function read(){try{var v=JSON.parse(localStorage.getItem(KEY)||"{}");if(!v||typeof v!=="object"||Array.isArray(v))return{};var changed=false;Object.keys(v).forEach(function(k){if(!v[k]||typeof v[k]!=="object")return;if(v[k].status==="plan"){v[k].status="waiting";changed=true}else if(v[k].status==="exam"||v[k].status==="result"){v[k].status="applied";changed=true}});if(changed)try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}return v}catch(e){return{}}}
function write(v){try{localStorage.setItem(KEY,JSON.stringify(v));return true}catch(e){return false}}
function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function state(id){return STATES.find(function(x){return x.id===id})}
function style(){
 if(document.getElementById("kh-track-v2-style"))return;
 var s=document.createElement("style");s.id="kh-track-v2-style";
 s.textContent=`
 .ilan{position:relative}
 .kh-card-track{position:relative;margin-left:4px;flex:none}
 .kh-card-track summary{list-style:none;cursor:pointer;width:32px;height:32px;display:grid;place-items:center;border:1px solid var(--cizgi);border-radius:9px;background:var(--bg);color:var(--yazi);font-size:20px;line-height:1}
 .kh-card-track summary::-webkit-details-marker{display:none}
 .kh-card-track[open] summary{background:var(--lacivert);color:#fff}
 .kh-card-track-menu{position:absolute;right:0;top:38px;z-index:25;width:min(265px,78vw);padding:6px;background:var(--kart);border:1px solid var(--cizgi);border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.2)}
 .kh-card-track-menu button{display:block;width:100%;text-align:left;border:0;background:transparent;color:var(--yazi);padding:10px;border-radius:8px;font-size:13px;font-weight:650;cursor:pointer}
 .kh-card-track-menu button:hover{background:var(--bg)}
 .kh-card-track-menu button[aria-pressed="true"]{background:rgba(37,99,235,.12);color:var(--mavi)}
 .kh-card-status{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:750;padding:3px 8px;border-radius:999px;margin:0 0 2px}
 .kh-card-status.applied{background:rgba(22,163,74,.12);color:#16a34a}
 .kh-card-status.waiting{background:rgba(217,119,6,.14);color:#d97706}
 .kh-card-status.unsuitable{background:rgba(220,38,38,.12);color:#dc2626}
 .ilan.kh-unsuitable{display:none!important}
 .kh-track-counts{gap:7px}
 .kh-track-counts span{cursor:pointer}
 .kh-track-counts span.kh-active{outline:2px solid var(--mavi);outline-offset:1px}
 .kh-track-filter{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 12px}
 .kh-track-filter button{border:1px solid var(--cizgi);background:var(--bg);color:var(--yazi);border-radius:999px;padding:7px 11px;font-size:12px;font-weight:700;cursor:pointer}
 .kh-track-filter button.active{background:var(--lacivert);border-color:var(--lacivert);color:#fff}
 .kh-track-item small{display:block}
 .kh-track-item select{min-width:155px}
 .kh-track-modal{margin:8px 0}
 @media(max-width:520px){.kh-track-item{grid-template-columns:1fr}.kh-track-controls{width:100%}.kh-track-controls select{flex:1;width:100%;max-width:none}}
 `;
 document.head.appendChild(s);
}
var activeFilter="all";
function render(){
 var root=document.getElementById("khTrackList"),counts=document.getElementById("khTrackCounts");if(!root||!counts)return;
 var d=read(),items=Object.keys(d).map(function(k){return [k,d[k]]}).filter(function(x){return x[1]&&typeof x[1]==="object"&&state(x[1].status)}),c={applied:0,unsuitable:0,waiting:0};
 items.forEach(function(x){c[x[1].status]++});
 counts.innerHTML='<span><b>'+items.length+'</b> Takip edilen</span>'+STATES.map(function(x){return '<span><b>'+c[x.id]+'</b> '+esc(x.short)+'</span>'}).join("");
 var filters='<div class="kh-track-filter"><button type="button" data-kh-filter="all" class="'+(activeFilter==="all"?"active":"")+'">Tümü ('+items.length+')</button>'+STATES.map(function(x){return '<button type="button" data-kh-filter="'+x.id+'" class="'+(activeFilter===x.id?"active":"")+'">'+esc(x.short)+' ('+c[x.id]+')</button>'}).join("")+'</div>';
 if(activeFilter!=="all")items=items.filter(function(x){return x[1].status===activeFilter});
 items.sort(function(a,b){return (b[1].updated||0)-(a[1].updated||0)});
 var body=items.length?items.map(function(x){
  var st=state(x[1].status);
  return '<div class="kh-track-item"><div><b>'+esc(x[1].title||"Kamu ilanı")+'</b><small>'+esc(x[1].institution||"")+(x[1].deadline?' · Son başvuru: '+esc(x[1].deadline):"")+'</small><small class="kh-card-status '+st.cls+'">'+esc(st.label)+'</small>'+(x[1].link?'<small><a href="'+esc(x[1].link)+'" target="_blank" rel="noopener">İlan bağlantısı ↗</a></small>':"")+'</div><div class="kh-track-controls"><select aria-label="İlan durumunu değiştir" data-kh-status="'+esc(x[0])+'">'+STATES.map(function(y){return '<option value="'+y.id+'" '+(x[1].status===y.id?"selected":"")+'>'+esc(y.label)+'</option>'}).join("")+'</select><button type="button" class="kh-track-remove" data-kh-remove="'+esc(x[0])+'">Takipten çıkar</button></div></div>';
 }).join(""):'<p class="kh-track-empty">'+(activeFilter==="all"?"Henüz takip edilen ilan yok. İlan kartındaki ⋮ menüsünden durum seçebilirsin.":"Bu kategoride ilan bulunmuyor.")+'</p>';
 root.innerHTML=filters+body;
}
function detailsForCard(card,id){
 var title=card.querySelector(".baslik"),institution=card.querySelector(".kurum-ad"),old=read()[id]||{};
 var deadline="";
 var text=card.querySelector(".alt"); if(text)deadline=(text.innerText||"").match(/\d{2}\.\d{2}\.\d{4}/)?.[0]||"";
 return {status:"",title:title?title.textContent.trim():"Kamu ilanı",institution:institution?institution.textContent.trim():"",deadline:old.deadline||deadline,link:old.link||location.origin+location.pathname+"?ilan="+encodeURIComponent(id),updated:Date.now()};
}
function applyCards(){
 var cards=document.querySelectorAll("article.ilan[data-id]"),d=read();
 cards.forEach(function(card){
  var id=String(card.getAttribute("data-id")||"");if(!id)return;
  var item=d[id],st=item&&state(item.status);
  card.classList.toggle("kh-unsuitable",!!st&&st.id==="unsuitable");
  var row=card.querySelector(".kurum-satir");
  if(row&&!row.querySelector(".kh-card-track")){
   var details=document.createElement("details");details.className="kh-card-track";
   details.innerHTML='<summary aria-label="İlan durumunu seç" title="İlan durumunu seç">⋮</summary><div class="kh-card-track-menu">'+STATES.map(function(x){return '<button type="button" data-kh-card-set="'+x.id+'" aria-pressed="false">'+esc(x.label)+'</button>'}).join("")+'<button type="button" data-kh-card-clear="1">Takibi kaldır</button></div>';
   var fav=row.querySelector("[data-fav]");if(fav&&fav.parentNode===row)fav.insertAdjacentElement("afterend",details);else row.appendChild(details);
  }
  var menu=card.querySelector(".kh-card-track-menu");
  if(menu)menu.querySelectorAll("[data-kh-card-set]").forEach(function(b){b.setAttribute("aria-pressed",String(!!st&&st.id===b.dataset.khCardSet))});
  var badge=card.querySelector(".kh-card-status");
  if(st){
   if(!badge){badge=document.createElement("span");badge.className="kh-card-status";var title=card.querySelector(".baslik");if(title)title.insertAdjacentElement("beforebegin",badge)}
   badge.className="kh-card-status "+st.cls;badge.textContent=st.label;
  }else if(badge)badge.remove();
 });
}
function setStatus(id,status,card){
 var d=read();
 if(!status){delete d[id]}else{
  var existing=d[id]||{},data=card?detailsForCard(card,id):existing;
  d[id]=Object.assign({},data,existing,{status:status,updated:Date.now()});
  if(card){var latest=detailsForCard(card,id);d[id].title=latest.title;d[id].institution=latest.institution;d[id].deadline=d[id].deadline||latest.deadline;d[id].link=d[id].link||latest.link}
 }
 if(!write(d)){alert("Tarayıcı depolaması dolu veya kapalı. İlan durumu kaydedilemedi.");return}
 render();applyCards();
}
function attachModal(){
 var modal=document.getElementById("modal"),ic=document.getElementById("modalIc");if(!modal||!ic||modal.hidden)return;
 var fav=ic.querySelector("button[data-fav]"),side=ic.querySelector(".m-yan");if(!fav||!side)return;
 var id=String(fav.getAttribute("data-fav")||"");if(!id||ic.querySelector("[data-kh-current]"))return;
 var title=ic.querySelector("h2"),institution=ic.querySelector(".m-kurum"),deadline="",startDate="";
 Array.prototype.forEach.call(ic.querySelectorAll(".m-satir"),function(row){var l=row.querySelector("span"),b=row.querySelector("b");if(!l||!b)return;var v=b.textContent.trim().split(" (")[0];if(l.textContent.trim()==="Son başvuru")deadline=v;if(l.textContent.trim()==="Başvuru başlangıcı")startDate=v});
 var link=ic.querySelector("a.btn-ana"),wrap=document.createElement("div");wrap.className="kh-track-modal";
 var label=document.createElement("label");label.textContent="Kişisel ilan durumum";label.htmlFor="khTrackStatus";
 var select=document.createElement("select");select.id="khTrackStatus";select.setAttribute("data-kh-current",id);
 var first=document.createElement("option");first.value="";first.textContent="Durum seçilmedi";select.appendChild(first);
 STATES.forEach(function(x){var o=document.createElement("option");o.value=x.id;o.textContent=x.label;select.appendChild(o)});
 var current=read()[id];if(current&&state(current.status))select.value=current.status;
 wrap.appendChild(label);wrap.appendChild(select);side.insertBefore(wrap,side.firstChild);
 select.addEventListener("change",function(){
  var d=read();
  if(!select.value)delete d[id];
  else d[id]={status:select.value,title:title?title.textContent.trim():"Kamu ilanı",institution:institution?institution.textContent.trim():"",deadline:deadline,startDate:startDate,link:link?link.href:"",updated:Date.now()};
  write(d);render();applyCards();
 });
}
function exportCalendar(){
 var d=read(),items=Object.keys(d).map(function(k){return d[k]}).filter(function(x){return x&&(x.deadline||x.startDate)});
 if(!items.length){alert("Takvime aktarılabilecek tarihli takip ilanı yok.");return}
 function clean(s){return String(s||"").replace(/\\/g,"\\\\").replace(/,/g,"\\,").replace(/;/g,"\\;").replace(/\r?\n/g,"\\n")}
 var stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),events=[];
 items.forEach(function(x){[[x.startDate,"Başvuru açılıyor: "],[x.deadline,"Son başvuru: "]].forEach(function(pair,n){var m=String(pair[0]||"").match(/(\d{2})\.(\d{2})\.(\d{4})/);if(!m)return;var date=m[3]+m[2]+m[1];events.push("BEGIN:VEVENT\r\nUID:"+encodeURIComponent((x.link||x.title)+"-"+n)+"@kamuhavuzu\r\nDTSTAMP:"+stamp+"\r\nDTSTART;VALUE=DATE:"+date+"\r\nSUMMARY:"+clean(pair[1]+x.title)+"\r\nDESCRIPTION:"+clean(x.institution+" · KamuHavuzu ilan takibi")+"\r\nBEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:"+clean(pair[1]+x.title)+"\r\nEND:VALARM\r\nEND:VEVENT")})});
 if(!events.length){alert("Tarihler takvim biçimine dönüştürülemedi.");return}
 var blob=new Blob(["BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//KamuHavuzu//TR\r\n"+events.join("\r\n")+"\r\nEND:VCALENDAR"],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="kamuhavuzu-ilan-takibi.ics";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000);
}
document.addEventListener("click",function(e){
 var filter=e.target.closest("[data-kh-filter]");if(filter){e.preventDefault();e.stopPropagation();activeFilter=filter.dataset.khFilter;render();return}
 var set=e.target.closest("[data-kh-card-set]");if(set){
  e.preventDefault();e.stopPropagation();var card=set.closest("article.ilan"),id=card&&card.dataset.id;if(id){setStatus(id,set.dataset.khCardSet,card);var details=set.closest("details");if(details)details.open=false}return;
 }
 var clear=e.target.closest("[data-kh-card-clear]");if(clear){e.preventDefault();e.stopPropagation();var c=clear.closest("article.ilan"),cid=c&&c.dataset.id;if(cid)setStatus(cid,"",c);var dd=clear.closest("details");if(dd)dd.open=false;return}
 var remove=e.target.closest("[data-kh-remove]");if(remove){e.preventDefault();e.stopPropagation();var d=read();delete d[remove.dataset.khRemove];write(d);render();applyCards();return}
 if(e.target.closest(".kh-card-track"))e.stopPropagation();
},true);
document.addEventListener("change",function(e){
 var sel=e.target.closest("[data-kh-status]");if(sel){var d=read(),id=sel.dataset.khStatus;if(d[id]){d[id].status=sel.value;d[id].updated=Date.now();write(d);render();applyCards()}}
});
document.addEventListener("DOMContentLoaded",function(){
 style();render();applyCards();
 var list=document.getElementById("liste")||document.body;
 new MutationObserver(function(){applyCards()}).observe(list,{childList:true,subtree:true});
 var ic=document.getElementById("modalIc");if(ic)new MutationObserver(function(){attachModal()}).observe(ic,{childList:true,subtree:true});
 var cal=document.getElementById("khTrackCalendar");if(cal)cal.addEventListener("click",exportCalendar);
});
})();
