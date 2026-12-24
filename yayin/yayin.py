#!/usr/bin/env python3
"""KamuHavuzu otomatik Instagram paylasimi.
Kullanim: yayin.py <slot: buyuk|yakinda|aksam> [--dry]
Ilan secer, studio.html ile gorsel uretir, Instagram'a yayinlar, ntfy ile haber verir."""
import json, os, re, sys, time, base64, datetime, urllib.request, urllib.parse, urllib.error, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DURUM = os.path.join(ROOT, "yayin", "durum.json")
REPO = os.environ.get("GITHUB_REPOSITORY", "kamuhavuzu/kamuhavuzu.github.io")
TOKEN = os.environ.get("IG_TOKEN", "")
IGID = os.environ.get("IG_USER_ID", "")
NTFY = os.environ.get("NTFY_TOPIC", "")
FB_PAGE_ID = os.environ.get("FB_PAGE_ID", "")
FB_PAGE_TOKEN = os.environ.get("FB_PAGE_ACCESS_TOKEN", "")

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

def sec(slot, havuz, bugun, yayinlanan):
    taze = [a for a in havuz if a["id"] not in yayinlanan]
    aktif = [a for a in taze if not a["sonuc"] and (a["bitisD"] is None or a["bitisD"] >= bugun)]

    def yayin_penceresi(a):
        # Normal akista en az 5 tam gun kalmis ilanlar.
        # 3-4 gun kaldiysa yalnizca buyuk kontenjanli veya onemli kurum ilanlari.
        # 0-2 gun kalan ilanlar normal akista feed’e alinmaz.
        if a["bitisD"] is None:
            return False
        kalan = (a["bitisD"] - bugun).days
        return kalan >= 5 or (3 <= kalan <= 4 and (a["kadro"] >= 100 or a["bakanlik"]))

    def buyuk():
        c = [a for a in aktif if a["kadro"] >= 100 and yayin_penceresi(a)]
        c.sort(key=lambda a: (-a["kadro"], a["bitisD"]))
        return dict(c[0], kat="buyuk") if c else None

    def songun():
        # 3-4 gun kalan onemli ilanlar; 0-2 gun kalanlar feed’de paylasilmaz.
        c = [a for a in aktif if a["bitisD"] is not None
             and 3 <= (a["bitisD"] - bugun).days <= 4
             and (a["kadro"] >= 100 or a["bakanlik"])]
        c.sort(key=lambda a: (a["bitisD"], -a["kadro"]))
        return dict(c[0], kat="songun") if c else None

    def yakinda():
        c = [a for a in aktif if a["basD"] and a["bitisD"]
             and a["basD"] < a["bitisD"]
             and 1 <= (a["basD"] - bugun).days <= 14
             and yayin_penceresi(a)
             and (a["kadro"] >= 20 or a["bakanlik"])]
        c.sort(key=lambda a: (a["basD"], -a["kadro"]))
        return dict(c[0], kat="yakinda") if c else None

    def sonuc():
        c = [a for a in taze if a["sonuc"] and "sonuç" in tr_lower(a["baslik"])
             and not re.search(r"belge|evrak|tercih", tr_lower(a["baslik"]))]
        c.sort(key=lambda a: -a["kadro"])
        return dict(c[0], kat="sonuc") if c else None

    def genel():
        c = [a for a in aktif if a["kadro"] >= 20 and yayin_penceresi(a)]
        c.sort(key=lambda a: -a["kadro"])
        return dict(c[0], kat="buyuk" if c and c[0]["kadro"] >= 100 else "genel") if c else None

    sira = {"buyuk": [buyuk, genel], "yakinda": [yakinda, songun, buyuk],
            "aksam": [sonuc, buyuk, songun, genel]}[slot]
    for f in sira:
        r = f()
        if r:
            return r
    return None


