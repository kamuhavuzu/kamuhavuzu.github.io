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

HEADER_MAP = {"kodu": "program_code", "sbb": "sbb_no", "kurum": "institution", "istihdam": "employment_type",
              "kadro": "title", "il": "city", "ilce": "district", "birim": "unit", "teskilat": "organization",
              "hizmet": "class", "derece": "grade", "adet": "quota"}

def _norm(v):
    v = str(v or "").replace("İ", "i").replace("I", "ı").lower()
    return re.sub(r"\s+", " ", v.replace("ı", "i").replace("ö", "o").replace("ü", "u").replace("ş", "s").replace("ğ", "g").replace("ç", "c")).strip()

def _clean(v):
    return re.sub(r"\s+", " ", str(v or "")).strip()

def extract_code_catalog(data):
    """Extract official four-digit code descriptions from ÖSYM supporting PDFs."""
    doc = fitz.open(stream=data, filetype="pdf")
    lines = []
    for page in doc:
        lines.extend(page.get_text("text", sort=True).splitlines())
    catalog = {}
    current = None
    parts = []
    def flush():
        if current and parts:
            description = _clean(" ".join(parts))
            if description:
                catalog[current] = description
    for line in lines:
        line = _clean(line)
        if not line:
            continue
        match = re.match(r"^(\d{4})(?:\s*[-–.)]\s*|\s+)(.+)$", line)
        code_only = re.fullmatch(r"(\d{4})", line)
        if match:
            flush()
            current = match.group(1)
            parts = [match.group(2)]
        elif code_only:
            flush()
            current = code_only.group(1)
            parts = []
        elif current and not re.fullmatch(r"(?:sayfa\s*)?\d+", line, re.I):
            parts.append(line)
    flush()
    return catalog

def _column_map(header):
    cols = {}
    nit = []
    for i, cell in enumerate(header):
        n = _norm(cell)
        if re.fullmatch(r"nit\s*\d+", n):
            nit.append(i); continue
        if n.startswith("osym"):
            cols[i] = "program_code"; continue
        for key, field in HEADER_MAP.items():
            if field != "program_code" and re.match(r"^" + key + r"\b", n):
                cols[i] = field; break
    return cols, nit

