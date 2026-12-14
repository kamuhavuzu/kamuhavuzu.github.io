#!/usr/bin/env python3
"""Download official ÖSYM KPSS-2025/2 PDFs and inspect text extraction quality.
This is a diagnostic only: it never changes the live site's data.
"""
from pathlib import Path
import json, re, urllib.request
import fitz

OUT = Path("kpss-pdf-probe")
OUT.mkdir(exist_ok=True)
SOURCES = {
    "tercih_ortaogretim": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/tablo1_ort18122025.pdf",
    "tercih_onlisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/tablo2_onlisans18122025.pdf",
    "tercih_lisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/tablo3_lisans18122025.pdf",
    "sonuc_ortaogretim": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/minmaxort07012025.pdf",
    "sonuc_onlisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/minmaxonl07012026.pdf",
    "sonuc_lisans": "https://dokuman.osym.gov.tr/pdfdokuman/2025/KPSS/TERCIH2/minmaxlisans07012026.pdf",
}
report = {"period": "2025/2", "source": "ÖSYM", "files": {}}
for name, url in SOURCES.items():
    target = OUT / f"{name}.pdf"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 KamuHavuzu research bot"})
    with urllib.request.urlopen(req, timeout=60) as response:
        data = response.read()
    if not data.startswith(b"%PDF"):
        raise RuntimeError(f"{name}: indirilen dosya PDF değil")
    target.write_bytes(data)
    doc = fitz.open(target)
    pages = []
    for i, page in enumerate(doc):
        text = page.get_text("text", sort=True)
        pages.append({"page": i + 1, "text": text})
    all_text = "\n".join(p["text"] for p in pages)
    (OUT / f"{name}.txt").write_text(all_text, encoding="utf-8")
    report["files"][name] = {
        "url": url, "bytes": len(data), "pages": len(doc),
        "text_chars": len(all_text),
        "sample": all_text[:1800],
        "codes_found": len(re.findall(r"(?m)^\\s*\\d{8,12}\\s*$", all_text)),
    }
(OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(report, ensure_ascii=False, indent=2))
