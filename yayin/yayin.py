#!/usr/bin/env python3
"""KamuHavuzu otomatik Instagram/Facebook paylasimi.
Gunde en fazla 5 gonderi, 09:00-22:00 (TR) arasi karisik saat ve turde; yeni bir sey yoksa 1 site tanitimi.
Kullanim: yayin.py plan [--dry] | ciz | devam"""
import hashlib, shutil, json, os, random, re, sys, time, base64, datetime, urllib.request, urllib.parse, urllib.error, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "yayin"))
import kart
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

RESMI = (".gov.tr", ".edu.tr", ".bel.tr", ".tsk.tr", ".pol.tr", ".k12.tr")


def resmi_baglanti(x):
    """Basvuru/ilan adresi resmi bir alan adindaysa onu dondurur."""
    for alan in ("basvuru_link", "link", "source_url"):
        u = (x.get(alan) or "").strip()
        if (urllib.parse.urlparse(u).hostname or "").endswith(RESMI):
            return u
    return ""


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
            "resmi": resmi_baglanti(x),
            "egitim": "" if x.get("egitim_tahmin") else (x.get("education_level") or ""),
            "kpss": "" if x.get("kpss_tahmin") or not x.get("min_kpss") else
                    ("%s en az %g" % (x.get("kpss_type") or "", float(x["min_kpss"]))).strip(),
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
    taze = [a for a in havuz if a["id"] not in yayinlanan and anahtar(a) not in eski_anahtar
            and a["resmi"]]      # resmi kaynagi olmayan ilan paylasilmaz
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
        return etkilesim(plan, bugun)      # dolgu icerik yok: yalnizca site tanitimi
    return None


ETKILESIM = ("tanitim",)


def etkilesim(plan, bugun):
    """Paylasacak ilan yoksa site tanitimi."""
    no = plan.get("tanitim_no", 0) % len(kart.TANITIMLAR)
    baslik, maddeler = kart.TANITIMLAR[no]
    return {"id": "tanitim-%s" % bugun, "kat": "tanitim", "tur": "tanitim", "kurum": "KamuHavuzu",
            "baslik": baslik, "maddeler": maddeler, "kadro": 0}


def http(url, data=None):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(data).encode() if data is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return {"error": e.read().decode()[:400]}
    except Exception as e:
        return {"error": str(e)}

def yayinla(img_url, caption, video_url=None):
    son = None
    for host in ("https://graph.facebook.com/v23.0", "https://graph.instagram.com/v23.0"):
        veri = {"image_url": img_url} if not video_url else \
            {"media_type": "REELS", "video_url": video_url, "share_to_feed": "true"}
        r = http("%s/%s/media" % (host, IGID), dict(veri, caption=caption, access_token=TOKEN))
        if "id" not in r:
            son = "%s: %s" % (host.split("//")[1].split("/")[0], r.get("error"))
            continue
        cid = r["id"]
        for _ in range(75 if video_url else 20):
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

HAVUZ = os.path.join(ROOT, "yayin", "havuz")
OTOMATIK_URETIM = False      # True: sistem ilanlardan kendi gorselini de uretip paylasir


def havuz_zamani_uygun(simdi, durum):
    """Ortak havuz gonderileri yayin saatine, gunluk limite ve araliga uyar."""
    bugun = simdi.date().isoformat()
    bugunku = [v for v in durum.get("yayinlanan", {}).values() if v.get("tarih") == bugun]
    plan = durum.setdefault("plan", {})
    if plan.get("gun") != bugun or not plan.get("sonraki"):
        ilk = simdi.replace(hour=ACILIS, minute=0, second=0) + datetime.timedelta(minutes=random.randint(0, 180))
        plan.update(gun=bugun, sonraki=ilk.isoformat(timespec="minutes"))
    return (ACILIS <= simdi.hour < KAPANIS and len(bugunku) < GUNLUK_EN_FAZLA
            and simdi >= datetime.datetime.fromisoformat(plan["sonraki"]))


def jpeg_olcu(yol):
    """(genislik, yukseklik); JPEG degilse None."""
    with open(yol, "rb") as f:
        veri = f.read()
    if veri[:2] != b"\xff\xd8":
        return None
    i = 2
    while i + 9 < len(veri) and veri[i] == 0xFF:
        tur = veri[i + 1]
        if tur in (0xC0, 0xC1, 0xC2):
            return int.from_bytes(veri[i + 7:i + 9], "big"), int.from_bytes(veri[i + 5:i + 7], "big")
        i += 2 + int.from_bytes(veri[i + 2:i + 4], "big")
    return None