def parse_positions(data, education):
    """PyMuPDF find_tables ile başlık adlarına göre okur (sabit koordinat kullanmaz)."""
    doc = fitz.open(stream=data, filetype="pdf")
    records = []
    for page_no, page in enumerate(doc, 1):
        for table in page.find_tables().tables:
            rows = table.extract()
            cols = nit = None
            for row in rows:
                if cols is None:
                    if any(_norm(c).startswith("osym") for c in row if c):
                        cols, nit = _column_map(row)
                    continue
                code = _clean(row[0]) if row else ""
                if not re.fullmatch(r"\d{9}", code):
                    continue
                rec = {f: "" for f in ("sbb_no", "institution", "employment_type", "title", "city", "district", "unit", "organization", "class", "grade")}
                for i, field in cols.items():
                    if i < len(row):
                        rec[field] = _clean(row[i])
                rec["program_code"] = code
                q = rec.pop("quota", None)
                quota = next((_clean(row[i]) for i, f in cols.items() if f == "quota" and i < len(row)), "")
                if not quota.isdigit():
                    raise RuntimeError(f"{education}: kontenjan okunamadı, kod={code} sayfa={page_no} hücre={quota!r}")
                rec["quota"] = int(quota)
                rec["qualification_codes"] = sorted({c for c in (_clean(row[i]) for i in nit if i < len(row)) if re.fullmatch(r"\d{3,4}", c)})
                for field in ("institution", "title", "city"):
                    if not rec[field]:
                        raise RuntimeError(f"{education}: {field} alanı boş, kod={code} sayfa={page_no}")
                if rec["unit"] in ("-", "–"):
                    rec["unit"] = ""
                rec.update({"education": education, "period": "2026/2", "source": "ÖSYM"})
                records.append(rec)
    codes = [r["program_code"] for r in records]
    if not records:
        raise RuntimeError(f"{education}: tercih satırı bulunamadı")
    if len(codes) != len(set(codes)):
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

    docs=[]; support_docs=[]; records=[]; parse_errors=[]; parsed_levels=set(); catalogs={"programs":{},"qualifications":{},"special_conditions":{}}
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
        if not item_education:
            label_norm = _norm(item["label"])
            extracted_catalog = extract_code_catalog(data)
            if "mezun olunan" in label_norm:
                level = ("ortaogretim" if "ortaogretim" in label_norm else
                         "onlisans" if "on lisans" in label_norm or "onlisans" in label_norm else
                         "lisans" if "lisans" in label_norm else None)
                if level:
                    catalogs["programs"][level] = extracted_catalog
            elif "nitelik kodlari" in label_norm:
                level = ("ortaogretim" if "ortaogretim" in label_norm else
                         "onlisans" if "on lisans" in label_norm or "onlisans" in label_norm else
                         "lisans" if "lisans" in label_norm else None)
                if level:
                    catalogs["qualifications"][level] = extracted_catalog
            elif "ozel kosullar" in label_norm:
                catalogs["special_conditions"] = extracted_catalog
        if item_education:
            try:
                if len(codes)<3:
                    raise RuntimeError(f"{item_education}: tabloda yeterli tercih kodu bulunamadı: {final_url}")
                parsed=parse_positions(data,item_education)
                pdf_kodlari={c for c in codes if c.startswith({'ortaogretim':'1','onlisans':'2','lisans':'3'}[item_education]+'0')}
                if len(parsed)<len(pdf_kodlari)*0.98:
                    raise RuntimeError(f"{item_education}: ayrıştırılan satır ({len(parsed)}) PDF'deki tercih kodundan ({len(pdf_kodlari)}) az")
                if item_education in parsed_levels:
                    raise RuntimeError(f"{item_education}: birden fazla tablo PDF'si bulundu; otomatik birleştirme yapılmadı")
                records.extend(parsed); parsed_levels.add(item_education)
            except Exception as exc:
                parse_errors.append(str(exc))

    if len(docs) != 3 or {d["education"] for d in docs} != {"ortaogretim","onlisans","lisans"}:
        parse_errors.append("KPSS-2026/2 için ortaöğretim, ön lisans ve lisans tablolarının üçü de tekil olarak bulunamadı.")
    if not any(d["preference_code_count"]>=3 for d in docs):
        parse_errors.append("PDF bağlantıları bulundu ancak tercih kodu içeren kadro tablosu tespit edilemedi.")
    program_qualification_map={}
    for level, program_catalog in catalogs["programs"].items():
        program_codes=set(program_catalog)
        mapped={}
        for qualification_code, description in catalogs["qualifications"].get(level, {}).items():
            for program_code in set(re.findall(r"(?<!\d)\d{4}(?!\d)", description)) & program_codes:
                mapped.setdefault(program_code, []).append(qualification_code)
        if level == "ortaogretim":
            for program_code, program_name in program_catalog.items():
                label = re.sub(r"[^a-z0-9 ]", " ", _norm(re.split(r"\d", program_name, maxsplit=1)[0]))
                label = _clean(label)
                if len(label) < 8 and len(label.split()) < 2:
                    continue
                for qualification_code, description in catalogs["qualifications"].get(level, {}).items():
                    normalized_description = re.sub(r"[^a-z0-9 ]", " ", _norm(description))
                    if label and label in normalized_description:
                        mapped.setdefault(program_code, []).append(qualification_code)
        program_qualification_map[level]={k:sorted(set(v)) for k,v in mapped.items()}
    program_qualification_map={}
    for level, program_catalog in catalogs["programs"].items():
        program_codes=set(program_catalog)
        mapped={}
        for qualification_code, description in catalogs["qualifications"].get(level, {}).items():
            for program_code in set(re.findall(r"(?<!\d)\d{4}(?!\d)", description)) & program_codes:
                mapped.setdefault(program_code, []).append(qualification_code)
        program_qualification_map[level]={k:sorted(set(v)) for k,v in mapped.items()}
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
        "documents":docs,"supporting_documents":support_docs,"catalogs":catalogs,"program_qualification_map":program_qualification_map,"program_qualification_map":program_qualification_map,
        "catalog_counts":{"programs":{k:len(v) for k,v in catalogs["programs"].items()},"qualifications":{k:len(v) for k,v in catalogs["qualifications"].items()},"special_conditions":len(catalogs["special_conditions"]),"program_qualification_map":{k:len(v) for k,v in program_qualification_map.items()}}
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
