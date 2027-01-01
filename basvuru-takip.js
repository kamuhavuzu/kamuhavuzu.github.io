/* KamuHavuzu - kişisel başvuru takibi. Giriş yapan hesaplarda k_basvuru hesap.js tarafından sunucuya eşitlenir. */
(function(){
"use strict";
var STATES=[["notInterested","Bana uygun değil"],["plan","Başvuracağım"],["applied","Başvurdum · Sonuç bekleniyor"],["exam","Sınav / değerlendirme bekliyorum"],["placed","Asil yerleşti"],["reserve","Yedek aday"],["notPlaced","Yerleşemedi"],["cancelled","Alım iptal edildi"],["result","Sonuçlandı"]];
var activeView="tracked";
function read(){try{var v=JSON.parse(localStorage.getItem("k_basvuru")||"{}");return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}catch(e){return{}}}
function write(v){try{localStorage.setItem("k_basvuru",JSON.stringify(v))}catch(e){}}
function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function kalanYazi(t){
 var m=String(t||"").match(/(\d{2})\.(\d{2})\.(\d{4})/);if(!m)return"";
 var b=new Date();b.setHours(0,0,0,0);var n=Math.round((new Date(+m[3],m[2]-1,+m[1])-b)/864e5);
 return n<0?" (süresi doldu)":n===0?" (bugün son gün)":" ("+n+" gün kaldı)";
}
function render(){
 var root=document.getElementById("khTrackList"),counts=document.getElementById("khTrackCounts");if(!root||!counts)return;
 var d=read(),items=Object.keys(d).map(function(k){return [k,d[k]]}).filter(function(x){return x[1]&&typeof x[1]==="object"}),c={notInterested:0,plan:0,applied:0,exam:0,result:0};
 items.forEach(function(x){if(c[x[1].status]!==undefined)c[x[1].status]++});
 counts.innerHTML='<span>Takip edilen: '+(items.length-c.notInterested)+'</span><span>Bana uygun değil: '+c.notInterested+'</span>';
 items=items.filter(function(x){return activeView==="unsuitable" ? x[1].status==="notInterested" : x[1].status!=="notInterested"});
 if(!items.length){root.innerHTML='<p class="kh-track-empty">Bir ilanın detayını açıp “Başvurularımda takip et” alanından takip etmeye başlayabilirsin.</p>';return}
 items.sort(function(a,b){return (b[1].updated||0)-(a[1].updated||0)});
 root.innerHTML=items.map(function(x){return '<div class="kh-track-item"><div><b>'+esc(x[1].title||"Kamu ilanı")+'</b><small>'+esc(x[1].institution||"")+(x[1].deadline?' · Son başvuru: '+esc(x[1].deadline)+kalanYazi(x[1].deadline):"")+'</small></div><div class="kh-track-controls"><select aria-label="Başvuru durumu" data-kh-status="'+esc(x[0])+'">'+STATES.map(function(y){return '<option value="'+y[0]+'" '+(x[1].status===y[0]?"selected":"")+'>'+esc(y[1])+'</option>'}).join("")+'</select><button type="button" class="kh-track-open" data-kh-open="'+esc(x[0])+'">İlanı aç</button><button type="button" class="kh-track-remove" data-kh-remove="'+esc(x[0])+'">Kaldır</button></div></div>'}).join("");
}
function attachModal(){
 var modal=document.getElementById("modal"),ic=document.getElementById("modalIc");if(!modal||!ic||modal.hidden)return;
 var fav=ic.querySelector("button[data-fav]"),side=ic.querySelector(".m-yan");if(!fav||!side)return;
 var id=fav.getAttribute("data-fav");if(!id||ic.querySelector("[data-kh-current]"))return;
 var title=ic.querySelector("h2"),institution=ic.querySelector(".m-kurum"),deadline="",startDate="";
 Array.prototype.forEach.call(ic.querySelectorAll(".m-satir"),function(row){var label=row.querySelector("span"),b=row.querySelector("b");if(!label||!b)return;var v=b.textContent.trim().split(" (")[0];if(label.textContent.trim()==="Son başvuru")deadline=v;if(label.textContent.trim()==="Başvuru başlangıcı")startDate=v;});
 var link=ic.querySelector("a.btn-ana");
 var wrap=document.createElement("div");wrap.className="kh-track-modal";
 var label=document.createElement("label");label.textContent="Başvurularımda takip et";label.htmlFor="khTrackStatus";
 var select=document.createElement("select");select.id="khTrackStatus";select.setAttribute("data-kh-current",id);
 var current=read()[id];var first=document.createElement("option");first.value="";first.textContent="Takip etmiyorum";select.appendChild(first);
 STATES.forEach(function(x){var o=document.createElement("option");o.value=x[0];o.textContent=x[1];select.appendChild(o)});
 if(current)select.value=current.status||"plan";
 wrap.appendChild(label);wrap.appendChild(select);
 fav.parentNode.insertBefore(wrap,fav.nextSibling);
 select.addEventListener("change",function(){
  var d=read();
  if(!select.value)delete d[id];
  else d[id]={status:select.value,title:title?title.textContent:"Kamu ilanı",institution:institution?institution.textContent:"",deadline:deadline,startDate:startDate,link:link?link.href:"",applicationDate:(d[id]&&d[id].applicationDate)||(select.value==="applied"?new Date().toISOString():""),resultLink:(d[id]&&d[id].resultLink)||"",updated:Date.now()};
  write(d);render();
 });
}
function exportCalendar(){
 var d=read(),items=Object.keys(d).map(function(k){return d[k]}).filter(function(x){return x&&(x.deadline||x.startDate)});
 if(!items.length){alert("Takvime aktarılabilecek tarihli takip ilanı yok.");return}
 function clean(s){return String(s||"").replace(/\\/g,"\\\\").replace(/,/g,"\\,").replace(/;/g,"\\;").replace(/\r?\n/g,"\\n")}
 var stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),events=[];
 items.forEach(function(x){[[x.startDate,"Başvuru açılıyor: "],[x.deadline,"Son başvuru: "]].forEach(function(pair,n){var m=String(pair[0]||"").match(/(\d{2})\.(\d{2})\.(\d{4})/);if(!m)return;var date=m[3]+m[2]+m[1];events.push("BEGIN:VEVENT\r\nUID:"+encodeURIComponent((x.link||x.title)+"-"+n)+"@kamuhavuzu\r\nDTSTAMP:"+stamp+"\r\nDTSTART;VALUE=DATE:"+date+"\r\nSUMMARY:"+clean(pair[1]+x.title)+"\r\nDESCRIPTION:"+clean(x.institution+" · KamuHavuzu başvuru takibi")+"\r\nBEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:"+clean(pair[1]+x.title)+"\r\nEND:VALARM\r\nEND:VEVENT")})});
 if(!events.length){alert("Son başvuru tarihleri takvim biçimine dönüştürülemedi.");return}
 var blob=new Blob(["BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//KamuHavuzu//TR\r\n"+events.join("\r\n")+"\r\nEND:VCALENDAR"],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="kamuhavuzu-basvuru-takvimi.ics";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000);
}
document.addEventListener("DOMContentLoaded",function(){
 render();
 var ic=document.getElementById("modalIc");
 if(ic){new MutationObserver(function(){attachModal()}).observe(ic,{childList:true,subtree:true});}
 var list=document.getElementById("khTrackList");
 if(list){list.addEventListener("change",function(e){var s=e.target.closest("[data-kh-status]");if(!s)return;var d=read();if(d[s.dataset.khStatus]){d[s.dataset.khStatus].status=s.value;if(s.value==="applied"&&!d[s.dataset.khStatus].applicationDate)d[s.dataset.khStatus].applicationDate=new Date().toISOString();d[s.dataset.khStatus].updated=Date.now();write(d);render()}});list.addEventListener("click",function(e){var o=e.target.closest("[data-kh-open]");if(o){if(typeof modalAc==="function")modalAc(o.dataset.khOpen);var m=document.getElementById("modal");if(m&&m.hidden)alert("Bu ilan artık listede yok.");return}var b=e.target.closest("[data-kh-remove]");if(!b)return;if(!confirm("Bu ilan takipten çıkarılsın mı?"))return;var d=read();delete d[b.dataset.khRemove];write(d);render()})}
 var t1=document.getElementById("khTrackShowTracked"),t2=document.getElementById("khTrackShowUnsuitable");function setView(v){activeView=v;if(t1)t1.setAttribute("aria-pressed",String(v==="tracked"));if(t2)t2.setAttribute("aria-pressed",String(v==="unsuitable"));render()}if(t1)t1.addEventListener("click",function(){setView("tracked")});if(t2)t2.addEventListener("click",function(){setView("unsuitable")});
 var cal=document.getElementById("khTrackCalendar");if(cal)cal.addEventListener("click",exportCalendar);
});
})();