def onayli_fotograf(a):
    """Yalnizca yayin/fotograf_havuzu.json icinde onaylanmis yerel fotograflari kullanir."""
    havuz_yolu = os.path.join(ROOT, "yayin", "fotograf_havuzu.json")
    try:
        havuz = json.load(open(havuz_yolu, encoding="utf-8"))
    except (OSError, ValueError) as e:
        print("Onayli fotograf havuzu okunamadi; fotograf kullanilmiyor:", str(e)[:180])
        return None
    kategori = tr_lower(a.get("kat", ""))
    for item in havuz.get("photos", []):
        if kategori not in [tr_lower(x) for x in item.get("categories", [])]:
            continue
        goreli = item.get("file", "")
        tam = os.path.realpath(os.path.join(ROOT, "yayin", "fotograflar", goreli))
        kok = os.path.realpath(os.path.join(ROOT, "yayin", "fotograflar"))
        if not tam.startswith(kok + os.sep) or not os.path.isfile(tam):
            continue
        try:
            raw = open(tam, "rb").read()
        except OSError:
            continue
        uzanti = os.path.splitext(tam)[1].lower()
        mime = {".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".png":"image/png", ".webp":"image/webp"}.get(uzanti)
        if not mime or len(raw) > 4_000_000:
            continue
        if not all(item.get(k) for k in ("credit", "license", "source_url")):
            continue
        return {
            "data": "data:" + mime + ";base64," + base64.b64encode(raw).decode("ascii"),
            "credit": "Fotoğraf: " + item["credit"] + " / " + item["license"] + " — " + item["source_url"],
            "license": item["license"],
            "file": tam
        }
    print("Bu ilan kategorisi icin onaylanmis foto yok; fotograf eklenmeden tasarim uretiliyor.")
    return None


def render(a, cikti):
    from playwright.sync_api import sync_playwright
    aday = {k: v for k, v in a.items() if not k.endswith("D")}
    aday["bitis"] = a["bitis"]
    foto = onayli_fotograf(a)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 420, "height": 900})
        pg.route("**/api/**", lambda r: r.abort())
        pg.goto("file://" + os.path.join(ROOT, "yayin", "studio.html") + "?k=x")
        pg.wait_for_timeout(1500)
        if foto:
            pg.evaluate("(d)=>window.__setFoto(d)", foto["data"])
        pg.evaluate("Promise.all([document.fonts.load('100px Anton'),document.fonts.load('600 20px Poppins'),document.fonts.load('700 20px Poppins'),document.fonts.load('800 20px Poppins')])")
        if not pg.evaluate("document.fonts.check('100px Anton') && document.fonts.check('700 20px Poppins')"):
            raise RuntimeError("yazi tipleri yuklenemedi")
        pg.evaluate("a=>window.__sec(a)", aday)
        pg.wait_for_timeout(800)
        pg.evaluate("window.__ciz()")
        caption = pg.evaluate("document.getElementById('caption').value")
        data = pg.evaluate("document.getElementById('cv').toDataURL('image/jpeg',0.9)")
        b.close()
    open(cikti, "wb").write(base64.b64decode(data.split(",", 1)[1]))
    if foto:
        caption += "\n\n" + foto["credit"]
    else:
        print("Lisans kosullarini karsilayan foto bulunamadi; yapay/temsili fotograf eklenmedi.")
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

def facebook_sayfa_yayinla(img_url, caption):
    """Yalnizca Page ID ve Page Access Token tanimliysa Facebook sayfasina fotograf yollar."""
    if not FB_PAGE_ID or not FB_PAGE_TOKEN:
        print("Facebook sayfasi: FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN tanimli degil; atlandi.")
        return None, None
    r = http("https://graph.facebook.com/v23.0/%s/photos" % FB_PAGE_ID,
             {"url": img_url, "caption": caption, "access_token": FB_PAGE_TOKEN})
    if r.get("id"):
        return r["id"], None
    return None, str(r.get("error") or "Facebook API yaniti gecersiz")[:400]


