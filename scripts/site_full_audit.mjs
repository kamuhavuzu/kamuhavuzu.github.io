import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = process.cwd();
const mime = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon",".webmanifest":"application/manifest+json",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);const relative=pathname.endsWith("/")?pathname+"index.html":pathname;const file=path.resolve(root,"."+relative);if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end("Forbidden");return;}const body=fs.readFileSync(file);res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});res.end(body);}catch{res.writeHead(404);res.end("Not found");}});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const port=server.address().port, origin=`http://127.0.0.1:${port}`;
const browser=await chromium.launch({headless:true});
const results=[];
function pass(name,detail=""){results.push({name,status:"PASS",detail});console.log("PASS",name,detail);}
function record(name,detail=""){results.push({name,status:"INFO",detail});console.log("INFO",name,detail);}
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 page.on("dialog",async d=>{if(d.type()==="prompt")await d.accept("Otomatik denetim araması");else await d.accept();});
 const jsErrors=[],failed=[],badResponses=[];
 page.on("pageerror",e=>jsErrors.push(String(e)));
 page.on("requestfailed",r=>{if(new URL(r.url()).origin===origin)failed.push(r.url()+" "+(r.failure()?.errorText||""))});
 page.on("response",r=>{if(new URL(r.url()).origin===origin&&r.status()>=400)badResponses.push(r.status()+" "+r.url())});
 const started=Date.now();
 const response=await page.goto(origin+"/",{waitUntil:"domcontentloaded",timeout:45000});
 assert.equal(response.status(),200,"homepage HTTP status");
 await page.locator("#khOrgunStudent").waitFor({state:"attached",timeout:15000});
 await page.waitForFunction(()=>document.querySelectorAll("#liste .ilan").length>0,null,{timeout:35000});
 const interactiveReady=Date.now()-started;
 pass("Ana sayfa açılıyor ve ilan kartları yükleniyor",`${await page.locator("#liste .ilan").count()} kart · ${interactiveReady} ms`);

 // A first interaction must cancel the delayed onboarding overlay instead of interrupting the user.
 await page.locator("#q").click();
 await page.locator("#q").fill("personel");
 await page.waitForTimeout(850);
 assert.equal(await page.locator(".kt-ov").count(),0,"onboarding tour must not appear after the user starts searching");
 pass("Kullanıcı aramaya başladıktan sonra tanıtım turu araya girmiyor");
 // A separate untouched first-visit session still gets the tour and can dismiss it.
 const tourPage=await browser.newPage({viewport:{width:1440,height:1000}});
 await tourPage.goto(origin+"/",{waitUntil:"domcontentloaded",timeout:45000});
 await tourPage.waitForFunction(()=>document.querySelectorAll("#liste .ilan").length>0,null,{timeout:35000});
 await tourPage.waitForTimeout(1500);
 assert.ok(await tourPage.locator(".kt-ov").count(),"first-visit onboarding should still appear when the visitor has not interacted");
 await tourPage.locator(".kt-tip .kt-atla").click();
 await tourPage.waitForFunction(()=>!document.querySelector(".kt-ov"),null,{timeout:3000});
 pass("İlk ziyaret tanıtım turu açılıyor ve atlanabiliyor");
 await tourPage.close();
 // Capture navigation and resource performance; report timings and enforce only severe regressions.
 const perf=await page.evaluate(()=>{
  const n=performance.getEntriesByType("navigation")[0];
  const resources=performance.getEntriesByType("resource");
  const bytes=resources.reduce((s,r)=>s+(r.transferSize||0),0);
  const slow=resources.filter(r=>r.duration>1500).map(r=>({url:r.name,duration:Math.round(r.duration)})).slice(0,8);
  return {ttfb:Math.round(n.responseStart),domContentLoaded:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),transferKB:Math.round(bytes/1024),resourceCount:resources.length,slow,largest:resources.map(r=>({url:r.name.split("/").pop().slice(0,90),transferKB:Math.round((r.transferSize||0)/1024),duration:Math.round(r.duration)})).sort((a,b)=>b.transferKB-a.transferKB).slice(0,8)};
 });
 record("Performans ölçümü",JSON.stringify({...perf,interactiveReady}));
 assert.ok(perf.ttfb<10000,"TTFB severe regression >10s");
 assert.ok(interactiveReady<45000,"listing content did not become interactive within 45s");

 // Count all rendered controls and flag unlabeled visible buttons/inputs.
 const census=await page.evaluate(()=>({
  buttons:document.querySelectorAll("button").length,
  links:document.querySelectorAll("a[href]").length,
  selects:document.querySelectorAll("select").length,
  inputs:document.querySelectorAll("input:not([type=hidden])").length,
  unlabeledButtons:[...document.querySelectorAll("button")].filter(b=>{const s=getComputedStyle(b);return b.getClientRects().length>0&&s.display!=="none"&&s.visibility!=="hidden"&&!b.hidden&&!(b.textContent||"").trim()&&!b.getAttribute("aria-label")&&!b.title}).map(b=>b.outerHTML.slice(0,180)).slice(0,12),
  emptyLinks:[...document.querySelectorAll("a[href]")].filter(a=>!a.getAttribute("href")||a.getAttribute("href")==="#").map(a=>a.outerHTML.slice(0,180)).slice(0,12)
 }));
 record("Arayüz envanteri",JSON.stringify(census));
 assert.equal(census.unlabeledButtons.length,0,"visible buttons must have a text label, aria-label or title");

 // First-visit guided tour intentionally blocks the page; verify its Skip control releases the UI.
 if(await page.locator(".kt-ov").count()){
  assert.ok(await page.locator(".kt-tip .kt-atla").isVisible(),"first-visit tour should expose a visible Skip button");
  await page.locator(".kt-tip .kt-atla").click();
  await page.waitForFunction(()=>!document.querySelector(".kt-ov"),null,{timeout:3000});
  pass("İlk ziyaret tanıtım turu güvenle atlanabiliyor");
 }
 // Search and clear.
 await page.locator("#q").fill("personel");
 await page.locator("#btnAra").click();
 await page.waitForTimeout(250);
 assert.ok(await page.locator("#liste").isVisible(),"search result list remains visible");
 await page.locator("#q").fill("");
 await page.locator("#btnAra").click();
 await page.waitForTimeout(250);
 pass("Arama ve aramayı temizleme");

 // Every filter select must have options and be operable; apply with a valid education choice.
 await page.locator(".kr-hero-cta").click();
 assert.equal(await page.locator("#filtrePanel").evaluate(e=>e.classList.contains("acik")),true,"hero CTA should open the filter panel");
 await page.locator("#mobilFiltre").click();
 assert.equal(await page.locator("#filtrePanel").evaluate(e=>e.classList.contains("acik")),false,"filter trigger should close the panel");
 await page.locator("#mobilFiltre").click();
 assert.equal(await page.locator("#filtrePanel").evaluate(e=>e.classList.contains("acik")),true,"filter trigger should reopen the panel");
 pass("Ana sayfa profil bağlantısı ve filtre paneli aç/kapat");
 await page.waitForTimeout(100);
 const selects=["#krQuickEdu","#krQuickCity","#krQuickLicense","#khOrgunStudent","#fBolum","#fTur","#fKurum","#fCalisma","#fKaynak","#fSira"];
 const selectInfo=[];
 for(const sel of selects){const el=page.locator(sel);if(await el.count()){const n=await el.locator("option").count();selectInfo.push(sel+":"+n);assert.ok(n>0,sel+" options missing");}}
 const edu=page.locator("#krQuickEdu");
 const eduOptions=await edu.locator("option").evaluateAll(os=>os.map(o=>o.value).filter(Boolean));
 if(eduOptions.length){await edu.selectOption(eduOptions[0]);await page.locator("#btnTamam").click();await page.waitForTimeout(300);}
 pass("Filtre seçenekleri ve uygula düğmesi",selectInfo.join(", "));
 // Exercise every selectable option, not just the first value.
 let optionTotal=0;
 for(const sel of selects){
  const el=page.locator(sel);if(!(await el.count()))continue;
  const original=await el.inputValue().catch(()=>"");
  const values=await el.locator("option").evaluateAll(os=>os.filter(o=>!o.disabled).map(o=>o.value));
  for(const value of values){try{await el.selectOption(value);optionTotal++;}catch(err){throw new Error("Select option failed "+sel+"="+value+": "+err.message)}}
  if(values.includes(original))await el.selectOption(original).catch(()=>{});
 }
 pass("Filtrelerdeki tüm seçenekler seçilebilir",`${optionTotal} seçenek denendi`);
 // Toggle every visible enabled checkbox and restore its initial state.
 const checkboxAudit=await page.evaluate(()=>{
  const boxes=[...document.querySelectorAll('input[type="checkbox"]')].filter(b=>!b.disabled&&b.getClientRects().length>0);
  let tested=0;
  for(const b of boxes){const old=b.checked;b.click();if(b.checked===old)throw new Error("Checkbox did not toggle: "+(b.id||b.name||b.outerHTML.slice(0,100)));b.click();if(b.checked!==old)throw new Error("Checkbox did not restore: "+(b.id||b.name||"unnamed"));tested++;}
  return {total:boxes.length,tested};
 });
 pass("Tüm görünür onay kutuları aç/kapat",JSON.stringify(checkboxAudit));
 // Clear filters; status chips and tabs.
 if(await page.locator("#btnTemizle").count()){await page.locator("#btnTemizle").click();await page.waitForTimeout(250);}
 const tabs=page.locator("[data-sekme]");
 const tabCount=await tabs.count();
 if(tabCount){for(let i=0;i<Math.min(tabCount,8);i++){const t=tabs.nth(i);if(await t.isVisible())await t.click({timeout:3000}).catch(()=>{});}pass("İlan durum sekmeleri",`${tabCount} sekme denendi`);}
 else record("İlan durum sekmeleri","data-sekme bulunamadı; sayfa DOM'u kontrol edilmeli");

 // Listing detail modal and favourite toggle.
 const first=page.locator("#liste .ilan").first();
 await first.scrollIntoViewIfNeeded();
 const fav=first.locator(".fav").first();
 if(await fav.count()){
  const before=await fav.getAttribute("class");
  await fav.click();
  const after=await fav.getAttribute("class");
  assert.notEqual(after,before,"favourite click must change visual state");
  if(await page.locator("#modal").evaluate(e=>!e.hidden).catch(()=>false))await page.keyboard.press("Escape");
  pass("Favoriye ekle/çıkar");
 }
 await first.click({position:{x:Math.min(40,Math.max(10,(await first.boundingBox()).width/2)),y:30}});
 if(await page.locator("#modal").count()){
  await page.waitForTimeout(150);
  const modalVisible=await page.locator("#modal").evaluate(e=>!e.hidden);
  if(modalVisible){
   const external=await page.locator("#modal a[href]").evaluateAll(as=>as.map(a=>a.href).filter(h=>/^https?:/.test(h)));
   assert.ok(external.length>0,"listing detail should expose an official/source link");
   await page.keyboard.press("Escape");
   assert.equal(await page.locator("#modal").evaluate(e=>e.hidden),true,"modal should close on Escape");
   pass("İlan detay penceresi, kaynak bağlantısı ve kapatma",`${external.length} bağlantı`);
  }else record("İlan detay penceresi","Kart tıklaması modal açmadı; kartın kendi etkileşimi incelenmeli");
 }
 // Compare bar should not crash and has usable controls when available.
 const compare=page.locator("#karsilastirmaCubugu");
 if(await compare.count()&&await compare.isVisible()){
  const buttons=await compare.locator("button").count();
  if(buttons)pass("Karşılaştırma çubuğu",`${buttons} düğme`);
 }
 // Save-search controls.
 if(await page.locator("#krSaveSearch").count()&&await page.locator("#krSaveSearch").isVisible()){
  await page.locator("#krSaveSearch").click();
  const saved=page.locator("#krSavedSearches");
  if(await saved.locator("option").count()>1){await saved.selectOption("0");await page.locator("#krDeleteSearch").click();}
  pass("Aramayı kaydet / geri yükle / sil");
 }
 // Notifications.
 await page.locator("#btnZil").click();
 assert.equal(await page.locator("#zilPanel").evaluate(e=>!e.hidden),true);
 await page.locator("#zilSekAyar").click();
 assert.equal(await page.locator("#zilAyar").evaluate(e=>!e.hidden),true);
 await page.locator("#zilSekGelen").click();
 assert.equal(await page.locator("#zilListe").evaluate(e=>!e.hidden),true);
 await page.locator("#zilKapat").click();
 assert.equal(await page.locator("#zilPanel").evaluate(e=>e.hidden),true);
 pass("Bildirim paneli ve sekmeleri");
 // Theme toggle.
 const oldTheme=await page.locator("html").getAttribute("data-tema");
 await page.locator("#btnTema").click();
 const newTheme=await page.locator("html").getAttribute("data-tema");
 assert.notEqual(newTheme,oldTheme,"theme button must toggle");
 pass("Açık/koyu tema");
 // Document selector overlay open/close.
 if(await page.locator("#khDocOpen").count()&&await page.locator("#khDocOpen").isVisible()){
  await page.locator("#khDocOpen").click();
  const doc=page.locator("#khDocModal");
  if(await doc.count()){
   assert.equal(await doc.evaluate(e=>getComputedStyle(e).display!=="none"&&e.getAttribute("aria-hidden")!=="true"),true);
   await page.locator(".kh-doc-head [data-doc-close]").click();
   pass("Belge seçici penceresi aç/kapat");
  }
 }
 // Tracked/suitable and unsuitable view toggles.
 for(const id of ["#khTrackShowTracked","#khTrackShowUnsuitable"]){
  if(await page.locator(id).count()&&await page.locator(id).isVisible()){await page.locator(id).click();pass("Başvuru/uygun değil görünümü",id);}
 }
 // Click-smoke every button in an isolated test browser session; no user data or live site state is touched.
 await page.reload({waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>document.querySelectorAll("#liste .ilan").length>0,null,{timeout:35000});
 const sweep=await page.evaluate(async()=>{
  const list=[...document.querySelectorAll("button")];let clicked=0,disabled=0;
  for(const b of list){if(b.disabled){disabled++;continue;}try{b.click();clicked++;await new Promise(r=>setTimeout(r,12));}catch(e){throw new Error((b.id||b.textContent||"button")+": "+e.message)}}
  return {total:list.length,clicked,disabled};
 });
 pass("Tüm sayfa düğmelerinde tıklama/JS hata taraması",JSON.stringify(sweep));
 // Crawl all public content pages (homepage and KPSS tool have deeper dedicated tests).
 function walkHtml(dir,rel=""){
  const out=[];
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const child=path.join(dir,entry.name),r=path.posix.join(rel,entry.name);
   if(entry.isDirectory()){if([".git","node_modules","yayin"].includes(entry.name))continue;out.push(...walkHtml(child,r));}
   else if(entry.isFile()&&entry.name.endsWith(".html"))out.push(r);
  }
  return out;
 }
 const publicRoutes=walkHtml(root).filter(r=>r==="bilgi.html"||r==="videolar.html"||r.startsWith("kesfet/")||r.startsWith("rehber/"));
 let routeButtons=0,routePages=0,routeErrors=[];
 for(const route of publicRoutes){
  const rp=await browser.newPage({viewport:{width:390,height:844}});
  rp.on("pageerror",e=>routeErrors.push(route+": "+String(e)));
  rp.on("response",res=>{if(new URL(res.url()).origin===origin&&res.status()>=400)routeErrors.push(route+": HTTP "+res.status()+" "+res.url())});
  const rr=await rp.goto(origin+"/"+route,{waitUntil:"domcontentloaded",timeout:30000});
  assert.equal(rr.status(),200,"public page failed: "+route);
  const audit=await rp.evaluate(()=>{
   const bs=[...document.querySelectorAll("button")];
   const unlabeled=bs.filter(b=>!(b.textContent||"").trim()&&!b.getAttribute("aria-label")&&!b.title).length;
   const m={width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth};
   return {buttons:bs.length,unlabeled,width:m.width,scrollWidth:m.scrollWidth};
  });
  assert.equal(audit.unlabeled,0,"unlabeled buttons on "+route);
  assert.ok(audit.scrollWidth<=audit.width+1,"mobile overflow on "+route);
  routeButtons+=audit.buttons;routePages++;
  try{
   await rp.evaluate(async()=>{
    const bs=[...document.querySelectorAll("button")];
    for(const b of bs){if(!b.disabled){b.click();await new Promise(r=>setTimeout(r,10));}}
   });
  }catch(err){
   if(!/Execution context was destroyed|navigation/i.test(String(err)))routeErrors.push(route+": button click "+String(err));
  }
  await rp.waitForTimeout(80).catch(()=>{});
  await rp.close();
 }
 assert.deepEqual(routeErrors,[],"public content page runtime/network errors: "+routeErrors.join("; "));
 pass("Diğer tüm herkese açık HTML sayfaları",`${routePages} sayfa · ${routeButtons} düğme envanteri · mobil taşma ve JS/HTTP kontrolü`);
 // Check navigation destinations for internal pages: all local hrefs must resolve to existing files.
 const internal=await page.locator('a[href]').evaluateAll(as=>as.map(a=>a.getAttribute("href")).filter(h=>h&&!h.startsWith("#")&&!/^(https?:|mailto:|tel:|javascript:|intent:)/i.test(h)));
 const unique=[...new Set(internal.map(h=>h.split("?")[0].split("#")[0]))].filter(Boolean);
 const missing=[];
 for(const href of unique){const pth=path.resolve(root,decodeURIComponent(href.replace(/^\.\//,"")));if(!pth.startsWith(root+path.sep)&&pth!==path.join(root,"index.html"))continue;if(!fs.existsSync(pth))missing.push(href);}
 assert.deepEqual(missing,[],"internal navigation links point to missing files: "+missing.join(", "));
 pass("Ana sayfadaki iç bağlantılar",`${unique.length} farklı hedef`);
 // Measure the real deployed homepage, not only the local test server.
 const livePage=await browser.newPage({viewport:{width:390,height:844}});
 const liveStarted=Date.now();
 const liveResponse=await livePage.goto("https://kamuhavuzu.github.io/",{waitUntil:"domcontentloaded",timeout:60000});
 assert.equal(liveResponse.status(),200,"live homepage HTTP status");
 await livePage.waitForFunction(()=>document.querySelectorAll("#liste .ilan").length>0,null,{timeout:60000});
 const livePerf=await livePage.evaluate(()=>{
  const n=performance.getEntriesByType("navigation")[0],rs=performance.getEntriesByType("resource");
  let lcp=0;try{const es=performance.getEntriesByType("largest-contentful-paint");if(es.length)lcp=Math.round(es[es.length-1].startTime)}catch(e){}
  return {ttfb:Math.round(n.responseStart),domContentLoaded:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),lcp,transferKB:Math.round(rs.reduce((s,r)=>s+(r.transferSize||0),0)/1024),resources:rs.length,contentReadyMs:Date.now()};
 });
 livePerf.contentReadyMs-=liveStarted;
 record("CANLI ana sayfa performansı",JSON.stringify(livePerf));
 assert.ok(livePerf.contentReadyMs<60000,"live homepage listings took more than 60s");
 const perfProblems=[];
 if(livePerf.ttfb>2500)perfProblems.push("TTFB "+livePerf.ttfb+"ms > 2500ms");
 if(livePerf.contentReadyMs>8000)perfProblems.push("ilanlarin görünmesi "+livePerf.contentReadyMs+"ms > 8000ms");
 if(livePerf.lcp>5000)perfProblems.push("LCP "+livePerf.lcp+"ms > 5000ms");
 if(livePerf.transferKB>4096)perfProblems.push("aktarilan veri "+livePerf.transferKB+"KB > 4096KB");
 if(perfProblems.length)record("PERFORMANS UYARISI",perfProblems.join("; "));
 assert.deepEqual(perfProblems,[],"live homepage performance thresholds exceeded: "+perfProblems.join("; "));
 await livePage.close();
 // Layout checks on desktop and mobile.
 for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:360,height:800}]){
  await page.setViewportSize(viewport);await page.waitForTimeout(100);
  const m=await page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}));
  assert.ok(m.scrollWidth<=m.width+1,`horizontal overflow at ${viewport.width}px: ${JSON.stringify(m)}`);
 }
 pass("Masaüstü ve mobil yatay taşma kontrolü","1440 / 390 / 360 px");
 // Mobile menu/filter open and close.
 await page.setViewportSize({width:390,height:844});
 const mobileFilter=page.locator("#mobilFiltre");
 if(await mobileFilter.isVisible()){
  await mobileFilter.click();
  assert.ok(await page.locator("#filtrePanel").evaluate(e=>e.classList.contains("acik")));
  await mobileFilter.click();
  pass("Mobil filtre aç/kapat");
 }
 // Expand the listing feed and open every rendered listing card.
 let morePages=0;
 while(morePages<60 && await page.locator("#btnDaha").isVisible().catch(()=>false)){
  await page.locator("#btnDaha").click();morePages++;await page.waitForTimeout(120);
 }
 const allCards=page.locator("#liste article.ilan");
 const cardCount=await allCards.count();
 let opened=0,withoutSource=0,notOpened=[];
 for(let i=0;i<cardCount;i++){
  const card=allCards.nth(i);
  const state=await card.evaluate(el=>{
   el.click();
   const m=document.querySelector("#modal"),open=!!m&&!m.hidden;
   const links=open?[...m.querySelectorAll('a[href]')].filter(a=>/^https?:/i.test(a.href)).length:0;
   if(open)document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
   return {open,links};
  });
  if(!state.open){notOpened.push(i);if(notOpened.length>=3)break;continue;}
  if(!state.links)withoutSource++;
  opened++;
 }
 record("İlan kartları toplu kontrol",`${cardCount} kart · ${opened} detay açıldı · ${withoutSource} kaynak bağlantısı eksik · ${notOpened.length} açılamadı · ${morePages} ek sayfa`);
 assert.equal(notOpened.length,0,"some listing cards did not open: "+notOpened.slice(0,20).join(", "));
 assert.equal(withoutSource,0,"some listing detail modals have no external source link");
 // Image integrity.
 const imageState=await page.locator("img").evaluateAll(imgs=>({total:imgs.length,broken:imgs.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src).slice(0,10)}));
 record("Görsel kontrolü",JSON.stringify(imageState));
 assert.equal(imageState.broken.length,0,"broken images detected");
 assert.deepEqual(failed,[],"same-origin network requests failed: "+failed.join("; "));
 assert.deepEqual(badResponses,[],"same-origin HTTP errors: "+badResponses.join("; "));
 assert.deepEqual(jsErrors,[],"JavaScript runtime errors: "+jsErrors.join("; "));
 pass("Ağ istekleri ve JavaScript hataları temiz");
 console.log("FULL_AUDIT_JSON "+JSON.stringify({results,perf,interactiveReady,census}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
