#!/usr/bin/env python3
"""KamuHavuzu otomatik Instagram/Facebook paylasimi.
Gunde en fazla 5 gonderi, 09:00-22:00 (TR) arasi karisik saat ve turde; yeni bir sey yoksa 1 site tanitimi.
Kullanim: yayin.py plan [--dry] | ciz | devam"""
import json, os, random, re, sys, time, base64, datetime, urllib.request, urllib.parse, urllib.error, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DURUM = os.path.join(ROOT, "yayin", "durum.json")
REPO = os.environ.get("GITHUB_REPOSITORY", "kamuhavuzu/kamuhavuzu.github.io")
TOKEN = os.environ.get("IG_TOKEN", "")
IGID = os.environ.get("IG_USER_ID", "")
NTFY = os.environ.get("NTFY_TOPIC", "")

def tr_now():
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=3)

def tr_lower(s):
    return (s or "").replace("I", "ı").replace("İ", "i").lower()

KADRO_RE = re.compile(r"(\d{1,3}(?:\.\d{3})+|\d+)(\s*bin)?(?:\s*(\d{3}))?\s*(?:adet\s+|kişilik\s+|kişi|personel|sözleşmeli|işçi|daimi|sürekli|kadro|memur|polis|bekçi|zabıta|astsubay|uzman|hemşire|sağlık|güvenlik|temizlik|öğretmen|gardiyan|infaz|koruma|subay|öğretim|avukat|mühendis|teknisyen|tekniker|ebe|şoför|aşçı|büro|destek|hizmetli|operatör|imam|müezzin|vaiz|araştırma|jandarma|gemi|pilot|usta)")

def kadro_cikar(baslik):
    s = tr_lower(baslik)
    s = re.sub(r"\d{1,2}[./]\d{1,2}[./]\d{2,4}", " ", s)
    s = re.sub(r"\b(19|20)\d{2}\b", " ", s)
    s = re.sub(r"\d+\s*/\s*[a-zçğıöşü]\b", " ", s)
    s = re.sub(r"\d+\s*sayılı", " ", s)
    en = 0
    for m in KADRO_RE.finditer(s):
        n = int(m.group(1).replace(".", ""))
        if m.group(2):
            n = n * 1000 + (int(m.group(3)) if m.group(3) else 0)
        elif m.group(3):
            continue
        if en < n <= 300000:
            en = n
    return en

def tarih(s):
    try:
        return datetime.date.fromisoformat(str(s)[:10])
    except Exception:
        return None

def tr_fmt(d):
    return d.strftime("%d.%m.%Y") if d else ""

AKADEMIK = re.compile(r"öğretim üyesi|öğretim görevlisi|araştırma görevlisi|okutman|doçent|profesör")
BUYUK_KURUM = re.compile(r"bakanlığı|başkanlığı|genel müdürlüğü|jandarma|emniyet|diyanet|sgk|ptt|tcdd|işkur|cumhurbaşkanlığı")

def adaylar(bugun):
    d = json.load(open(os.path.join(ROOT, "ilanlar-site.json"), encoding="utf-8"))
    out = []
    for x in d["ilanlar"]:
        if x.get("archived_at"):
            continue
        baslik = re.sub(r"\s*Duyuru detayı için tıklayın\.?", "", (x.get("title") or "")).strip()
        eski = [int(y) for y in re.findall(r"\b(20\d\d)\b", baslik) if int(y) < bugun.year]
        if eski:
            continue
        kurum = (x.get("institution") or "").strip()
        if not baslik or not kurum or AKADEMIK.search(tr_lower(baslik)):
            continue
        kadro = kadro_cikar(baslik)
        q = x.get("quota")
        # veri hatasina karsi: ilan alanindaki kadro ile basliktaki ayni degilse sayi iddia etme
        guvenilir = bool(kadro) and (not q or int(q) == kadro)
        bitis = tarih(x.get("deadline"))
        bas = tarih(x.get("application_start"))
        out.append({
            "id": "i%s" % x["id"], "kurum": kurum, "baslik": baslik, "link": x.get("link") or "",
            "bitis": tr_fmt(bitis), "bitisD": bitis, "baslangic": tr_fmt(bas), "basD": bas,
            "kadro": kadro if guvenilir else 0, "sonuc": bool(x.get("sonuc_ilani")),
            "bakanlik": bool(BUYUK_KURUM.search(tr_lower(kurum))),
        })
    return out