def ntfy(baslik, mesaj, oncelik=3, tags="loudspeaker"):
    if not NTFY:
        return
    body = json.dumps({"topic": NTFY, "title": baslik, "message": mesaj, "priority": oncelik, "tags": tags.split(",")}).encode()
    try:
        urllib.request.urlopen(urllib.request.Request("https://ntfy.sh/", data=body, headers={"Content-Type": "application/json"}), timeout=30)
    except Exception as e:
        print("ntfy gonderilemedi:", e)

def main():
    son_yol = os.path.join(ROOT, "yayin", "son.json")
    if os.path.exists(son_yol):
        os.remove(son_yol)
    slot = sys.argv[1]
    dry = "--dry" in sys.argv
    bugun = tr_now().date()
    durum = json.load(open(DURUM)) if os.path.exists(DURUM) else {"yayinlanan": {}}
    yay = durum["yayinlanan"]
    for k in [k for k, v in yay.items() if (bugun - datetime.date.fromisoformat(v["tarih"])).days > 45]:
        del yay[k]
    a = sec(slot, adaylar(bugun), bugun, yay)
    if not a:
        print("uygun ilan yok")
        if not dry:
            ntfy("ℹ️ Otomatik paylaşım atlandı", "Bu saat için güvenle paylaşılabilecek ilan bulunamadı (%s)." % slot)
        return
    adi = "%s-%s-%s" % (bugun.isoformat(), slot, re.sub(r"\W", "", a["id"]))
    os.makedirs(os.path.join(ROOT, "yayin", "gorsel"), exist_ok=True)
    yol = os.path.join(ROOT, "yayin", "gorsel", adi + ".jpg")
    caption = render(a, yol)
    # eski gorselleri temizle (3 gunden eski)
    for f in glob.glob(os.path.join(ROOT, "yayin", "gorsel", "*.jpg")):
        if time.time() - os.path.getmtime(f) > 3 * 86400:
            os.remove(f)
    print("secilen:", a["kat"], a["kurum"], "|", a["baslik"], "| kadro", a["kadro"])
    print(caption)
    json.dump({"id": a["id"], "kat": a["kat"], "gorsel": "yayin/gorsel/%s.jpg" % adi, "caption": caption}, open(os.path.join(ROOT, "yayin", "son.json"), "w"), ensure_ascii=False)
    if dry:
        return
    # gorselin herkese acik adrese ulasmasini beklemek icin: workflow once commit/push yapar, sonra --yayinla ile devam eder
    print("HAZIR", adi)

def devam():
    """Gorsel push edildikten sonra: Instagram'a yayinla."""
    son = json.load(open(os.path.join(ROOT, "yayin", "son.json"), encoding="utf-8"))
    url = "https://raw.githubusercontent.com/%s/main/%s" % (REPO, son["gorsel"])
    for _ in range(12):
        try:
            if urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=20).status == 200:
                break
        except Exception:
            time.sleep(5)
    pid, hata = yayinla(url, son["caption"])
    durum = json.load(open(DURUM)) if os.path.exists(DURUM) else {"yayinlanan": {}}
    if pid:
        fb_pid, fb_hata = facebook_sayfa_yayinla(url, son["caption"])
        kayit = {"tarih": tr_now().date().isoformat(), "post": pid}
        if fb_pid:
            kayit["facebook_post"] = fb_pid
        durum["yayinlanan"][son["id"]] = kayit
        json.dump(durum, open(DURUM, "w"), indent=1)
        ntfy("✅ Paylaşıldı: " + son["kat"], son["caption"].split("\n")[0] + "\n\nInstagram'da yayında.", 3, "white_check_mark")
        if fb_hata:
            ntfy("⚠️ Facebook paylaşımı başarısız", fb_hata, 4, "warning")
        print("Instagram yayınlandı", pid)
        if fb_pid:
            print("Facebook sayfasında yayınlandı", fb_pid)
    else:
        ntfy("❌ Paylaşım başarısız", "Hata: %s\nToken süresi/izin sorunu olabilir." % hata, 5, "x")
        print("HATA", hata)
        sys.exit(1)

if __name__ == "__main__":
    if sys.argv[1] == "devam":
        devam()
    else:
        main()
