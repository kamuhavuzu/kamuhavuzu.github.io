"""Gonderi gorseli (1080x1350) ve aciklama metni. Yalniz ilanda bulunan bilgiyi yazar."""
import base64, datetime, glob, hashlib, html, os, subprocess, tempfile

KOK = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(KOK)
AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]

# Ilan disi etkilesim icerikleri: goruse dayali sorular ve genel hatirlatmalar (tarih/sayi iddiasi yok)
ANKETLER = [
    ("KPSS'de seni en çok hangisi zorluyor?", ["Matematik", "Türkçe paragraf", "Tarih", "Coğrafya"]),
    ("Kamuda çalışmak için önceliğin ne?", ["İş güvencesi", "Maaş", "Şehir", "Mesleğimi yapmak"]),
    ("Ders çalışırken en verimli saatin hangisi?", ["Sabah erken", "Öğle", "Akşam", "Gece"]),
    ("Atama için şehir değiştirir misin?", ["Her yere giderim", "Yakın şehirlere", "Büyükşehir olursa", "Kendi şehrim"]),
    ("İlanları en çok nereden takip ediyorsun?", ["Instagram", "Resmî siteler", "Arkadaş çevresi", "Haber siteleri"]),
]
BILGILER = [
    ("Başvurmadan önce 4 kontrol", ["Eğitim ve bölüm şartı", "KPSS puan türü ve taban", "Yaş ve özel şartlar", "Son başvuru günü ve saati"]),
    ("Belgelerin hazır mı?", ["Mezuniyet belgesi", "KPSS sonuç belgesi", "İlanın istediği sertifikalar", "Güncel fotoğraf"]),
    ("Sonuç açıklanınca ne yapmalı?", ["Sonucu resmî sayfadan doğrula", "Belge teslim tarihine bak", "Yedek listeyi takip et", "İtiraz süresini kontrol et"]),
]
TANITIMLAR = [
    ("Yeni ilanlardan haberin olsun", ["Siteyi aç", "Bildirim butonuna dokun", "Bildirimlere izin ver"]),
    ("Eğitim durumuna uygun ilanları gör", ["Siteyi aç", "Eğitim düzeyini seç", "Uygun ilanları incele"]),
    ("KamuHavuzu'nu ana ekranına ekle", ["Siteyi tarayıcıda aç", "Paylaş veya üç nokta menüsü", "Ana ekrana ekle"]),
    ("Favori ilanların ve takvimin", ["İlgilendiğin ilanı favorile", "Tarihleri takvimden izle", "Son günü kaçırma"]),
]
ETIKET = "#KPSS #osym #KamuHavuzu #MemurAlımı"      # Instagram siniri 5; besincisi konuya gore


def etiketler(a):
    return ETIKET + " " + (konu_etiketi(a).strip() or "#KamuPersonelAlımı")


def tarih_yaz(iso):
    try:
        d = datetime.date.fromisoformat(str(iso)[:10])
        return "%d %s %d" % (d.day, AY[d.month - 1], d.year)
    except ValueError:
        return ""


def buyuk_harf(s):
    return s.replace("i", "İ").replace("ı", "I").upper()


def binli(n):
    return "{:,}".format(n).replace(",", ".")


def konu_etiketi(a):
    m = (a.get("kurum", "") + " " + a.get("baslik", "")).replace("İ", "i").replace("I", "ı").lower()
    for anahtar, etiket in (("jandarma", "#jandarma"), ("sahil güvenlik", "#sahilguvenlik"), ("milli savunma", "#tsk"),
                            ("emniyet", "#polis"), ("polis", "#polis"), ("üniversite", "#universite"),
                            ("sağlık", "#saglikbakanligi"), ("belediye", "#belediye")):
        if anahtar in m:
            return etiket + " "
    return ""