GORULEN = os.path.join(ROOT, "yayin", "gorulen.json")
GUNLUK_EN_FAZLA = 5
ACILIS, KAPANIS = 9, 22          # TR saati; bu aralik disinda paylasim yok
TANITIM_SAATI = 17               # o gune kadar yeni bir sey cikmazsa tanitim

TANITIMLAR = [
    ("bildirim", "BİLDİRİM", "Yeni ilanlardan haberin olsun",
     ["Zil — Sitede bildirimi aç", "Yeni ilanlar — Telefonuna gelsin", "Son gün — Kaçırmadan hatırla"]),
    ("egitim", "SANA GÖRE", "Eğitim durumuna uygun ilanları gör",
     ["Lise — Uygun ilanları süz", "Ön lisans — Uygun ilanları süz", "Lisans — Uygun ilanları süz"]),
    ("anaekran", "UYGULAMA GİBİ", "KamuHavuzu'nu ana ekranına ekle",
     ["Aç — Siteyi tarayıcıda aç", "Menü — Paylaş veya üç nokta", "Ekle — Ana ekrana ekle"]),
    ("favori", "TAKİP ET", "Favorilerin ve takvimin elinin altında",
     ["Favori — İlgilendiğin ilanı kaydet", "Takvim — Tarihleri takip et", "Hesap — İstersen aç"]),
]


def yukle_json(yol, yoksa):
    return json.load(open(yol, encoding="utf-8")) if os.path.exists(yol) else yoksa


