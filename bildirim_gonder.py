# -*- coding: utf-8 -*-
# KH-fb91ce4cf50a-2026 (c) KamuHavuzu. Tum haklari saklidir.
"""KamuHavuzu bildirim gonderici (Web Push).

Kullanim: python bildirim_gonder.py sabah|aksam|test
- sabah : bugun/yarin son gunu olan ilanlar ozeti (sabah 09:00 TR)
- aksam : son ozetten beri eklenen yeni ilanlar ozeti (18:00 TR)
- test  : abone sayisi <= 5 ise deneme bildirimi
Gerekli ortam degiskenleri: PUSH_API, PUSH_TOKEN, VAPID_PRIVATE. Yoksa hicbir sey gondermez.
Kullaniciya gunde en fazla 2 bildirim gider (sabah + aksam).
"""
import json
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

TR = timezone(timedelta(hours=3))
DURUM = Path("bildirim_durum.json")
SITE = "https://kamuhavuzu.github.io/"
ADMIN = "mailto:kamuhavuzu@gmail.com"


def duzeyler(ilan):
    """Ilanin egitim duzeyleri: {'lise','onlisans','lisans'}; bos/bilinmiyorsa hepsi."""
    t = str(ilan.get("education_level") or "").lower()
    out = set()
    if "ortaöğretim" in t or "lise" in t or "ilköğretim" in t:
        out.add("lise")
    if "ön lisans" in t or "önlisans" in t:
        out.add("onlisans")
    if "lisans" in t.replace("ön lisans", "").replace("önlisans", "") or "yüksek" in t:
        out.add("lisans")
    return out or {"lise", "onlisans", "lisans"}


def acik(ilan):
    return not ilan.get("iptal") and ilan.get("durum") in ("aktif", "tarih_belirsiz")


def uygun(ilan, tercih):
    return tercih == "hepsi" or tercih in duzeyler(ilan)


def kisa(s, n=70):
    s = " ".join(str(s or "").split())
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def sabah_mesaj(ilanlar, tercih, bugun):
    yarin = bugun + timedelta(days=1)
    b = y = 0
    for i in ilanlar:
        if i.get("durum") != "aktif" or i.get("iptal") or not uygun(i, tercih):
            continue
        d = str(i.get("deadline") or "")[:10]
        if d == bugun.isoformat():
            b += 1
        elif d == yarin.isoformat():
            y += 1
    if not (b or y):
        return None
    parca = []
    if b:
        parca.append(f"bugün {b}")
    if y:
        parca.append(f"yarın {y}")
    return {"baslik": "⏰ Son günü yaklaşan ilanlar",
            "govde": "Başvurusu " + " ve ".join(parca) + " ilanda bitiyor. Kaçırma!",
            "url": SITE, "tag": "son-gun"}


def aksam_mesaj(yeniler, tercih):
    liste = [i for i in yeniler if uygun(i, tercih)]
    if not liste:
        return None
    n = len(liste)
    ornek = kisa(liste[0].get("title") or liste[0].get("institution"))
    govde = f"{n} yeni ilan eklendi. Örnek: {ornek}" if n > 1 else ornek
    return {"baslik": "🆕 Yeni kamu ilanları", "govde": govde, "url": SITE, "tag": "yeni-ilan"}


def api(yol, token, govde=None):
    base = os.environ["PUSH_API"].rstrip("/")
    req = urllib.request.Request(base + yol, data=json.dumps(govde).encode() if govde is not None else None,
                                 method="POST" if govde is not None else "GET",
                                 headers={"Authorization": "Bearer " + token, "Content-Type": "application/json", "User-Agent": "KamuHavuzu-Bildirim/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def gonder(sub, payload, vapid):
    from pywebpush import webpush
    webpush(subscription_info=sub, data=json.dumps(payload, ensure_ascii=False), vapid_private_key=vapid,
            vapid_claims={"sub": ADMIN}, ttl=43200)


def main(mod, gonder_fn=gonder, bugun=None):
    ilanlar = json.load(open("ilanlar.json", encoding="utf-8")).get("ilanlar", [])
    simdi = datetime.now(TR)
    bugun = bugun or simdi.date()
    durum = json.load(DURUM.open(encoding="utf-8")) if DURUM.exists() else {}
    tum_idler = sorted(str(i["id"]) for i in ilanlar)
    ilk = "bilinen" not in durum
    bilinen = set(durum.get("bilinen", []))
    yeniler = [i for i in ilanlar if acik(i) and str(i["id"]) not in bilinen]
    ayar = all(os.environ.get(k) for k in ("PUSH_API", "PUSH_TOKEN", "VAPID_PRIVATE"))

    if mod != "test" and durum.get("son", {}).get(mod) == bugun.isoformat():
        print(f"{mod}: bugun zaten gonderildi, atlandi")
        return 0
    if not ayar:
        print("Bildirim ayarlari (PUSH_API / PUSH_TOKEN / VAPID_PRIVATE) yok; gonderim yapilmadi.")
        if mod == "aksam" or ilk:
            durum["bilinen"] = tum_idler
            json.dump(durum, DURUM.open("w", encoding="utf-8"), ensure_ascii=False)
        return 0

    from_api = api("/liste", os.environ["PUSH_TOKEN"])
    aboneler = from_api.get("abone", [])
    print(f"Abone sayisi: {len(aboneler)} | mod: {mod}")
    if mod == "test" and len(aboneler) > 5:
        print("Test modu yalnizca <=5 abone varken calisir.")
        return 0
    if ilk and mod == "aksam":
        print("Ilk calisma: mevcut ilanlar kaydedildi, bildirim gonderilmedi.")
        durum["bilinen"] = tum_idler
        durum.setdefault("son", {})["aksam"] = bugun.isoformat()
        json.dump(durum, DURUM.open("w", encoding="utf-8"), ensure_ascii=False)
        return 0

    olu, gonderilen = [], 0
    for a in aboneler:
        tercih = a.get("duzey", "hepsi")
        if mod == "sabah" and a.get("son", True):
            mesaj = sabah_mesaj(ilanlar, tercih, bugun)
        elif mod == "aksam" and a.get("yeni", True):
            mesaj = aksam_mesaj(yeniler, tercih)
        elif mod == "test":
            mesaj = {"baslik": "🔔 KamuHavuzu bildirimleri çalışıyor", "govde": "Bu bir deneme bildirimidir.", "url": SITE, "tag": "test"}
        else:
            mesaj = None
        if not mesaj:
            continue
        try:
            gonder_fn(a["sub"], mesaj, os.environ["VAPID_PRIVATE"])
            gonderilen += 1
        except Exception as e:
            kod = getattr(getattr(e, "response", None), "status_code", None)
            if kod in (404, 410):
                olu.append(a["anahtar"])
            else:
                print("Gonderim hatasi:", type(e).__name__, str(kod or "")[:20])
    print(f"Gonderilen: {gonderilen} | gecersiz abonelik: {len(olu)}")
    if olu:
        api("/temizle", os.environ["PUSH_TOKEN"], {"anahtarlar": olu})
    if mod != "test":
        durum.setdefault("son", {})[mod] = bugun.isoformat()
        if mod == "aksam":
            durum["bilinen"] = tum_idler
        json.dump(durum, DURUM.open("w", encoding="utf-8"), ensure_ascii=False)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "aksam"))