def ozet(yol):
    with open(yol, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def havuz_tasi(dosya, klasor, **ek):
    """Kuyruk kaydini yayinlanan/ veya hatali/ klasorune tasir."""
    try:
        item = yukle_json(dosya, {})
        assert isinstance(item, dict)
    except Exception:
        item = {"bozuk_dosya": True}
    item.update(ek)
    hedef = os.path.join(HAVUZ, klasor)
    os.makedirs(hedef, exist_ok=True)
    ad = os.path.basename(dosya)
    if os.path.exists(os.path.join(hedef, ad)):
        ad = "%s-%s" % (tr_now().strftime("%Y%m%d%H%M%S"), ad)
    yaz_json(os.path.join(hedef, ad), item)
    os.remove(dosya)


def havuz_kontrol(item, dosya, yay):
    """(aday, None) ya da (None, hata nedeni)."""
    for alan in ("id", "image", "caption", "source_url", "institution", "title"):
        if not isinstance(item.get(alan), str) or not item[alan].strip():
            return None, "eksik alan: " + alan
    kimlik = item["id"]
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,60}", kimlik) or os.path.basename(dosya) != kimlik + ".json":
        return None, "id yalniz harf, rakam, - _ icermeli ve dosya adiyla ayni olmali"
    if item.get("source_verified") is not True:
        return None, "source_verified true degil"
    adres = urllib.parse.urlparse(item["source_url"])
    if adres.scheme != "https" or not (adres.hostname or "").endswith(RESMI):
        return None, "source_url resmi bir https adresi degil"
    if item["image"] != "yayin/havuz/gorseller/%s.jpg" % kimlik:
        return None, "image yolu yayin/havuz/gorseller/<id>.jpg olmali"
    gorsel = os.path.join(ROOT, item["image"])
    if os.path.islink(gorsel) or not os.path.isfile(gorsel):
        return None, "gorsel dosyasi yok"
    if os.path.getsize(gorsel) > 8 * 1024 * 1024 or jpeg_olcu(gorsel) != (1080, 1350):
        return None, "gorsel 1080x1350 JPEG ve en fazla 8 MB olmali"
    if len(item["caption"]) > 2200 or len(re.findall(r"(?<!\S)#\w+", item["caption"])) > 5:
        return None, "aciklama en fazla 2200 karakter ve 5 etiket olmali"
    kadro = item.get("kadro", 0)
    if type(kadro) is not int or kadro < 0:
        return None, "kadro tam sayi olmali (bilinmiyorsa 0)"
    a = {"kurum": item["institution"], "kadro": kadro, "baslik": item["title"]}
    imza = ozet(gorsel)
    if ("havuz-" + kimlik in yay or anahtar(a) in {v.get("anahtar") for v in yay.values()}
            or imza in {v.get("gorsel_ozeti") for v in yay.values()}):
        return None, "bu ilan veya gorsel daha once paylasilmis"
    for eski in glob.glob(os.path.join(HAVUZ, "yayinlanan", "*.json")):
        v = yukle_json(eski, {})
        if v.get("id") == kimlik or v.get("gorsel_ozeti") == imza:
            return None, "bu ilan veya gorsel daha once paylasilmis"
    return {"id": "havuz-" + kimlik, "kat": "havuz", "tur": "havuz", "kurum": a["kurum"], "baslik": a["baslik"],
            "kadro": kadro, "caption": item["caption"], "anahtar": anahtar(a), "gorsel_ozeti": imza,
            "havuz_gorsel": item["image"], "havuz_dosya": os.path.relpath(dosya, ROOT).replace(os.sep, "/")}, None