def yaz_json(yol, veri):
    with open(yol, "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False, indent=1, sort_keys=True)


def anahtar(a):
    return "%s|%s" % (tr_lower(a["kurum"]), a["kadro"] or tr_lower(a["baslik"]))


def gorulen_guncelle(havuz, bugun):
    """Ilanin ilk goruldugu gunu tutar. Ilk calismada mevcut ilanlar 'eski' sayilir."""
    eski = yukle_json(GORULEN, None)
    yeni = {a["id"]: ("" if eski is None else eski.get(a["id"], bugun.isoformat())) for a in havuz}
    if eski:
        for k, v in eski.items():      # kaynaktan gecici dusen ilan yeniden "yeni" olmasin
            yeni.setdefault(k, v)
    return yeni, yeni != eski


def yeni_mi(a, gorulen, bugun):
    t = tarih(gorulen.get(a["id"]))
    return bool(t) and (bugun - t).days <= 1


def gruplar(havuz, gorulen, bugun, yayinlanan):
    """Paylasmaya deger ilanlar, turlerine gore; her grubun ilk elemani en onemlisi."""
    eski_anahtar = {v.get("anahtar") for v in yayinlanan.values()}
    taze = [a for a in havuz if a["id"] not in yayinlanan and anahtar(a) not in eski_anahtar]
    g = {"yeni": [], "sonuc": [], "yakinda": [], "songun": []}
    for a in taze:
        b = tr_lower(a["baslik"])
        if a["sonuc"]:
            if yeni_mi(a, gorulen, bugun) and "sonuç" in b and not re.search(r"belge|evrak|tercih", b):
                g["sonuc"].append(dict(a, kat="sonuc"))
            continue
        if a["bitisD"] is None:
            continue
        kalan = (a["bitisD"] - bugun).days
        onemli = a["kadro"] >= 100 or a["bakanlik"]
        acilacak = (a["basD"] - bugun).days if a["basD"] else 0
        if kalan < 3 or (kalan < 5 and not onemli) or not (a["kadro"] >= 20 or a["bakanlik"]):
            continue
        if 1 <= acilacak <= 3:
            g["yakinda"].append(dict(a, kat="yakinda"))
        elif yeni_mi(a, gorulen, bugun):
            g["yeni"].append(dict(a, kat="buyuk" if a["kadro"] >= 100 else "genel"))
        elif kalan <= 4 and onemli:
            g["songun"].append(dict(a, kat="songun"))
    for liste in g.values():
        liste.sort(key=lambda a: (-a["kadro"], a["id"]))
    return {k: v for k, v in g.items() if v}


def karar(simdi, durum, grup, zorla=False, rnd=random):
    """(secim | None) dondurur; durum["plan"] icindeki bir sonraki paylasim saatini yonetir."""
    bugun = simdi.date().isoformat()
    bugunku = [v for v in durum["yayinlanan"].values() if v.get("tarih") == bugun]
    plan = durum.setdefault("plan", {})
    if plan.get("gun") != bugun:
        ilk = simdi.replace(hour=ACILIS, minute=0, second=0) + datetime.timedelta(minutes=rnd.randint(0, 180))
        plan.update(gun=bugun, sonraki=ilk.isoformat(timespec="minutes"))
    if not zorla:
        if not ACILIS <= simdi.hour < KAPANIS or len(bugunku) >= GUNLUK_EN_FAZLA:
            return None
        if simdi < datetime.datetime.fromisoformat(plan["sonraki"]):
            return None
    if grup:
        turler = [t for t in grup if t != plan.get("son_tur")] or list(grup)
        tur = rnd.choice(sorted(turler))
        return dict(grup[tur][0], tur=tur)
    if not bugunku and (zorla or simdi.hour >= TANITIM_SAATI):
        no = plan.get("tanitim_no", 0) % len(TANITIMLAR)
        ad, ust, baslik, maddeler = TANITIMLAR[no]
        return {"id": "tanitim-%s-%s" % (ad, bugun), "kat": "tanitim", "tur": "tanitim",
                "kurum": "KamuHavuzu", "baslik": baslik, "ust": ust, "maddeler": maddeler, "kadro": 0}
    return None


def tanitim_alanlari(a):
    metin = ("Kamu ilanlarını tek tek aramaktan yoruldun mu?\n" + a["baslik"] + ".\n"
             "Görmesini istediğin arkadaşına yolla, kaydetmeyi unutma.\nLink profilde.\n"
             "#osym #kpss #kamuilanlari #kamupersoneli #kamuhavuzu")
    return {"rozet": "KAMUHAVUZU", "dikkat": "BİLİYOR MUSUN?", "big": a["ust"], "alt1": "TEK ADRESTE TAKİP",
            "band": up_tr(a["baslik"]), "k1b": "ÜCRETSİZ", "k1l": "Kullanım", "k2b": "TEK YER", "k2l": "Kamu ilanları",
            "lbas": "NASIL YAPILIR?", "liste3": "\n".join(a["maddeler"]),
            "uyari": "Başvuru şartlarını resmî ilandan kontrol et", "caption": metin}


def up_tr(s):
    return s.replace("i", "İ").replace("ı", "I").upper()


def render(a, cikti):
    from playwright.sync_api import sync_playwright
    aday = {k: v for k, v in a.items() if not k.endswith("D")}
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 420, "height": 900})
        pg.route("**/api/**", lambda r: r.abort())
        pg.goto("file://" + os.path.join(ROOT, "yayin", "studio.html") + "?k=x")
        pg.wait_for_timeout(1500)
        pg.evaluate("Promise.all([document.fonts.load('100px Anton'),document.fonts.load('600 20px Poppins'),document.fonts.load('700 20px Poppins'),document.fonts.load('800 20px Poppins')])")
        if not pg.evaluate("document.fonts.check('100px Anton') && document.fonts.check('700 20px Poppins')"):
            raise RuntimeError("yazi tipleri yuklenemedi")
        if a["kat"] == "tanitim":
            alan = tanitim_alanlari(a)
            caption = alan.pop("caption")
            pg.evaluate("o=>{for(const k in o)document.getElementById(k).value=o[k]}", alan)
            pg.wait_for_timeout(800)
            pg.evaluate("window.__ciz()")
        else:
            pg.evaluate("a=>window.__sec(a)", aday)
            pg.wait_for_timeout(800)
            pg.evaluate("window.__ciz()")
            caption = pg.evaluate("document.getElementById('caption').value")
        data = pg.evaluate("document.getElementById('cv').toDataURL('image/jpeg',0.9)")
        b.close()
    open(cikti, "wb").write(base64.b64decode(data.split(",", 1)[1]))
    return caption

