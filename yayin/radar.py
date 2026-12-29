"""Duyuru radari: haber akisinda yeni 'aciklandi' duyurularini yakalar, saat beklemeden paylasilacak aday uretir.
Paylasim sarti: resmi (.gov.tr) kaynak ya da en az iki ayri haber sitesi."""
import datetime, email.utils, re, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

TAZE_SAAT, GUNDE, ARA_DK, TEKRAR_GUN = 14, 3, 20, 10

# kod, ad, baslikta aranan desen, arama sorgusu, resmi adres
KONULAR = [
    ("jandarma-uzman", "Jandarma Uzman Erbaş", r"(?=.*jandarma)(?=.*uzman erbaş)", "jandarma uzman erbaş", "personeltemin.jandarma.gov.tr"),
    ("jandarma-astsubay", "Jandarma Subay / Astsubay", r"(?=.*jandarma)(?=.*(astsubay|subay))", "jandarma astsubay alımı", "personeltemin.jandarma.gov.tr"),
    ("sahil", "Sahil Güvenlik", r"(?=.*sahil güvenlik)(?!.*jandarma)", "sahil güvenlik personel temini", "www.sg.gov.tr"),
    ("msb", "MSB Personel Temini", r"(?=.*(msb|milli savunma|kara kuvvetleri|deniz kuvvetleri|hava kuvvetleri))(?=.*(erbaş|sözleşmeli er|subay|işçi|personel))", "MSB personel temini", "personeltemin.msb.gov.tr"),
    ("pomem", "POMEM", r"\bpomem\b", "POMEM", "www.pa.edu.tr"),
    ("pmyo", "PMYO", r"\bpmyo\b", "PMYO", "www.pa.edu.tr"),
    ("paem", "PAEM", r"\bpaem\b", "PAEM", "www.pa.edu.tr"),
    ("bekci", "Çarşı ve Mahalle Bekçisi Alımı", r"bekçi(lik)? alım", "bekçi alımı", "www.egm.gov.tr"),
    ("kpss", "KPSS", r"^(?=.*\bkpss\b)(?!.*(alım|personel|kadro))", "KPSS ÖSYM", "www.osym.gov.tr"),
    ("adalet", "Adalet Bakanlığı Alımı", r"(?=.*(adalet bakanlığı|\bcte\b))(?=.*(personel|infaz|zabıt|alım))", "Adalet Bakanlığı personel alımı", "www.adalet.gov.tr"),
    ("saglik", "Sağlık Bakanlığı Alımı", r"(?=.*sağlık bakanlığı)(?=.*(personel|işçi|sözleşmeli|alım))", "Sağlık Bakanlığı personel alımı", "yhgm.saglik.gov.tr"),
    ("meb", "MEB Öğretmen Alımı", r"(?=.*(\bmeb\b|milli eğitim))(?=.*(öğretmen (alım|atama)|milli eğitim akademisi))", "MEB öğretmen alımı", "www.meb.gov.tr"),
    ("aile", "Aile Bakanlığı Alımı", r"(?=.*aile (ve sosyal|bakanlığı))(?=.*(personel|alım))", "Aile Bakanlığı personel alımı", "www.aile.gov.tr"),
    ("diyanet", "Diyanet Alımı", r"(?=.*diyanet)(?=.*(personel|alım|imam|kur'an kursu))", "Diyanet personel alımı", "www.diyanet.gov.tr"),
    ("ogm", "Orman Genel Müdürlüğü Alımı", r"(?=.*(\bogm\b|orman genel))(?=.*(personel|işçi|alım|memur))", "OGM personel alımı", "www.ogm.gov.tr"),
]
# sirayla: ilk uyan olay turu
OLAYLAR = [
    ("sonuc", "sonuçları açıklandı", r"sonuç(ları)?\b.*(açıklandı|yayımlandı|yayınlandı|erişime açıldı|belli oldu)"),
    ("sinav", "sınav tarihleri açıklandı", r"(mülakat|sınav)( ve [a-zçğıöşü]+)? (tarih|yer|giriş|takvim)[^?]*(açıklandı|yayımlandı|yayınlandı|erişime açıldı|belli oldu)"),
    ("kilavuz", "kılavuzu yayımlandı", r"kılavuzu? (yayımlandı|yayınlandı)"),
    ("basvuru", "başvuruları başladı", r"başvuru(ları|lar)? (başladı|açıldı)"),
]
SORU = re.compile(r"\?|ne zaman|\b(mı|mi|mu|mü)\b|açıklanacak|bekleniyor|\bson dakika mı\b")
OLUMSUZ = re.compile(r"açıklanmadı|yayımlanmadı|yayınlanmadı|henüz|ertelendi|iddia|yalanla")
# daha once elle paylasilanlar: (konu, olay, son gecerli gun)
ELLE = [("jandarma-uzman", "sinav", datetime.date(2027, 1, 8))]


