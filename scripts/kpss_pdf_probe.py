#!/usr/bin/env python3
"""Download official ÖSYM KPSS-2025/2 PDFs and build validated position-level data."""
from pathlib import Path
import json, re, time, urllib.error, urllib.request
import fitz

OUT = Path("kpss-pdf-probe")
OUT.mkdir(exist_ok=True)
DATA_OUT = Path("tercih/data/2025-2.json")
SOURCES = {
    "tercih_ortaogretim": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/tablo1_ort18122025.pdf",
    "tercih_onlisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/tablo2_onlisans18122025.pdf",
    "tercih_lisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/tablo3_lisans18122025.pdf",
    "sonuc_ortaogretim": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/minmaxort07012025.pdf",
    "sonuc_onlisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/minmaxonl07012026.pdf",
    "sonuc_lisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/minmaxlisans07012026.pdf",
}
EDUCATION = {
    "ortaogretim": {"table":"tercih_ortaogretim","result":"sonuc_ortaogretim","columns":{
        "institution":(102,307.2),"employment_type":(307.2,392.8),"title":(392.8,491.0),
        "city":(491.0,552.5),"district":(552.5,603.7),"organization":(603.7,635.0),
        "class":(635,657),"grade":(657,684),"quota":(684,704),"qualifications":(704,900)}},
    "onlisans": {"table":"tercih_onlisans","result":"sonuc_onlisans","columns":{
        "institution":(102,277),"employment_type":(277,352),"title":(352,467),
        "city":(467,521),"district":(521,578),"organization":(578,606),
        "class":(606,625),"grade":(625,649),"quota":(649,666),"qualifications":(666,900)}},
    "lisans": {"table":"tercih_lisans","result":"sonuc_lisans","columns":{
        "institution":(102,182.2),"employment_type":(182.2,251.8),"title":(251.8,310.4),
        "city":(310.4,363.9),"district":(363.9,422.6),"organization":(422.6,452.9),
        "class":(452.9,476.5),"grade":(476.5,495.7),"quota":(495.7,509.4),"qualifications":(509.4,900)}},
}
report={"period":"2025/2","source":"ÖSYM","files":{}}
for name,url in SOURCES.items():
    target=OUT/f"{name}.pdf"
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 KamuHavuzu"})
    last_error=None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req,timeout=90) as response:
                data=response.read()
            if not data.startswith(b"%PDF"):
                raise RuntimeError(f"{name}: not a PDF")
            break
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error=exc
            if attempt == 4:
                raise RuntimeError(f"{name}: PDF download failed after 5 attempts: {last_error}") from exc
            wait=min(2 ** attempt, 16)
            print(f"{name}: temporary download error; retry {attempt + 1}/4 in {wait}s: {exc}", flush=True)
            time.sleep(wait)
    target.write_bytes(data)
    doc=fitz.open(target)
    text="\n".join(page.get_text("text",sort=True) for page in doc)
    (OUT/f"{name}.txt").write_text(text,encoding="utf-8")
    report["files"][name]={"url":url,"bytes":len(data),"pages":len(doc),"text_chars":len(text)}

def parse_preferences(pdf_path,columns):
    records=[]
    for page in fitz.open(pdf_path):
        words=page.get_text("words")
        for codeword in [w for w in words if re.fullmatch(r"\d{9}",w[4]) and w[0]<60]:
            y=codeword[1]
            row=sorted([w for w in words if abs(w[1]-y)<1.5],key=lambda w:w[0])
            rec={"program_code":codeword[4]}
            for field,(left,right) in columns.items():
                rec[field]=" ".join(w[4] for w in row if left<=w[0]<right).strip()
            rec["qualification_codes"]=[x for x in rec.pop("qualifications").split() if x.isdigit()]
            if not rec["quota"].isdigit(): raise RuntimeError(f"Quota parse failed: {rec['program_code']} {rec['quota']!r}")
            rec["quota"]=int(rec["quota"])
            records.append(rec)
    return records

def parse_results(path):
    out={}
    pattern=re.compile(r"^\s*(\d{9})\s+(.*?)\s{2,}(.+?)\s{2,}(\d+)\s+(\d+)\s+(\d+)\s+([\d,]+)\s+([\d,]+)\s*$")
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        m=pattern.match(line)
        if m:
            code,program,title,quota,placed,vacant,minimum,maximum=m.groups()
            out[code]={"result_program":program.strip(),"result_title":title.strip(),
                "placed":int(placed),"vacant":int(vacant),
                "min_score":float(minimum.replace(",",".")),
                "max_score":float(maximum.replace(",","."))}
    return out

all_records=[]
counts={}
title_mismatches=[]
for education,cfg in EDUCATION.items():
    prefs=parse_preferences(OUT/f"{cfg['table']}.pdf",cfg["columns"])
    results=parse_results(OUT/f"{cfg['result']}.txt")
    codes=[r["program_code"] for r in prefs]
    if len(codes)!=len(set(codes)): raise RuntimeError(f"{education}: duplicate preference codes")
    missing=sorted(set(codes)-set(results))
    if missing or len(results)!=len(prefs):
        raise RuntimeError(f"{education}: results mismatch, missing={missing[:10]}, counts={len(prefs)}/{len(results)}")
    for rec in prefs:
        rec.update(results[rec["program_code"]])
        # Yerleştirme sonuç PDF'sindeki kurum/il alanı tam metindir.
        # Tercih tablosunda uzun kurum adları satır kayması nedeniyle kırpılabildiğinden
        # kurum ve il bilgisini aynı ÖSYM koduna bağlı sonuç kaydından doğrula.
        program_parts = [part.strip() for part in rec["result_program"].split(" / ")]
        if len(program_parts) != 3 or not all(program_parts):
            raise RuntimeError(f"Result institution/location parse failed: {rec['program_code']} {rec['result_program']!r}")
        rec["institution"] = program_parts[0]
        rec["city"] = program_parts[1]
        rec["result_district"] = program_parts[2]
        rec.update({"education":education,"period":"2025/2","source":"ÖSYM"})
        if not rec["qualification_codes"]: raise RuntimeError(f"No qualification codes: {rec['program_code']}")
        if not rec["title"] or not rec["result_title"]: raise RuntimeError(f"Missing title: {rec['program_code']}")
        if " ".join(rec["title"].upper().split()) != " ".join(rec["result_title"].upper().split()):
            # ÖSYM tercih tablosu bazı kadro unvanlarını kısaltılmış gösterir.
            # Aynı ÖSYM kodunun yerleştirme sonuçlarındaki unvanı tam başlık olarak kullanılır.
            title_mismatches.append({"program_code":rec["program_code"],"preference_title":rec["title"],"result_title":rec["result_title"]})
            rec["preference_title"] = rec["title"]
            rec["title"] = rec["result_title"]
        all_records.append(rec)
    counts[education]=len(prefs)

if len({r["program_code"] for r in all_records})!=len(all_records):
    raise RuntimeError("Duplicate program codes across education levels")
output={"period":"2025/2","source":"ÖSYM resmi tercih tabloları ve yerleştirme sonuçları",
    "source_urls":SOURCES,"counts":counts,"record_count":len(all_records),"title_mismatches":title_mismatches,"records":all_records}
DATA_OUT.parent.mkdir(parents=True,exist_ok=True)
DATA_OUT.write_text(json.dumps(output,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
report.update({"counts":counts,"record_count":len(all_records),"title_alias_count":len(title_mismatches),"title_aliases":title_mismatches,"validation":"passed"})
(OUT/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(report,ensure_ascii=False,indent=2))
