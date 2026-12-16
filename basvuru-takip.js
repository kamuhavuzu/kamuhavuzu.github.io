/* KamuHavuzu - kişisel başvuru takibi. Kayıtlar tarayıcıda tutulur; hesaba giriş yapıldıysa hesapla eşitlenir (hesap.js, k_basvuru). */
(function(){
"use strict";
var STATES=[["notInterested","Bana uygun değil"],["plan","Başvuracağım"],["applied","Başvurdum"],["exam","Sınav / değerlendirme bekliyorum"],["result","Sonuçlandı"]];
var activeView="tracked";
var HIDE={applied:1,exam:1,result:1};/* bu aşamadaki ilanlar ana listeden gizlenir */
var RESULT_RX=/sonu[cç]|başarılı|basarili|yedek aday|asil aday|kesin kayıt|kesin kayit|yerleştirme sonu|yerlestirme sonu|kura sonu|sözlü sınav|sozlu sinav/i;
var STOP={"alimi":1,"ilani":1,"duyuru":1,"duyurusu":1,"hakkinda":1,"sonuc":1,"sonuclari":1,"sonucu":1,"ilan":1,"personel":1,"sozlesmeli":1,"sinav":1,"sinavi":1,"yili":1,"icin":1,"uzere":1,"kadro":1,"basvuru":1,"duyurulari":1};
function nrm(s){return String(s||"").replace(/İ/g,"I").replace(/ı/g,"I").toLocaleLowerCase("tr").replace(/[^a-z0-9ğüşöçı ]/g," ").replace(/ğ/g,"g").replace(/ü/g,"u").replace(/ş/g,"s").replace(/ö/g,"o").replace(/ç/g,"c").replace(/ı/g,"i").replace(/\s+/g," ").trim()}
function toks(s){return nrm(s).split(" ").filter(function(w){return w.length>=4&&!STOP[w]&&!/^\d+$/.test(w)})}
function keyOf(inst,title){return nrm(inst)+"|"+nrm(title)}
var cacheRaw=null,cacheSet=null;
function hiddenSets(){
 var raw="";try{raw=localStorage.getItem("k_basvuru")||""}catch(e){}
 if(raw===cacheRaw&&cacheSet)return cacheSet;
 var ids={},keys={},d=read();
 Object.keys(d).forEach(function(k){var v=d[k];if(!v||!v.status)return;if(v.status==="notInterested"){ids[k]=1;return}if(HIDE[v.status]){ids[k]=1;if(v.key)keys[v.key]=1}});
 cacheRaw=raw;cacheSet={ids:ids,keys:keys};return cacheSet}
function gizli(i){
 if(!i)return false;var h=hiddenSets();
 if(h.ids[String(i.id)])return true;
 return !!h.keys[keyOf(i.institution,i.title)]}
function adList(){try{return (typeof tum!=="undefined"&&Array.isArray(tum))?tum:[]}catch(e){return[]}}
function adById(id){var L=adList();for(var n=0;n<L.length;n++)if(String(L[n].id)===String(id))return L[n];return null}
/* Aynı kurumdan, başvurduğun ilanla ilgili sonuç duyurularını bul */
function sonucAdaylari(rec,id,L){
 var ni=nrm(rec.institution),tt=toks(rec.title),out=[];
 if(!ni||!tt.length)return out;
 L.forEach(function(c){
  if(String(c.id)===String(id)||!RESULT_RX.test(c.title||""))return;
  var nc=nrm(c.institution);if(!nc)return;
  if(!(nc===ni||(nc.length>6&&ni.indexOf(nc)>=0)||(ni.length>6&&nc.indexOf(ni)>=0)))return;
  var ct=toks(c.title),ortak=0;tt.forEach(function(w){if(ct.indexOf(w)>=0)ortak++});
  if(ortak>=2||(tt.length<=2&&ortak>=1))out.push(String(c.id))});
 return out}
function sonucTara(L){
 var d=read(),degisti=false,yeni=[];
 Object.keys(d).forEach(function(id){
  var r=d[id];if(!r||(r.status!=="applied"&&r.status!=="exam"))return;
  if(r.sonucId&&adById(r.sonucId))return;
  var bul=sonucAdaylari(r,id,L).filter(function(x){return (r.snap||[]).indexOf(x)<0});
  if(bul.length){r.sonucId=bul[0];r.sonucT=new Date().toISOString();degisti=true;yeni.push([id,r])}});
 if(degisti){write(d)}
 return yeni}
function sonucBildirimleri(L){
 var yeni=sonucTara(L||adList()),d=read(),out=[];
 if(yeni.length)yeniSonucBildir(yeni);
 Object.keys(d).forEach(function(id){var r=d[id];if(!r||!r.sonucId||r.status==="result"&&r.sonucOkundu)return;
  out.push({id:"sonuc-"+id+"-"+r.sonucId,t:r.sonucT||new Date().toISOString(),tur:"sonuc",duzey:"*",baslik:"🎉 Başvurunun sonucu açıklandı",govde:(r.institution?r.institution+" · ":"")+(r.title||"Kamu ilanı")+" — sonuç duyurusunu aç",ilanlar:[r.sonucId],sekme:null,egitim:null})});
 return out}
function yeniSonucBildir(yeni){
 try{if(!("Notification" in window)||Notification.permission!=="granted"||!navigator.serviceWorker)return;
  navigator.serviceWorker.getRegistration().then(function(reg){if(!reg)return;yeni.forEach(function(x){reg.showNotification("🎉 Başvurunun sonucu açıklandı",{body:(x[1].institution||"")+" · "+(x[1].title||""),icon:"icon-192.png",tag:"sonuc-"+x[0]})})})}catch(e){}}
function mevcutSonuclar(rec,id){return sonucAdaylari(rec,id,adList())}
function yenileListe(){try{if(typeof listele==="function")listele()}catch(e){}}
function read(){try{var v=JSON.parse(localStorage.getItem("k_basvuru")||"{}");return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}catch(e){return{}}}
function write(v){try{localStorage.setItem("k_basvuru",JSON.stringify(v))}catch(e){}cacheRaw=null}
function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function render(){
 var root=document.getElementById("khTrackList"),counts=document.getElementById("khTrackCounts");if(!root||!counts)return;
 var d=read(),items=Object.keys(d).map(function(k){return [k,d[k]]}).filter(function(x){return x[1]&&typeof x[1]==="object"}),c={notInterested:0,plan:0,applied:0,exam:0,result:0};
 items.forEach(function(x){if(c[x[1].status]!==undefined)c[x[1].status]++});
 var sonucSay=items.filter(function(x){return x[1].sonucId||x[1].status==="result"}).length,bekle=c.applied+c.exam-items.filter(function(x){return (x[1].status==="applied"||x[1].status==="exam")&&x[1].sonucId}).length;
 counts.innerHTML='<span>Takip edilen: '+(items.length-c.notInterested)+'</span><span>Sonuç bekleyen: '+bekle+'</span><span>Sonuç açıklanan: '+sonucSay+'</span><span>Bana uygun değil: '+c.notInterested+'</span>';
 var t3=document.getElementById("khTrackShowResults");if(t3)t3.textContent="Sonuçlar"+(sonucSay?" ("+sonucSay+")":"");
 items=items.filter(function(x){return activeView==="unsuitable" ? x[1].status==="notInterested" : activeView==="results" ? (x[1].sonucId||x[1].status==="result") : x[1].status!=="notInterested"});
 if(!items.length){root.innerHTML='<p class="kh-track-empty">'+(activeView==="results"?'Henüz sonucu açıklanan başvurun yok. Sonuç duyurusu çıkınca burada ve zil bildiriminde görünür.':'Bir ilanın detayını açıp “Başvurdum” diyerek takip etmeye başlayabilirsin.')+'</p>';return}
 items.sort(function(a,b){return (b[1].updated||0)-(a[1].updated||0)});
 root.innerHTML=items.map(function(x){return '<div class="kh-track-item'+(x[1].sonucId?' kh-sonuc':'')+'"><div><b>'+esc(x[1].title||"Kamu ilanı")+'</b><small>'+esc(x[1].institution||"")+(x[1].deadline?' · Son başvuru: '+esc(x[1].deadline):"")+'</small>'+(x[1].sonucId?'<button type="button" class="kh-sonuc-btn" data-kh-open="'+esc(x[1].sonucId)+'">🎉 Sonuç açıklandı — duyuruyu aç</button>':((x[1].status==="applied"||x[1].status==="exam")?'<span class="kh-bekle">⏳ Sonuç bekleniyor</span>':""))+'</div><div class="kh-track-controls"><select aria-label="Başvuru durumu" data-kh-status="'+esc(x[0])+'">'+STATES.map(function(y){return '<option value="'+y[0]+'" '+(x[1].status===y[0]?"selected":"")+'>'+esc(y[1])+'</option>'}).join("")+'</select><button type="button" class="kh-track-remove" data-kh-remove="'+esc(x[0])+'">Kaldır</button></div></div>'}).join("");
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
 var quick=document.createElement("button");quick.type="button";quick.className="kh-applied-btn";
 function quickLabel(){var c=read()[id];var on=c&&c.status==="applied"||c&&(c.status==="exam"||c.status==="result");quick.textContent=on?"✓ Başvurdum (geri al)":"✅ Bu ilana başvurdum";quick.setAttribute("aria-pressed",on?"true":"false")}
 quickLabel();
 wrap.appendChild(quick);wrap.appendChild(label);wrap.appendChild(select);
 fav.parentNode.insertBefore(wrap,fav.nextSibling);
 select.addEventListener("change",function(){
  var d=read();
  if(!select.value)delete d[id];
  else setRec(d,id,select.value);
  write(d);render();quickLabel();yenileListe();try{if(typeof zilCiz==="function")zilCiz()}catch(e){}
 });
 quick.addEventListener("click",function(){
  var d=read(),c=d[id],on=c&&(c.status==="applied"||c.status==="exam"||c.status==="result");
  if(on)delete d[id];else setRec(d,id,"applied");
  write(d);select.value=d[id]?d[id].status:"";render();quickLabel();yenileListe();try{if(typeof zilCiz==="function")zilCiz()}catch(e){}
 });
 function setRec(d,id,st){
  var t=title?title.textContent:"Kamu ilanı",inst=institution?institution.textContent:"",old=d[id]||{};
  var rec={status:st,title:t,institution:inst,deadline:deadline,startDate:startDate,link:link?link.href:"",updated:Date.now(),key:keyOf(inst,t)};
  if(old.snap)rec.snap=old.snap;if(old.sonucId){rec.sonucId=old.sonucId;rec.sonucT=old.sonucT}
  if(!rec.snap)rec.snap=sonucAdaylari(rec,id,adList());/* başvuru anında zaten var olan duyurular "yeni sonuç" sayılmaz */
  d[id]=rec}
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
window.khBasvuru={gizli:gizli,sonucBildirimleri:sonucBildirimleri,yenile:function(){sonucTara(adList());render()}};
document.addEventListener("DOMContentLoaded",function(){
 render();
 var ic=document.getElementById("modalIc");
 if(ic){new MutationObserver(function(){attachModal()}).observe(ic,{childList:true,subtree:true});}
 var list=document.getElementById("khTrackList");
 if(list){list.addEventListener("change",function(e){var s=e.target.closest("[data-kh-status]");if(!s)return;var d=read();if(d[s.dataset.khStatus]){d[s.dataset.khStatus].status=s.value;d[s.dataset.khStatus].updated=Date.now();if(s.value==="result")d[s.dataset.khStatus].sonucOkundu=true;write(d);render();yenileListe();try{if(typeof zilCiz==="function")zilCiz()}catch(x){}}});list.addEventListener("click",function(e){var o=e.target.closest("[data-kh-open]");if(o){try{if(typeof modalAc==="function")modalAc(o.dataset.khOpen)}catch(x){}return}var b=e.target.closest("[data-kh-remove]");if(!b)return;var d=read();delete d[b.dataset.khRemove];write(d);render();yenileListe();try{if(typeof zilCiz==="function")zilCiz()}catch(x){}})}
 var t1=document.getElementById("khTrackShowTracked"),t2=document.getElementById("khTrackShowUnsuitable"),t3=document.getElementById("khTrackShowResults");function setView(v){activeView=v;if(t1)t1.setAttribute("aria-pressed",String(v==="tracked"));if(t2)t2.setAttribute("aria-pressed",String(v==="unsuitable"));if(t3)t3.setAttribute("aria-pressed",String(v==="results"));render()}if(t1)t1.addEventListener("click",function(){setView("tracked")});if(t2)t2.addEventListener("click",function(){setView("unsuitable")});if(t3)t3.addEventListener("click",function(){setView("results")});
 var cal=document.getElementById("khTrackCalendar");if(cal)cal.addEventListener("click",exportCalendar);
});
})();
