#!/usr/bin/env python3
"""Watch ÖSYM for KPSS-2026/2 and extract validated position rows when table PDFs appear."""
from __future__ import annotations
import hashlib, json, re, sys, time, urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse
import fitz

HOME = "https://www.osym.gov.tr/"
ANNOUNCEMENTS = "https://osym.gov.tr/BasinDuyuru/Index"
ANNOUNCEMENT_URL = "https://osym.gov.tr/kpss-20262-bazi-kamu-kurum-ve-kuruluslarinin-kadro-ve-pozisyonlarina-yerlestirme-yapmak-icin-tercih-kilavuzu-ve-tablolar"
OUT = Path("tercih/data/kilavuz-2026-2.json")
UA = "Mozilla/5.0 (compatible; KamuHavuzu-KPSS-GuideBot/3.0)"
KEY = re.compile(r"KPSS\s*[-–]?\s*2026\s*/\s*2", re.I)
PDF = re.compile(r"\.pdf(?:[?#].*)?$", re.I)

# Coordinates validated against the existing ÖSYM 2025/2 table parser.
EDUCATION = {
    "ortaogretim": {"columns":{
        "institution":(102,307.2),"employment_type":(307.2,392.8),"title":(392.8,491.0),
        "city":(491.0,552.5),"district":(552.5,603.7),"organization":(603.7,635.0),
        "class":(635,657),"grade":(657,684),"quota":(684,704),"qualifications":(704,900)}},
    "onlisans": {"columns":{
        "institution":(102,277),"employment_type":(277,352),"title":(352,467),
        "city":(467,521),"district":(521,578),"organization":(578,606),
        "class":(606,625),"grade":(625,649),"quota":(649,666),"qualifications":(666,900)}},
    "lisans": {"columns":{
        "institution":(102,182.2),"employment_type":(182.2,251.8),"title":(251.8,310.4),
        "city":(310.4,363.9),"district":(363.9,422.6),"organization":(422.6,452.9),
        "class":(452.9,476.5),"grade":(476.5,495.7),"quota":(495.7,509.4),"qualifications":(509.4,900)}}
}

def get(url):
    last_error = None
    for attempt in range(1, 6):
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": UA,
                "Accept": "text/html,application/pdf,*/*",
                "Accept-Encoding": "identity",
                "Connection": "close",
                "Referer": ANNOUNCEMENT_URL
            })
            with urllib.request.urlopen(req, timeout=90) as r:
                body = r.read()
                if not body:
                    raise RuntimeError("ÖSYM boş yanıt döndürdü: " + url)
                return r.geturl(), body
        except Exception as exc:
            last_error = exc
            print(f"İndirme denemesi {attempt}/5 başarısız: {url}: {exc}", file=sys.stderr)
            if attempt < 5:
                time.sleep(attempt * 3)
    raise RuntimeError(f"ÖSYM kaynağı 5 denemede indirilemedi: {url}: {last_error}")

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

def infer_education(label, url, text):
    token=" ".join((label,url)).lower()
    token=token.replace("ı","i").replace("İ","i").replace("ö","o").replace("ü","u").replace("ş","s").replace("ğ","g").replace("ç","c")
    # Nitelik kodu, özel koşul ve genel bilgi PDF'lerini kadro tablosu sanma.
    if re.search(r"nitelik|ozel.?kosul|genel.?bilgi|mezun.?olunan",token):
        return None
    if re.search(r"tablo.?1",token) and re.search(r"orta.?ogretim",token):
        return "ortaogretim"
    if re.search(r"tablo.?2",token) and re.search(r"on.?lisans",token):
        return "onlisans"
    if re.search(r"tablo.?3",token) and re.search(r"lisans",token):
        return "lisans"
    # Fall back only to an explicit table heading, not generic mentions in guide text.
    body=text[:5000].lower().replace("ı","i").replace("ö","o").replace("ü","u").replace("ş","s").replace("ğ","g").replace("ç","c")
    if re.search(r"tablo\s*1.{0,80}orta.?ogretim",body):
        return "ortaogretim"
    if re.search(r"tablo\s*2.{0,80}on.?lisans",body):
        return "onlisans"
    if re.search(r"tablo\s*3.{0,80}lisans",body):
        return "lisans"
    return None

def parse_positions(data, education):
    columns=EDUCATION[education]["columns"]
    doc=fitz.open(stream=data,filetype="pdf")
    records=[]
    for page_no,page in enumerate(doc,1):
        words=page.get_text("words")
        codewords=[w for w in words if re.fullmatch(r"\d{9}",w[4]) and w[0]<60]
        for codeword in codewords:
            y=codeword[1]
            row=sorted([w for w in words if abs(w[1]-y)<1.5],key=lambda w:w[0])
            rec={"program_code":codeword[4]}
            for field,(left,right) in columns.items():
                rec[field]=" ".join(w[4] for w in row if left<=w[0]<right).strip()
            rec["qualification_codes"]=sorted(set(re.findall(r"(?<!\d)\d{3,4}(?!\d)",rec.pop("qualifications"))))
            if not rec["quota"].isdigit():
                dump=" | ".join(f"{w[0]:.1f}:{w[4]}" for w in row)
                raise RuntimeError(f"{education}: kontenjan okunamadı, kod={rec['program_code']} sayfa={page_no} y={y:.1f} satır={rec['quota']!r}; HAM SATIR: {dump}")
            rec["quota"]=int(rec["quota"])
            for field in ("institution","title","city"):
                if not rec[field]:
                    dump=" | ".join(f"{w[0]:.1f}:{w[4]}" for w in row)
                    raise RuntimeError(f"{education}: {field} alanı boş, kod={rec['program_code']} sayfa={page_no} y={y:.1f}; HAM SATIR: {dump}")
            if not rec["qualification_codes"]:
                raise RuntimeError(f"{education}: nitelik kodu bulunamadı, kod={rec['program_code']}")
            rec.update({"education":education,"period":"2026/2","source":"ÖSYM"})
            records.append(rec)
    codes=[r["program_code"] for r in records]
    if not records:
        raise RuntimeError(f"{education}: tercih satırı bulunamadı")
    if len(codes)!=len(set(codes)):
        raise RuntimeError(f"{education}: yinelenen tercih kodu bulundu")
    return records