def bilgiler(a):
    """(etiket, deger) listesi; bilinmeyen alan uydurulmaz."""
    out = []
    if a.get("kadro"):
        out.append(("Kadro", binli(a["kadro"])))
    out.append(("Eğitim", a.get("egitim") or "İlanda kontrol et"))
    out.append(("KPSS", a.get("kpss") or "İlanda kontrol et"))
    if a.get("baslangic") and a.get("kat") == "yakinda":
        out.append(("Başvuru başlar", tarih_yaz(a["basD"])))
    if a.get("bitisD"):
        out.append(("Son başvuru", tarih_yaz(a["bitisD"])))
    return out


KAPANIS = ("🔎 Güncel kamu personel ilanlarını, başvuru şartlarını ve son başvuru tarihlerini tek yerde incelemek için:\n\n"
           "🌐 kamuhavuzu.github.io\n\n"
           "📌 Gönderiyi kaydetmeyi ve kamu personeli olmak isteyen arkadaşlarınızla paylaşmayı unutmayın!")


def aciklama(a):
    kat = a["kat"]
    if kat == "anket":
        giris = "💭 " + a["baslik"]
        govde = "\n".join("%s) %s" % (h, s) for h, s in zip("ABCD", a["maddeler"]))
        soru = "💬 Cevabınızı yorumlara yazın 👇"
    elif kat in ("bilgi", "tanitim"):
        giris = "📢 " + a["baslik"]
        govde = "\n".join("✅ " + s for s in a["maddeler"])
        soru = "💬 Sizin eklemek istediğiniz bir şey var mı? Yorumlara yazın 👇"
    elif kat == "sonuc":
        giris = "📢 %s sonuç duyurusu yayımlandı!" % a["kurum"]
        govde = "%s\n\n🔗 Resmî duyuru: %s" % (a["baslik"], a["resmi"])
        soru = "💬 Sınava girdiniz mi? Yorumlara yazın 👇"
    else:
        ust = {"yakinda": "Başvurular yakında açılıyor, hazır olun!", "songun": "Son başvuru günü yaklaşıyor, kaçırmayın!",
               "buyuk": "Büyük alım fırsatını kaçırmayın!"}.get(kat, "Yeni ilan yayımlandı, bu fırsatı kaçırmayın!")
        giris = "📢 %s\n\n%s" % (ust, a["baslik"])
        govde = "\n".join(["🏛️ Kurum: " + a["kurum"]] + ["▪️ %s: %s" % x for x in bilgiler(a)]
                          + ["🔗 Resmî ilan / başvuru: " + a["resmi"]])
        soru = "Peki siz bu ilana başvuracak mısınız? 👇\n\n💬 Yorumlara yazın."
    return "\n\n".join([giris, govde, soru, KAPANIS, etiketler(a)])


def _uri(yol, mime):
    with open(yol, "rb") as f:
        return "data:%s;base64,%s" % (mime, base64.b64encode(f.read()).decode())


def _fontlar():
    css = []
    aralik = {"latin": "U+0000-00FF,U+0131,U+2000-206F",
              "latin-ext": "U+0100-0130,U+0132-02AF,U+1E00-1EFF,U+20A0-20CF"}
    for aile, ad, kalinlik in (("A", "anton", [400]), ("P", "poppins", [500, 700, 800])):
        for k in kalinlik:
            for alt, u in aralik.items():
                yol = os.path.join(KOK, "font", "%s-%s-%d-normal.woff2" % (ad, alt, k))
                css.append("@font-face{font-family:%s;font-weight:%d;src:url(%s);unicode-range:%s}"
                           % (aile, k, _uri(yol, "font/woff2"), u))
    return "".join(css)


