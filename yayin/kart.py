"""Gonderi gorseli (1080x1350) ve aciklama metni. Yalniz ilanda bulunan bilgiyi yazar."""
import base64, datetime, html, os

KOK = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(KOK)
AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]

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
    if kat == "duyuru":
        return a["caption"]
    if kat in ("bilgi", "tanitim"):
        giris = "📢 " + a["baslik"]
        govde = "\n".join("✅ " + s for s in a["maddeler"])
        soru = "💬 Aklınıza takılanı yorumlara yazın 👇"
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


BILGILER = [
    ("KPSS puan türünü karıştırma", ["Lisans kadroları genellikle P3 puanı ister", "Ön lisans kadroları P93 puanı ister", "Lise kadroları P94 puanı ister", "İlandaki puan türünü mutlaka kontrol et"]),
    ("Başvurunu göndermeden önce", ["Eğitim ve bölüm şartını kontrol et", "Yaş sınırını kontrol et", "İstenen belge ve sertifikaları hazırla", "Son başvuru günü ve saatini not al"]),
    ("Kariyer Kapısı'nda son kontrol", ["e-Devlet ile giriş yap", "Bilgi ve belgelerini güncelle", "Başvurunu tamamla", "Başvurularım ekranından durumu kontrol et"]),
    ("4/B sözleşmeli ilanında neye bakmalı?", ["KPSS puan türü ve taban puan", "Görev yapılacak il", "Sözlü veya uygulama sınavı olup olmadığı", "Başvurulabilecek pozisyon sayısı"]),
    ("Son günü beklemek neden riskli?", ["Eksik belge sonradan fark edilebilir", "Sistemde yoğunluk yaşanabilir", "Bazı ilanlar gün bitmeden, belirli saatte kapanır", "Mümkünse birkaç gün önce başvur"]),
    ("Güvenlik görevlisi ilanlarında dikkat", ["Özel güvenlik kimlik kartı şartı", "Silahlı veya silahsız ayrımı", "Boy, kilo ve yaş şartları", "Kartın geçerlilik süresi"]),
    ("İşçi alımına nereden başvurulur?", ["Çoğu kamu işçi ilanı İŞKUR'da yayımlanır", "İlandaki başvuru yerini kontrol et", "İkamet şartı olup olmadığına bak", "Kura veya sınav bilgisini takip et"]),
    ("KPSS puanın ne kadar geçerli?", ["B grubu puanları 2 yıl kullanılır", "İlan hangi yılın puanını istiyor, bak", "Puan türünün doğru olduğundan emin ol", "Sonuç belgeni hazır tut"]),
    ("Belediye ilanlarında dikkat", ["Başvurunun şahsen mi online mı olduğuna bak", "İstenen belgelerin aslını hazırla", "Yaş, boy ve ehliyet şartlarını oku", "Başvuru saatlerini not al"]),
    ("Sözlü sınava çağrılma nasıl olur?", ["Adaylar genellikle puana göre sıralanır", "Kadronun belirli katı kadar aday çağrılır", "Katsayı ilandan ilana değişir", "Sonuçları kurumun sitesinden takip et"]),
    ("Sahte ilanlara karşı dikkat", ["İlanı resmî kaynaktan doğrula", "Başvuru için para isteyenlere güvenme", "e-Devlet şifreni kimseyle paylaşma", "Adresin gov.tr ile bittiğini kontrol et"]),
    ("Başvurudan sonra ne yapmalı?", ["Başvuru çıktısını sakla", "Kurum duyurularını takip et", "Sınav yeri ve tarihini not al", "Evrak teslim süresini kaçırma"]),
]

ACIK = "#2fc9b2"


def _agac(x, y, h, c):
    w = h * .42
    return ('<path fill="%s" d="M%.0f %.0fL%.0f %.0fH%.0fL%.0f %.0fH%.0fL%.0f %.0fH%.0fL%.0f %.0fH%.0fL%.0f %.0fH%.0fZ"/>' % (
        c, x, y - h, x + w * .35, y - h * .62, x + w * .18, x + w * .5, y - h * .28, x + w * .28, x + w * .62, y,
        x - w * .62, x - w * .28, y - h * .28, x - w * .5, x - w * .18, y - h * .62, x - w * .35))