def http(url, data=None):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(data).encode() if data is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return {"error": e.read().decode()[:400]}
    except Exception as e:
        return {"error": str(e)}

def yayinla(img_url, caption):
    son = None
    for host in ("https://graph.facebook.com/v23.0", "https://graph.instagram.com/v23.0"):
        r = http("%s/%s/media" % (host, IGID), {"image_url": img_url, "caption": caption, "access_token": TOKEN})
        if "id" not in r:
            son = "%s: %s" % (host.split("//")[1].split("/")[0], r.get("error"))
            continue
        cid = r["id"]
        for _ in range(20):
            time.sleep(4)
            st = http("%s/%s?fields=status_code&access_token=%s" % (host, cid, urllib.parse.quote(TOKEN)))
            if st.get("status_code") == "FINISHED":
                break
            if st.get("status_code") == "ERROR":
                return None, "medya hazirlanamadi"
        p = http("%s/%s/media_publish" % (host, IGID), {"creation_id": cid, "access_token": TOKEN})
        if "id" in p:
            return p["id"], None
        son = "yayin: %s" % p.get("error")
    return None, son

def ntfy(baslik, mesaj, oncelik=3, tags="loudspeaker"):
    if not NTFY:
        return
    body = json.dumps({"topic": NTFY, "title": baslik, "message": mesaj, "priority": oncelik, "tags": tags.split(",")}).encode()
    try:
        urllib.request.urlopen(urllib.request.Request("https://ntfy.sh/", data=body, headers={"Content-Type": "application/json"}), timeout=30)
    except Exception as e:
        print("ntfy gonderilemedi:", e)

def plan_yap(dry):
    """Simdi paylasim yapilacak mi? Yapilacaksa yayin/son.json yazar."""
    son_yol = os.path.join(ROOT, "yayin", "son.json")
    if os.path.exists(son_yol):
        os.remove(son_yol)
    simdi = tr_now()
    bugun = simdi.date()
    durum = yukle_json(DURUM, {"yayinlanan": {}})
    yay = durum["yayinlanan"]
    for k in [k for k, v in yay.items() if (bugun - datetime.date.fromisoformat(v["tarih"])).days > 45]:
        del yay[k]
    havuz = adaylar(bugun)
    gorulen, degisti = gorulen_guncelle(havuz, bugun)
    grup = gruplar(havuz, gorulen, bugun, yay)
    a = karar(simdi, durum, grup, zorla=dry)
    print("bekleyen:", {k: len(v) for k, v in grup.items()}, "| sonraki:", durum["plan"]["sonraki"])
    if not dry:
        if degisti:
            yaz_json(GORULEN, gorulen)
        yaz_json(DURUM, durum)
    if not a:
        print("su an paylasim yok")
        return
    a = {k: (v.isoformat() if isinstance(v, datetime.date) else v) for k, v in a.items()}
    yaz_json(son_yol, {"aday": a})
    print("secilen:", a["tur"], a["kurum"], "|", a["baslik"])