def havuz_sec(simdi, durum, dry):
    """Siradaki gecerli gonderi; hatalilar hatali/ klasorune ayrilir ve sirayi tikamaz."""
    if not dry and not havuz_zamani_uygun(simdi, durum):
        return None
    for dosya in sorted(glob.glob(os.path.join(HAVUZ, "bekleyen", "*.json"))):
        try:
            item = yukle_json(dosya, {})
            if item.get("status") == "gonderiliyor":
                aday, hata = None, "onceki denemenin sonucu belirsiz: Instagram'dan kontrol et"
            else:
                aday, hata = havuz_kontrol(item, dosya, durum["yayinlanan"])
        except Exception as e:
            aday, hata = None, "dosya okunamadi: %s" % e
        if aday:
            return aday
        print("havuz kaydi reddedildi:", os.path.basename(dosya), "-", hata)
        if not dry:
            havuz_tasi(dosya, "hatali", status="hatali", hata=hata)
            ntfy("⚠️ Havuz gönderisi reddedildi", "%s: %s" % (os.path.basename(dosya), hata), 4, "warning")
    return None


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
    a = havuz_sec(simdi, durum, dry)
    if a:
        yaz_json(son_yol, {"aday": a, "havuz": True})
        print("ortak havuzdan secildi:", a["id"])
        return
    elle = os.path.join(ROOT, "yayin", "elle.json")      # eski ozel gonderi destegi
    if not dry and os.path.exists(elle):
        yaz_json(son_yol, {"aday": yukle_json(elle, {})})
        os.remove(elle)
        print("secilen: elle hazirlanan gonderi")
        return
    if not OTOMATIK_URETIM:
        if not dry:
            yaz_json(DURUM, durum)
        print("havuzda paylasilacak gonderi yok")
        return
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
    plan = yukle_json(son_yol, {})
    a = plan["aday"]
    bugun = tr_now().date()
    if plan.get("havuz"):
        adi = "%s-%s" % (bugun.isoformat(), a["id"])
        os.makedirs(os.path.join(ROOT, "yayin", "gorsel"), exist_ok=True)
        shutil.copyfile(os.path.join(ROOT, a["havuz_gorsel"]), os.path.join(ROOT, "yayin", "gorsel", adi + ".jpg"))
        if os.environ.get("DRY") != "true":      # yayindan once depoya yazilir: ayni gonderi iki kez denenmez
            dosya = os.path.join(ROOT, a["havuz_dosya"])
            yaz_json(dosya, dict(yukle_json(dosya, {}), status="gonderiliyor"))
        son = {k: a[k] for k in ("id", "kat", "tur", "anahtar", "gorsel_ozeti", "caption", "havuz_dosya")}
        son.update(gorsel="yayin/gorsel/%s.jpg" % adi, video="")
        yaz_json(son_yol, son)
        print(son["caption"])
        return
    adi = "%s-%s-%s" % (bugun.isoformat(), a["kat"], re.sub(r"\W", "", a["id"]))
    os.makedirs(os.path.join(ROOT, "yayin", "gorsel"), exist_ok=True)
    yol = os.path.join(ROOT, "yayin", "gorsel", adi + ".jpg")
    video = None      # otomatik Reels kapali: Reels yalnizca kullanicinin gonderdigi sesle, elle hazirlanir
    caption = kart.ciz(a, yol, video=video)
    caption = a.get("caption") or caption
    # eski gorselleri temizle (dosya adindaki tarihe gore, 3 gunden eski)
    for f in glob.glob(os.path.join(ROOT, "yayin", "gorsel", "*.*")):
        t = tarih(os.path.basename(f))
        if t and (bugun - t).days > 3:
            os.remove(f)
    yaz_json(son_yol, {"id": a["id"], "kat": a["kat"], "tur": a["tur"], "anahtar": anahtar(a),
                       "gorsel": "yayin/gorsel/%s.jpg" % adi, "video": "yayin/gorsel/%s.mp4" % adi if video else "", "caption": caption})
    print(caption)


def video_adresi(yol):
    """Dogru dosya turuyle sunan site adresini bekler (yayina cikmasi birkac dakika surebilir)."""
    adres = "https://kamuhavuzu.github.io/" + yol
    for _ in range(60):
        try:
            with urllib.request.urlopen(urllib.request.Request(adres, method="HEAD"), timeout=20) as r:
                if r.status == 200 and r.headers.get_content_type() == "video/mp4":
                    return adres
        except Exception:
            pass
        time.sleep(10)
    return None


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
    pid, hata = None, None
    if son.get("video"):
        vurl = video_adresi(son["video"])
        if vurl:
            pid, hata = yayinla(url, son["caption"], vurl)
        if not pid:
            print("Reels olmadi, fotograf olarak deneniyor:", hata or "video adresi acilmadi")
            ntfy("⚠️ Reels yerine fotoğraf", str(hata or "video adresi açılmadı")[:300], 4, "warning")
    if not pid:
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
        if son.get("havuz_dosya"):
            kayit["gorsel_ozeti"] = son["gorsel_ozeti"]
            havuz_tasi(os.path.join(ROOT, son["havuz_dosya"]), "yayinlanan", status="yayinlandi",
                       published_at=simdi.isoformat(timespec="seconds"), instagram_post_id=pid,
                       gorsel_ozeti=son["gorsel_ozeti"])
        plan["son_tur"] = son["tur"]
        kayit["tur"] = son["tur"]
        if son["tur"] in ETKILESIM:
            plan["tanitim_no"] = plan.get("tanitim_no", 0) + 1
        bekle = random.randint(120, 200)
    else:
        bekle = 60
        if son.get("havuz_dosya"):
            havuz_tasi(os.path.join(ROOT, son["havuz_dosya"]), "hatali", status="hatali", hata=str(hata)[:500])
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