CSS = """
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;font-family:P;background:var(--bg);color:var(--fg)}
.k{height:100%;padding:72px;display:flex;flex-direction:column}
.ust{display:flex;align-items:center;justify-content:space-between}
.marka{display:flex;align-items:center;gap:22px;font:800 38px P}
.marka img{width:96px;height:96px}
.rozet{background:var(--v);color:var(--vy);border-radius:60px;padding:14px 30px;font:800 28px P}
.orta{flex:1;display:flex;flex-direction:column;justify-content:center;gap:40px;min-height:0}
.kurum{font:800 40px/1.25 P;color:var(--v2)}
h1{font:400 108px/1.14 A;letter-spacing:.5px}
.dev{font:400 330px/1.05 A;color:var(--v2)}
.alt{font:800 52px P}
.kutu{background:var(--kb);color:var(--kf);border-radius:36px;padding:18px 44px}
.sat{display:flex;justify-content:space-between;align-items:center;gap:30px;padding:24px 0;border-bottom:2px solid rgba(10,26,61,.12);font:500 32px P}
.sat:last-child{border:0}
.sat b{font:800 36px/1.25 P;text-align:right}
.sik{display:flex;align-items:center;gap:28px;background:var(--kb);color:var(--kf);border-radius:28px;padding:30px 36px;font:700 40px P}
.sik i{font-style:normal;background:var(--v);color:var(--vy);min-width:72px;height:72px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 34px P}
.cta{font:700 32px P;text-align:center;border-top:3px solid var(--v);padding-top:34px}
"""

# (zemin, yazi, vurgu, vurgu ustu yazi, ikinci vurgu, kutu zemini, kutu yazisi)
TEMALAR = [
    ("#0a1a3d", "#ffffff", "#19d3c5", "#0a1a3d", "#19d3c5", "#ffffff", "#0a1a3d"),
    ("#eef6fb", "#0a1a3d", "#0a1a3d", "#ffffff", "#0b7f86", "#ffffff", "#0a1a3d"),
    ("#12306b", "#ffffff", "#ff4f8b", "#ffffff", "#7fe7dd", "#ffffff", "#0a1a3d"),
    ("#dff7f3", "#0a1a3d", "#12306b", "#ffffff", "#12306b", "#ffffff", "#0a1a3d"),
]


def sayfa(a, tema):
    e = html.escape
    kat = a["kat"]
    degisken = ":root{" + "".join("--%s:%s;" % p for p in zip(("bg", "fg", "v", "vy", "v2", "kb", "kf"), TEMALAR[tema])) + "}"
    rozet = {"yakinda": "YAKINDA AÇILIYOR", "songun": "SON GÜNLER", "sonuc": "SONUÇ", "buyuk": "BÜYÜK ALIM",
             "genel": "YENİ İLAN", "anket": "SEN NE DERSİN?", "bilgi": "KAYDET", "tanitim": "BİLİYOR MUSUN?"}[kat]
    if kat == "anket":
        orta = "<h1>%s</h1>" % e(buyuk_harf(a["baslik"])) + "".join(
            "<div class=sik><i>%s</i>%s</div>" % (h, e(s)) for h, s in zip("ABCD", a["maddeler"]))
        cta = "Cevabını yorumlara yaz"
    elif kat in ("bilgi", "tanitim"):
        orta = "<h1>%s</h1>" % e(buyuk_harf(a["baslik"])) + "".join(
            "<div class=sik><i>%d</i>%s</div>" % (i, e(s)) for i, s in enumerate(a["maddeler"], 1))
        cta = "Kaydet · Arkadaşına gönder"
    elif kat == "sonuc":
        orta = "<div class=kurum>%s</div><h1 style='font-size:170px'>SONUÇLAR<br>AÇIKLANDI</h1><div class=alt>%s</div>" % (
            e(a["kurum"]), e(a["baslik"]))
        cta = "Sınava giren arkadaşını etiketle"
    else:
        satirlar = [b for b in bilgiler(a) if b[0] != "Kadro" or not a.get("kadro")]
        if a.get("kadro"):
            bas = "<div><div class=dev>%s</div><div class=alt>KİŞİLİK ALIM</div></div>" % binli(a["kadro"])
        else:
            bas = "<h1>PERSONEL<br>ALIMI</h1>"
        orta = "<div class=kurum>%s</div>%s<div class=kutu>%s</div>" % (
            e(a["kurum"]), bas, "".join("<div class=sat>%s<b>%s</b></div>" % (e(k), e(v)) for k, v in satirlar))
        cta = "Kaydet · Başvuracak arkadaşına gönder"
    logo = _uri(os.path.join(SITE, "icon-512.png"), "image/png")
    return ("<!doctype html><meta charset=utf-8><style>%s%s%s</style><div class=k><div class=ust><div class=marka>"
            "<img src='%s'>KamuHavuzu</div><div class=rozet>%s</div></div><div class=orta>%s</div><div class=cta>%s</div></div>"
            % (_fontlar(), degisken, CSS, logo, rozet, orta, cta))