def tema_bul(a):
    m = (a.get("kurum", "") + " " + a.get("baslik", "")).replace("İ", "i").replace("I", "ı").lower()
    for tema, kelimeler in (("orman", ("orman", "tarım", "doğa koruma")), ("adalet", ("adalet", "mahkeme", "yargı", "danıştay", "sayıştay")),
                            ("hava", ("hava meydan", "havacılık", "dhmi")), ("saglik", ("sağlık", "hastane")),
                            ("teknoloji", ("siber", "bilişim", "teknoloji", "nükleer", "enerji")),
                            ("egitim", ("üniversite", "eğitim", "arşiv", "kütüphane"))):
        if any(k in m for k in kelimeler):
            return tema
    return "kurum"


def cizim(tema):
    """Sag ustteki konuya uygun cizim (gercek fotograf yerine)."""
    s = ('<svg width="1080" height="640" viewBox="0 0 1080 640"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">'
         '<stop offset="0" stop-color="#0f4039"/><stop offset=".55" stop-color="#599289"/><stop offset=".8" stop-color="#e3b978"/>'
         '</linearGradient></defs><rect width="1080" height="640" fill="url(#g)"/><circle cx="905" cy="300" r="66" fill="#ffe2a8" opacity=".85"/>')
    koyu, cam = "#08201d", "#ffd27a"
    if tema == "orman":
        s += '<path fill="#498279" d="M0 430L190 300L330 390L520 250L700 400L860 310L1080 430V640H0Z"/>'
        for c, y, h, n in (("#1c4e46", 520, 110, 30), ("#123c35", 580, 150, 22), ("#0a2c27", 660, 190, 18)):
            for i in range(n):
                s += _agac(i * 1080 / n + (i * 37) % 41 - 10, y + (i * 23) % 29 - 14, h * (.75 + (i * 13) % 9 / 22), c)
        return s + '</svg>'
    s += '<path fill="#2a655c" d="M0 500L240 410L430 480L650 390L880 490L1080 420V640H0Z"/>'
    pencere = lambda x0, y0, sut, sat, dx, dy: "".join(
        '<rect x="%d" y="%d" width="18" height="24" fill="%s" opacity=".85"/>' % (x0 + i * dx, y0 + j * dy, cam)
        for i in range(sut) for j in range(sat))
    if tema == "hava":
        s += ('<path fill="%s" d="M905 640L920 370H962L977 640ZM892 320H990L976 372H906ZM938 270h6v50h-6z"/>' % koyu
              + '<rect x="906" y="330" width="70" height="28" fill="%s"/>' % cam
              + '<path fill="#e0f6f2" d="M720 250l150-28 40-52 22 4-20 52 60-10 24-22 14 3-14 34 8 30-15 2-18-20-60 12 6 56-22 8-34-54-98 20q-42 2-43-35z"/>')
    elif tema == "adalet":
        s += ('<g stroke="%s" stroke-width="12" fill="none" stroke-linecap="round"><path d="M925 270V600M860 600H990M820 320H1030"/>'
              '<path d="M820 320L785 420M820 320L855 420M1030 320L995 420M1030 320L1065 420" stroke-width="5"/></g>'
              '<g fill="%s"><path d="M775 420h90q-8 40-45 40t-45-40zM985 420h90q-8 40-45 40t-45-40z"/><circle cx="925" cy="268" r="18"/></g>') % (koyu, koyu)
    elif tema == "saglik":
        s += ('<rect x="810" y="330" width="230" height="310" fill="%s"/>' % koyu + pencere(832, 440, 5, 4, 40, 48)
              + '<circle cx="925" cy="385" r="38" fill="#e0f6f2"/><path fill="#d94f5c" d="M915 362h20v13h13v20h-13v13h-20v-13h-13v-20h13z"/>')
    elif tema == "teknoloji":
        s += ('<path d="M925 220l105 40v90q-10 105-105 150-95-45-105-150v-90z" fill="%s" stroke="%s" stroke-width="6"/>'
              '<rect x="888" y="340" width="74" height="60" rx="8" fill="%s"/><path d="M902 340v-22a23 23 0 0146 0v22" fill="none" stroke="%s" stroke-width="10"/>'
              ) % (koyu, ACIK, cam, cam)
    elif tema == "egitim":
        s += '<rect x="790" y="300" width="270" height="340" fill="%s"/>' % koyu
        for j in range(5):
            x = 805
            for i in range(10):
                w, h = 14 + (i * 7 + j) % 11, 40 + (i * 5 + j * 3) % 17
                s += '<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (x, 370 + j * 66 - h, w, h, (cam, ACIK, "#ceeae5")[(i + j) % 3])
                x += w + 5
                if x > 1025:
                    break
    else:
        s += ('<path fill="%s" d="M770 370L915 270L1060 370ZM785 380h260v22H785zM780 570h270v70H780z"/>' % koyu
              + "".join('<rect x="%d" y="405" width="26" height="165" fill="%s"/>' % (805 + i * 46, koyu) for i in range(5))
              + '<circle cx="915" cy="338" r="16" fill="%s"/>' % cam)
    return s + '</svg>'