def kucuk(s):
    return (s or "").replace("I", "ı").replace("İ", "i").lower()


def haberler(sorgu):
    u = "https://news.google.com/rss/search?" + urllib.parse.urlencode(
        {"q": sorgu + " when:1d", "hl": "tr", "gl": "TR", "ceid": "TR:tr"})
    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=15) as r:
        kok = ET.fromstring(r.read())
    for i in kok.iter("item"):
        s = i.find("source")
        baslik = i.findtext("title") or ""
        if s is not None and s.text:
            baslik = baslik.rsplit(" - " + s.text, 1)[0]
        zaman = email.utils.parsedate_to_datetime(i.findtext("pubDate"))
        yield baslik, (urllib.parse.urlparse(s.get("url") or "").hostname or "") if s is not None else "", zaman


def netlestir(basliklar, olay):
    """Basliklarin cogunda gecen donem ve sonuc turunu duyuru metnine ekler."""
    yari = len(basliklar) / 2
    donem = [m.group(0) for b in basliklar for m in [re.search(r"20\d\d[/-]\d\b", b)] if m]
    metin = olay[1]
    if olay[0] == "sonuc" and sum(bool(re.search(r"yerleştirme|tercih|atama", b)) for b in basliklar) >= yari:
        metin = "yerleştirme " + metin
    if donem:
        metin = max(set(donem), key=donem.count).replace("-", "/") + " " + metin
    return olay if metin == olay[1] else (olay[0], metin, olay[2])


def zaten_paylasildi(kimlik, gonderiler, simdi):
    """gonderiler: Instagram'daki son gonderiler (elle paylasilanlar dahil). Ayni konu ve olay varsa True."""
    konu_kod, olay_kod, _ = kimlik[len("radar-"):].rsplit("-", 2)
    konu = next(k for k in KONULAR if k[0] == konu_kod)
    desen = r"\bkpss\b" if konu_kod == "kpss" else konu[2]
    olay = {"sonuc": r"sonuç|sonuc|yerleştirme", "sinav": r"sınav|mülakat", "kilavuz": r"kılavuz",
            "basvuru": r"başvuru"}[olay_kod]
    for g in gonderiler:
        zaman = datetime.datetime.strptime(g["timestamp"][:19], "%Y-%m-%dT%H:%M:%S")
        if (simdi - zaman).days >= TEKRAR_GUN:
            continue
        metin = kucuk(re.sub(r"#\S+", " ", g.get("caption") or ""))[:250].replace("\n", " ")
        if re.search(desen, metin) and re.search(olay, metin):
            return True
    return False