def main():
    # Yalnızca yayımlanmış KPSS-2026/2 resmî duyuru sayfasını kaynak kabul et.
    page_url, page = get(ANNOUNCEMENT_URL)
    if not is_osym(page_url):
        raise RuntimeError("ÖSYM duyuru adresi resmî alan adından gelmiyor.")
    title = "KPSS-2026/2 Tercih Kılavuzu ve Tablolar"
    pdfs=[]
    for label,url in links(page_url,page):
        if PDF.search(url) and is_osym(url) and url not in [x["url"] for x in pdfs]:
            pdfs.append({"label":label or "ÖSYM PDF", "url":url})
    if not pdfs:
        print(f"Resmî KPSS-2026/2 duyurusu bulundu ancak henüz PDF bağlantısı yok: {page_url}")
        return 0

    docs=[]; support_docs=[]; records=[]; parse_errors=[]; parsed_levels=set()
    for item in pdfs:
        final_url,data=get(item["url"])
        if not data.startswith(b"%PDF"):
            raise RuntimeError("ÖSYM bağlantısı PDF döndürmedi: "+final_url)
        doc=fitz.open(stream=data,filetype="pdf")
        if not len(doc):
            raise RuntimeError("Boş PDF: "+final_url)
        extracted="\n".join(pg.get_text("text",sort=True) for pg in doc)
        codes=sorted(set(re.findall(r"(?<!\d)\d{9}(?!\d)",extracted)))
        item_education=infer_education(item["label"],final_url,extracted)
        document_entry = {
            "label":item["label"],"url":final_url,
            "sha256":hashlib.sha256(data).hexdigest(),"bytes":len(data),
            "pages":len(doc),"text_chars":len(extracted),
            "preference_code_count":len(codes),"education":item_education
        }
        # Arayüzde yalnızca güncel üç kadro tablosunu göster; ortak destek PDF'leri
        # doğrulama için metadata içinde ayrı tutulur.
        if item_education:
            docs.append(document_entry)
        else:
            support_docs.append(document_entry)
        if item_education:
            try:
                if len(codes)<3:
                    raise RuntimeError(f"{item_education}: tabloda yeterli tercih kodu bulunamadı: {final_url}")
                parsed=parse_positions(data,item_education)
                if item_education in parsed_levels:
                    raise RuntimeError(f"{item_education}: birden fazla tablo PDF'si bulundu; otomatik birleştirme yapılmadı")
                records.extend(parsed); parsed_levels.add(item_education)
            except Exception as exc:
                parse_errors.append(str(exc))

    if len(docs) != 3 or {d["education"] for d in docs} != {"ortaogretim","onlisans","lisans"}:
        parse_errors.append("KPSS-2026/2 için ortaöğretim, ön lisans ve lisans tablolarının üçü de tekil olarak bulunamadı.")
    if not any(d["preference_code_count"]>=3 for d in docs):
        parse_errors.append("PDF bağlantıları bulundu ancak tercih kodu içeren kadro tablosu tespit edilemedi.")
    counts={level:sum(1 for r in records if r["education"]==level) for level in parsed_levels}
    structured=len(parsed_levels)==3 and not parse_errors and len(records)>0
    result={
        "period":"2026/2","source":"ÖSYM resmî duyurusu ve bağlantılı PDF'ler",
        "announcement_title":title,"announcement_url":page_url,
        "detected_at_utc":datetime.now(timezone.utc).isoformat(),
        "validation":"official_pdf_and_preference_code_checks_passed",
        "structured_positions_ready":structured,
        "education_counts":counts,
        "record_count":len(records),
        "records":records,
        "parse_errors":parse_errors,
        "note":("Üç öğrenim düzeyinin kadro satırları ayrıştırıldı; yine de adayın tüm özel koşulları kılavuzdan doğrulanmalıdır."
                if structured else "PDF'ler arşivlendi ancak üç öğrenim düzeyinin tablo satırları eksiksiz doğrulanamadı. Otomatik uygunluk sonucu üretilmez."),
        "documents":docs,"supporting_documents":support_docs
    }
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"ÖSYM KPSS-2026/2: {len(docs)} PDF, {len(records)} ayrıştırılmış kadro. Yapılandırılmış veri hazır={structured}.")
    if parse_errors:
        print("Tablo ayrıştırma uyarıları: "+" | ".join(parse_errors),file=sys.stderr)
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print("KPSS kılavuz otomasyonu hata verdi:",repr(exc),file=sys.stderr)
        raise