def _ikon(d):
    return ('<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            'stroke-linecap="round" stroke-linejoin="round">%s</svg>' % d)


KEP = _ikon('<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6"/>')
BEL = _ikon('<path d="M6 2h9l4 4v16H6zM9 14l2 2 4-4"/>')
TAK = _ikon('<path d="M3 5h18v16H3zM3 10h18M8 2v5M16 2v5"/>')
AG = _ikon('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c4 4 4 16 0 20M12 2c-4 4-4 16 0 20"/>')

CSS = """*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;background:#092723;color:#fff;font-family:P;position:relative}
.art{position:absolute;top:0;left:0}
.ort{position:absolute;top:0;left:0;right:0;height:645px;background:linear-gradient(90deg,#092723 18%,rgba(9,39,35,.78) 50%,rgba(9,39,35,0) 88%),linear-gradient(180deg,rgba(9,39,35,.35),rgba(9,39,35,0) 45%,#092723 98%)}
.et{position:absolute;top:52px;left:64px;border:2px solid #2aae9a;background:#0e3b34;border-radius:14px;padding:14px 24px;font:700 27px P}
.marka{position:absolute;top:40px;right:56px;display:flex;gap:18px;align-items:center;font:800 40px/1.08 P}.marka img{width:112px;height:112px;border-radius:24px;border:3px solid #fff}
.govde{position:absolute;top:185px;bottom:135px;left:64px;right:64px;display:flex;flex-direction:column;justify-content:space-between;gap:16px}
h1{font:800 76px/1.18 P;text-shadow:0 3px 14px rgba(0,0,0,.45);max-height:390px}
h1 small{display:block;font:800 .62em/1.25 P;color:#2fc9b2;margin-bottom:8px}h1 em{display:block;font-style:normal;color:#e9b04e}
.rz{align-self:flex-start;display:flex;align-items:center;gap:20px;border:3px solid #259685;border-radius:18px;background:#0e3c35;padding:0 28px;font:800 36px/86px P}
.rz b{background:#d9a13f;color:#092723;padding:0 26px;transform:skewX(-10deg);font-size:54px}
.kart{border-radius:24px;background:#f6f4ec;color:#092723;border:4px solid #29a492}
.liste{padding:22px 34px;list-style:none}.liste li{display:flex;gap:20px;align-items:center;font:700 33px/1.3 P;padding:13px 0;border-bottom:2px solid #d8e5e3}.liste li:last-child{border:0}
.liste i{font-style:normal;flex:none;width:52px;height:52px;border-radius:50%;background:#15584e;color:#fff;display:flex;align-items:center;justify-content:center;font:800 26px P}
.iki{display:grid;grid-template-columns:1fr 1fr;padding:22px 8px;border-color:#fff}.iki>div{padding:0 26px;font:500 30px/1.4 P;border-left:2px solid #c5d6d4}.iki>div:first-child{border:0}.iki b{display:block;font:800 28px P;margin:4px 0}.iki svg{color:#15584e}
.son{display:grid;grid-template-columns:1fr 1fr;overflow:hidden;border-color:#d9a13f}
.son>div{display:flex;gap:20px;align-items:center;padding:22px 28px;font:500 23px/1.35 P}.son>div+div{background:#e2f5f0}.son small{display:block;font:800 25px P;color:#b07a17}.son>div+div small{color:#1c7769}.son b{display:block;font:800 36px P}.son svg{flex:none;width:58px;height:58px;color:#b07a17}.son>div+div svg{color:#1c7769}
.kontrol{padding:18px 30px 22px}.kontrol h3{font:800 27px P;color:#15584e;margin-bottom:10px}.kontrol div{display:grid;grid-template-columns:1fr 1fr;gap:12px 24px}
.kontrol span{display:flex;gap:12px;align-items:center;font:700 25px/1.25 P}.kontrol i{font-style:normal;flex:none;width:36px;height:36px;border-radius:50%;background:#15584e;color:#fff;display:flex;align-items:center;justify-content:center;font:800 20px P}
.buyuk li{padding:26px 0;font-size:37px}.buyuk i{width:62px;height:62px;font-size:30px}
.ipucu{border-radius:20px;border:3px solid #d9a13f;background:#0e3c35;padding:20px 30px;font:500 28px/1.4 P}.ipucu b{display:block;font:800 30px P;color:#e9b04e}
.eylem{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.eylem div{border:2px solid #2aae9a;border-radius:16px;background:#0e3b34;text-align:center;font:700 27px/72px P}
.govde>*{flex-shrink:0}
.sik .iki{padding:14px 8px;font-size:26px}.sik .iki>div{font-size:26px}.sik .iki svg{display:none}.sik .son>div{padding:14px 24px}.sik .kontrol{padding:12px 30px 14px}.sik .liste li{padding:9px 0}
.ayak{position:absolute;left:0;right:0;bottom:0;height:120px;border-top:5px solid #2aae9a;background:#071e1b;display:flex;align-items:center;justify-content:space-between;padding:0 64px}
.ayak .s{display:flex;gap:18px;align-items:center;font:800 34px/1.15 P}.ayak img{width:74px;height:74px}.ayak small{display:block;font:500 21px P;color:#abdfd7}
.ayak .w{border:3px solid #2aae9a;border-radius:50px;padding:12px 26px;font:700 29px P;display:flex;gap:12px;align-items:center}.ayak .w svg{width:34px;height:34px}
"""

TEMALAR = [("#092723",)]


def _liste(maddeler, numarali=True):
    return "<ul class='kart liste'>%s</ul>" % "".join(
        "<li><i>%s</i>%s</li>" % (i if numarali else "✓", html.escape(s)) for i, s in enumerate(maddeler, 1))


def _alt(baslik1, deger, not1, baslik2, deger2, not2):
    return ("<div class='kart son'><div>%s<div><small>%s</small><b>%s</b>%s</div></div>"
            "<div>%s<div><small>%s</small><b>%s</b>%s</div></div></div>" % (TAK, baslik1, deger, not1, AG, baslik2, deger2, not2))


KONTROL = ["Özel şartları oku", "Puan ve mezuniyetini kontrol et", "Belgelerini hazırla", "Son günü bekleme"]
EYLEM = "<div class=eylem><div>📌 Kaydet</div><div>📤 Arkadaşına yolla</div><div>➕ Takip et</div></div>"


def _kontrol(baslik="BAŞVURMADAN ÖNCE", maddeler=KONTROL):
    return "<div class='kart kontrol'><h3>%s</h3><div>%s</div></div>" % (
        baslik, "".join("<span><i>✓</i>%s</span>" % m for m in maddeler))


def sayfa(a, tema=None):
    e = html.escape
    kat = a["kat"]
    logo = _uri(os.path.join(SITE, "1798460822609.png"), "image/png")
    if kat == "duyuru":
        etiket = "DUYURU"
        govde = "<h1>%s</h1>%s" % (e(buyuk_harf(a["baslik"])), _liste(a["maddeler"]))
    elif kat in ("bilgi", "tanitim"):
        etiket = "BİLGİ KÖŞESİ" if kat == "bilgi" else "KAMUHAVUZU"
        govde = "<h1>%s</h1>%s%s%s" % (e(buyuk_harf(a["baslik"])), _liste(a["maddeler"]).replace("kart liste", "kart liste buyuk"),
            "<div class=ipucu><b>UNUTMA</b>Kesin bilgi her zaman ilanın resmî metnindedir. Güncel ilanlar KamuHavuzu'nda.</div>", EYLEM)
    elif kat == "sonuc":
        etiket = "SONUÇ DUYURUSU"
        govde = "<h1><small>%s</small><em>SONUÇ</em>DUYURUSU YAYIMLANDI</h1>%s%s" % (
            e(buyuk_harf(a["kurum"])), _liste([a["baslik"]], False),
            _alt("NE YAPMALI?", "Sonucunu kontrol et", "Resmî duyuruyu oku", "RESMÎ KAYNAK", "Kurum duyurusu", "Bağlantı açıklamada"))
        govde += _kontrol("SONUÇTAN SONRA", ["İstenen belgeleri not al", "Teslim tarihini kontrol et", "Sınav yerini doğrula", "Duyuruları takip et"]) + EYLEM
    else:
        etiket = {"songun": "SON GÜNLER", "yakinda": "YAKINDA AÇILIYOR"}.get(kat, "KAMU PERSONELİ ALIMI")
        kadro = a.get("kadro")
        govde = "<h1><small>%s</small>%s</h1>" % (
            e(buyuk_harf(a["kurum"])), "<em>%s KİŞİLİK</em>PERSONEL ALIMI" % binli(kadro) if kadro else "<em>PERSONEL</em>ALIMI")
        govde += ("<div class='kart iki'><div>%s<b>Eğitim:</b>%s</div><div>%s<b>KPSS:</b>%s</div></div>" % (
            KEP, e(a.get("egitim") or "İlanda kontrol et"), BEL, e(a.get("kpss") or "İlanda kontrol et")))
        bas = a.get("basD")
        if kat == "yakinda" and bas:
            sol = ("BAŞVURU BAŞLIYOR:", tarih_yaz(bas), "Son gün: %s" % tarih_yaz(a.get("bitisD")))
        else:
            sol = ("SON BAŞVURU:", tarih_yaz(a.get("bitisD")), "Saati ilandan kontrol et")
        govde += _alt(*sol, "BAŞVURU / İLAN:", "Resmî kaynak", "Bağlantı açıklamada")
        govde += _kontrol() + EYLEM
    return ("<!doctype html><meta charset=utf-8><style>%s%s</style><div class=art>%s</div><div class=ort></div>"
            "<div class=et>%s</div><div class=marka><img src='%s'><div>KAMU<br>HAVUZU</div></div><div class=govde>%s</div>"
            "<div class=ayak><div class=s><img src='%s'><div>KamuHavuzu<small>Tüm kamu alımları tek havuzda.</small></div></div>"
            "<div class=w>%skamuhavuzu.github.io</div></div>" % (_fontlar(), CSS, cizim(tema_bul(a)), etiket, logo, govde, logo, AG))


def ciz(a, cikti, tema=None, video=None):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1080, "height": 1350})
        pg.set_content(sayfa(a))
        pg.evaluate("document.fonts.ready")
        # uzun kurum adi veya liste tasmasin
        pg.evaluate("""()=>{const h=document.querySelector('h1'),g=document.querySelector('.govde');let f=76;
          while((h.scrollHeight>390||h.scrollWidth>h.clientWidth)&&f>40){f-=2;h.style.fontSize=f+'px'}
          const tas=()=>g.scrollHeight>g.clientHeight+1;
          if(tas())g.classList.add('sik');
          while(tas()&&f>40){f-=2;h.style.fontSize=f+'px'}
          for(const s of ['.kontrol','.ipucu','.eylem']){const x=g.querySelector(s);if(tas()&&x)x.remove()}
          let z=1;while(tas()&&z>0.6){z-=0.03;g.style.zoom=z}}""")
        pg.screenshot(path=cikti, type="jpeg", quality=92)
        b.close()
    return aciklama(a)