def bul(liste, simdi):
    """liste: [(baslik, site, zaman)]. Paylasim sartini saglayan (konu, olay) gruplari."""
    sinir = (simdi - datetime.timedelta(hours=3, minutes=0)).replace(tzinfo=datetime.timezone.utc)
    arti, eksi, basliklar = {}, {}, {}
    for baslik, site, zaman in liste:
        b = kucuk(baslik)
        if not site or not (datetime.timedelta(0) <= sinir - zaman <= datetime.timedelta(hours=TAZE_SAAT)):
            continue
        if any(int(y) < simdi.year for y in re.findall(r"\b20\d\d\b", b)):
            continue
        konu = [k for k in KONULAR if re.search(k[2], b)]
        if len(konu) != 1:
            continue
        if OLUMSUZ.search(b):
            eksi.setdefault(konu[0][0], set()).add(site)
            continue
        if SORU.search(b):
            continue
        olay = next((o for o in OLAYLAR if re.search(o[2], b)), None)
        if olay:
            arti.setdefault((konu[0], olay), set()).add(site.removeprefix("www."))
            basliklar.setdefault((konu[0], olay), []).append(b)
    out = []
    for (konu, olay), siteler in arti.items():
        resmi = any(s.endswith(".gov.tr") for s in siteler)
        if resmi or (len(siteler) >= 2 and len(siteler) > len(eksi.get(konu[0], ()))):
            ek = netlestir(basliklar[(konu, olay)], olay)
            if konu[0] == "kpss" and ek == olay:       # hangi KPSS oldugu belli degilse paylasma
                continue
            out.append((konu, ek, sorted(siteler), resmi))
    out.sort(key=lambda x: (not x[3], -len(x[2])))
    return out


def aday(simdi, durum, dry=False, liste=None):
    """Simdi paylasilacak duyuru ya da None."""
    bugun = simdi.date()
    yay = durum.get("yayinlanan", {})
    bugunku = sum(1 for v in yay.values() if v.get("tur") == "radar" and v.get("tarih") == bugun.isoformat())
    son = durum.get("plan", {}).get("radar_son")
    if not dry:
        if not (9 <= simdi.hour < 22) or bugunku >= GUNDE:
            return None
        if son and simdi - datetime.datetime.fromisoformat(son) < datetime.timedelta(minutes=ARA_DK):
            return None
    if liste is None:
        liste, hata = [], 0
        for k in KONULAR:
            try:
                time.sleep(2)                          # haber akisi art arda istekte 429 veriyor
                liste += list(haberler(k[3]))
            except Exception as e:
                hata += 1
                print("radar: akis okunamadi:", k[0], e)
        print("radar: %d haber, %d hata" % (len(liste), hata))
    for konu, olay, siteler, resmi in bul(liste, simdi):
        on = "radar-%s-%s-" % (konu[0], olay[0])
        print("radar bulgu:", konu[0], olay[0], siteler)
        if any(k.startswith(on) and (bugun - datetime.date.fromisoformat(v["tarih"])).days < TEKRAR_GUN for k, v in yay.items()):
            continue
        if any(konu[0] == a and olay[0] == b and bugun <= c for a, b, c in ELLE):
            continue
        baslik = "%s %s" % (konu[1], olay[1])
        kaynak = "Resmî duyuru" if resmi else "%d haber kaynağı" % len(siteler)
        giris = "Resmî duyuruya göre" if resmi else "Haberlere göre"
        caption = ("📢 %s!\n\n%s %s. Ayrıntıları ve kendi durumunu resmî siteden kontrol et:\n🔗 %s\n\n"
                   "💬 Bu alımı takip ediyor musun? Yorumlara yaz.\n\n🌐 kamuhavuzu.github.io\n\n"
                   "📌 Kaydet, arkadaşınla paylaş.\n\n#KPSS #osym #KamuHavuzu #MemurAlımı #Duyuru"
                   % (baslik, giris, baslik, konu[4]))
        return {"id": on + bugun.strftime("%Y%m%d"), "kat": "duyuru", "tur": "radar", "kurum": konu[1], "baslik": baslik,
                "kadro": 0, "resmi": "https://" + konu[4], "caption": caption,
                "maddeler": [kaynak + ": " + bugun.strftime("%d.%m.%Y"), "Ayrıntılar resmî sitede", konu[4], "Kendi bilgilerini kontrol et"]}
    return None