def gorsel_uret():
    son_yol = os.path.join(ROOT, "yayin", "son.json")
    a = yukle_json(son_yol, {})["aday"]
    bugun = tr_now().date()
    adi = "%s-%s-%s" % (bugun.isoformat(), a["kat"], re.sub(r"\W", "", a["id"]))
    os.makedirs(os.path.join(ROOT, "yayin", "gorsel"), exist_ok=True)
    yol = os.path.join(ROOT, "yayin", "gorsel", adi + ".jpg")
    caption = render(a, yol)
    # eski gorselleri temizle (dosya adindaki tarihe gore, 3 gunden eski)
    for f in glob.glob(os.path.join(ROOT, "yayin", "gorsel", "*.jpg")):
        t = tarih(os.path.basename(f))
        if t and (bugun - t).days > 3:
            os.remove(f)
    yaz_json(son_yol, {"id": a["id"], "kat": a["kat"], "tur": a["tur"], "anahtar": anahtar(a),
                       "gorsel": "yayin/gorsel/%s.jpg" % adi, "caption": caption})
    print(caption)


def facebook_yayinla(img_url, caption):
    """FB_PAGE_ID ve FB_PAGE_ACCESS_TOKEN tanimliysa sayfaya da gonderir."""
    sayfa, anahtari = os.environ.get("FB_PAGE_ID", ""), os.environ.get("FB_PAGE_ACCESS_TOKEN", "")
    if not sayfa or not anahtari:
        print("Facebook anahtari tanimli degil, atlandi")
        return None
    r = http("https://graph.facebook.com/v23.0/%s/photos" % sayfa,
             {"url": img_url, "caption": caption, "access_token": anahtari})
    if "id" not in r:
        ntfy("⚠️ Facebook paylaşımı başarısız", str(r.get("error"))[:300], 4, "warning")
    return r.get("id")


def devam():
    """Gorsel push edildikten sonra: Instagram'a (ve Facebook'a) yayinla."""
    son = yukle_json(os.path.join(ROOT, "yayin", "son.json"), {})
    url = "https://raw.githubusercontent.com/%s/main/%s" % (REPO, son["gorsel"])
    for _ in range(12):
        try:
            if urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=20).status == 200:
                break
        except Exception:
            time.sleep(5)
    pid, hata = yayinla(url, son["caption"])
    durum = yukle_json(DURUM, {"yayinlanan": {}})
    plan = durum.setdefault("plan", {})
    simdi = tr_now()
    if pid:
        kayit = {"tarih": simdi.date().isoformat(), "post": pid, "anahtar": son["anahtar"]}
        fb = facebook_yayinla(url, son["caption"])
        if fb:
            kayit["facebook"] = fb
        durum["yayinlanan"][son["id"]] = kayit
        plan["son_tur"] = son["tur"]
        if son["tur"] == "tanitim":
            plan["tanitim_no"] = plan.get("tanitim_no", 0) + 1
        bekle = random.randint(120, 200)
    else:
        bekle = 60
    plan["sonraki"] = (simdi + datetime.timedelta(minutes=bekle)).isoformat(timespec="minutes")
    yaz_json(DURUM, durum)
    if pid:
        ntfy("✅ Paylaşıldı: " + son["kat"], son["caption"].split("\n")[0] + "\n\nInstagram'da yayında.", 3, "white_check_mark")
        print("yayinlandi", pid)
    else:
        ntfy("❌ Paylaşım başarısız", "Hata: %s\nToken süresi/izin sorunu olabilir." % hata, 5, "x")
        print("HATA", hata)
        sys.exit(1)


if __name__ == "__main__":
    komut = sys.argv[1]
    if komut == "plan":
        plan_yap("--dry" in sys.argv)
    elif komut == "ciz":
        gorsel_uret()
    elif komut == "devam":
        devam()
    else:
        sys.exit("kullanim: yayin.py plan [--dry] | ciz | devam")
