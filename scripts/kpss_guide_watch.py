#!/usr/bin/env python3
"""Watch official ÖSYM announcements for KPSS-2026/2 and archive linked PDFs."""
from __future__ import annotations
import hashlib, json, re, sys, urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse
import fitz

HOME = "https://www.osym.gov.tr/"
ANNOUNCEMENTS = "https://osym.gov.tr/BasinDuyuru/Index"
OUT = Path("tercih/data/kilavuz-2026-2.json")
UA = "Mozilla/5.0 (compatible; KamuHavuzu-KPSS-GuideBot/2.0)"
KEY = re.compile(r"KPSS\\s*[-–]?\\s*2026\\s*/\\s*2", re.I)
PDF = re.compile(r"\\.pdf(?:[?#].*)?$", re.I)

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/pdf,*/*"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.geturl(), r.read()

class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.href=None; self.buf=""; self.items=[]
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.href=dict(attrs).get("href"); self.buf=""
    def handle_data(self, data):
        if self.href is not None: self.buf += data + " "
    def handle_endtag(self, tag):
        if tag == "a" and self.href is not None:
            self.items.append((self.buf.strip(), self.href)); self.href=None; self.buf=""

def links(url, body):
    p=Links(); p.feed(body.decode("utf-8","replace"))
    return [(t, urljoin(url,h)) for t,h in p.items if h]

def is_osym(url):
    host=(urlparse(url).hostname or "").lower()
    return host == "osym.gov.tr" or host.endswith(".osym.gov.tr")

def main():
    found=[]
    for source in (HOME, ANNOUNCEMENTS):
        try:
            final, body=get(source)
            for title, url in links(final,body):
                if KEY.search(title) and is_osym(url):
                    found.append((title,url,final))
        except Exception as exc:
            print(f"Kaynak okunamadı: {source}: {exc}", file=sys.stderr)
    # Keep unique announcement URLs and prefer the most explicit KPSS placement title.
    unique={}
    for title,url,source in found:
        unique[url]=(title,url,source)
    if not unique:
        print("ÖSYM ana sayfası ve resmî duyurular tarandı; KPSS-2026/2 kılavuz duyurusu henüz bağlantılı duyuru olarak yayımlanmamış. Sonraki otomatik kontrolde tekrar denenecek.")
        return 0
    title, announcement, source = sorted(unique.values(), key=lambda x: ("tercih" not in x[0].lower(), -len(x[0])))[0]
    page_url, page=get(announcement)
    pdfs=[]
    for label,url in links(page_url,page):
        if PDF.search(url) and is_osym(url) and url not in [x["url"] for x in pdfs]:
            pdfs.append({"label":label or "ÖSYM PDF", "url":url})
    if not pdfs:
        print(f"Resmî KPSS-2026/2 duyurusu bulundu ancak henüz PDF bağlantısı yok: {page_url}")
        return 0
    docs=[]
    for item in pdfs:
        final_url,data=get(item["url"])
        if not data.startswith(b"%PDF"):
            raise RuntimeError("ÖSYM bağlantısı PDF döndürmedi: "+final_url)
        doc=fitz.open(stream=data,filetype="pdf")
        if not len(doc):
            raise RuntimeError("Boş PDF: "+final_url)
        text="\\n".join(pg.get_text("text",sort=True) for pg in doc)
        codes=sorted(set(re.findall(r"(?<!\\d)\\d{9}(?!\\d)",text)))
        docs.append({
            "label":item["label"],"url":final_url,
            "sha256":hashlib.sha256(data).hexdigest(),"bytes":len(data),
            "pages":len(doc),"text_chars":len(text),
            "preference_code_count":len(codes),
            "text_preview":text[:1200]
        })
    # A single combined PDF is valid too; never assume ÖSYM publishes exactly three files.
    total_codes=len(set().union(*(set(re.findall(r"(?<!\\d)\\d{9}(?!\\d)", (fitz.open(stream=get(x['url'])[1],filetype='pdf')[0].get_text() if False else ''))) for x in [])))
    if not any(x["preference_code_count"] >= 3 for x in docs):
        raise RuntimeError("PDF bulundu ancak hiçbir belgede en az üç adet 9 haneli tercih kodu doğrulanamadı; otomatik yayımlama durduruldu.")
    result={
        "period":"2026/2","source":"ÖSYM resmî duyurusu ve bağlantılı PDF'ler",
        "announcement_title":title,"announcement_url":page_url,
        "detected_at_utc":datetime.now(timezone.utc).isoformat(),
        "validation":"official_pdf_and_preference_code_checks_passed",
        "structured_positions_ready":False,
        "note":"PDF'ler bulundu ve arşivlendi. Kadro uygunluğu/tercih analizi için tablo satırları ayrıca yapılandırılmış ve doğrulanmış olmalıdır.",
        "documents":docs
    }
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"ÖSYM KPSS-2026/2 PDF'leri doğrulandı: {len(docs)} belge. Yapılandırılmış kadro satırları henüz oluşturulmadı.")
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print("KPSS kılavuz otomasyonu hata verdi:",repr(exc),file=sys.stderr)
        raise