def ciz(a, cikti, tema=None, video=None):
    from playwright.sync_api import sync_playwright
    if tema is None:
        tema = int(hashlib.sha1(a["id"].encode()).hexdigest(), 16) % len(TEMALAR)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1080, "height": 1350})
        pg.set_content(sayfa(a, tema))
        pg.evaluate("document.fonts.ready")
        # uzun metinde icerik tasmasin: orta bolumu sigana kadar kucult
        pg.evaluate("""()=>{const o=document.querySelector('.orta');let z=1;
          while(o.scrollHeight>o.clientHeight+1&&z>0.55){z-=0.03;o.style.zoom=z}}""")
        pg.screenshot(path=cikti, type="jpeg", quality=92)
        if video:
            video_yap(pg, a, TEMALAR[tema][0], video)
        b.close()
    return aciklama(a)


def video_yap(pg, a, zemin, cikti, sure=9.0):
    """Kartin parcalari sirayla belirir; 1080x1920 Reels, ozgun fon muzigi."""
    n = pg.evaluate("""()=>{window.p=[...document.querySelectorAll('.orta>*'),document.querySelector('.cta')];
        window.p.forEach(e=>e.style.visibility='hidden');return window.p.length}""")
    with tempfile.TemporaryDirectory() as d:
        kareler = []
        for i in range(n + 1):
            if i:
                pg.evaluate("i=>window.p[i].style.visibility='visible'", i - 1)
            kareler.append(os.path.join(d, "%d.png" % i))
            pg.screenshot(path=kareler[-1])
        gecis, adim = 0.35, 0.6                  # parcalar ilk saniyelerde gelir, sonra okunur
        sureler = [adim + gecis] * n + [sure - adim * n]
        komut = ["ffmpeg", "-y", "-loglevel", "error"]
        for k, t in zip(kareler, sureler):
            komut += ["-loop", "1", "-framerate", "30", "-t", "%.2f" % t, "-i", k]
        muzikler = sorted(glob.glob(os.path.join(KOK, "muzik", "*.m4a")))
        komut += ["-i", muzikler[int(hashlib.sha1(a["id"].encode()).hexdigest()[8:16], 16) % len(muzikler)]]
        zincir, onceki = [], "0:v"
        for i in range(1, n + 1):
            zincir.append("[%s][%d:v]xfade=transition=fade:duration=%.2f:offset=%.2f[x%d]" % (onceki, i, gecis, adim * i, i))
            onceki = "x%d" % i
        zincir.append("[%s]pad=1080:1920:0:285:color=0x%s,format=yuv420p[v]" % (onceki, zemin[1:]))
        zincir.append("[%d:a]afade=t=out:st=%.2f:d=1.2[s]" % (n + 1, sure - 1.2))
        komut += ["-filter_complex", ";".join(zincir), "-map", "[v]", "-map", "[s]", "-t", str(sure), "-r", "30",
                  "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
                  "-ac", "2", "-movflags", "+faststart", cikti]
        subprocess.run(komut, check=True)
