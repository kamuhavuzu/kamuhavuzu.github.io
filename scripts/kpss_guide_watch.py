#!/usr/bin/env python3
"""Watch ÖSYM for the KPSS-2026/2 placement guide and archive validated official PDFs."""
from __future__ import annotations
import hashlib, json, re, sys, urllib.request
from html.parser import HTMLParser
from pathlib import Path
import fitz

HOME = "https://www.osym.gov.tr/"
OUT = Path("tercih/data/kilavuz-2026-2.json")
UA = "Mozilla/5.0 (compatible; KamuHavuzu-KPSS-GuideBot/1.0)"
KEY = re.compile(r"KPSS\s*[-–]?\s*2026\s*/\s*2", re.I)
PDF = re.compile(r"\.pdf(?:\?|$)", re.I)

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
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

def absolute(base, href):
    from urllib.parse import urljoin
    return urljoin(base, href)

try:
    home_url, raw = get(HOME)
    p=Links(); p.feed(raw.decode("utf-8","replace"))
    candidates=[(t,absolute(home_url,h)) for t,h in p.items if KEY.search(t)]
    if not candidates:
        print("KPSS-2026/2 ÖSYM duyurusu henüz ana sayfada bulunamadı; sonraki zamanlanmış kontrolde yeniden denenecek.")
        sys.exit(0)
    title, announcement = candidates[0]
    page_url, page = get(announcement)
    q=Links(); q.feed(page.decode("utf-8","replace"))
    pdfs=[]
    for label, href in q.items:
        url=absolute(page_url,href)
        if PDF.search(url) and "osym.gov.tr" in url.lower():
            if url not in [x["url"] for x in pdfs]:
                pdfs.append({"label":label,"url":url})
    if not pdfs:
        print("KPSS-2026/2 duyurusu bulundu ancak kılavuz PDF bağlantıları henüz yayımlanmamış.")
        sys.exit(0)

    docs=[]
    for item in pdfs:
        final_url, data=get(item["url"])
        if not data.startswith(b"%PDF"):
            raise RuntimeError("ÖSYM bağlantısı PDF döndürmedi: "+final_url)
        doc=fitz.open(stream=data,filetype="pdf")
        txt="\n".join(pg.get_text("text",sort=True) for pg in doc)
        codes=re.findall(r"(?<!\d)\d{9}(?!\d)",txt)
        quals=re.findall(r"(?<!\d)\d{3,4}(?!\d)",txt)
        if len(codes) < 3:
            raise RuntimeError(f"PDF doğrulaması başarısız: {final_url}; 9 haneli tercih kodu sayısı={len(codes)}")
        docs.append({
            "label":item["label"],"url":final_url,"sha256":hashlib.sha256(data).hexdigest(),
            "bytes":len(data),"pages":len(doc),"program_code_count":len(set(codes)),
            "qualification_code_token_count":len(quals),"text":txt
        })
    if len(docs)<3:
        raise RuntimeError(f"Yalnızca {len(docs)} doğrulanabilir PDF bulundu; üç öğrenim düzeyi doğrulanmadan yayımlanmayacak.")
    result={
        "period":"2026/2","source":"ÖSYM resmî duyurusu ve kılavuz PDF'leri",
        "announcement_title":title,"announcement_url":page_url,
        "detected_at_utc":__import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(),
        "validation":"pdf_and_preference_code_checks_passed",
        "documents":docs
    }
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"ÖSYM KPSS-2026/2 kılavuzu bulundu ve doğrulandı: {len(docs)} PDF, toplam {sum(x['program_code_count'] for x in docs)} benzersiz kod kaydı. Arşiv: {OUT}")
except Exception as e:
    print("KPSS kılavuz otomasyonu hata verdi:",repr(e),file=sys.stderr)
    raise
