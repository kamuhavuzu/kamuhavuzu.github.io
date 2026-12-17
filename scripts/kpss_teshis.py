import json, urllib.request, fitz
d = json.load(open("tercih/data/kilavuz-2026-2.json"))
for doc in d["supporting_documents"]:
    if "Genel" in doc["label"]: continue
    req = urllib.request.Request(doc["url"], headers={"User-Agent": "Mozilla/5.0 (compatible; KamuHavuzu-KPSS-GuideBot/3.0)", "Referer": d["announcement_url"]})
    pdf = fitz.open(stream=urllib.request.urlopen(req, timeout=90).read(), filetype="pdf")
    print("=====", doc["label"], len(pdf), "sayfa")
    for pn in (0, 1, len(pdf) // 2):
        pg = pdf[pn]
        print("--- sayfa", pn + 1)
        try:
            tb = pg.find_tables()
            print("tablo sayisi", len(tb.tables))
            for r in (tb.tables[0].extract()[:7] if tb.tables else []): print("  ROW", [ (c or "")[:140] for c in r])
        except Exception as e:
            print("hata", e)
        print("METIN:", pg.get_text("text")[:700].replace("\n", " / "))
