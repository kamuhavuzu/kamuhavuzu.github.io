import json, urllib.request, fitz
d = json.load(open("tercih/data/kilavuz-2026-2.json"))
for doc in d["documents"]:
    req = urllib.request.Request(doc["url"], headers={"User-Agent": "Mozilla/5.0 (compatible; KamuHavuzu-KPSS-GuideBot/3.0)", "Referer": d["announcement_url"]})
    data = urllib.request.urlopen(req, timeout=90).read()
    pdf = fitz.open(stream=data, filetype="pdf")
    print("=====", doc["education"], len(pdf), "sayfa", pdf[0].rect)
    for pn in (0, 1, len(pdf) - 1):
        pg = pdf[pn]
        print("--- sayfa", pn + 1, pg.rect)
        satir = {}
        for w in pg.get_text("words"):
            satir.setdefault(round(w[1] / 2) * 2, []).append(w)
        for y in sorted(satir)[:40 if pn == 0 else 14]:
            print(f"y={y}: " + " | ".join(f"{w[0]:.0f}-{w[2]:.0f}:{w[4]}" for w in sorted(satir[y], key=lambda w: w[0])))
        try:
            tb = pg.find_tables()
            print("find_tables:", len(tb.tables), [(t.bbox, t.row_count, t.col_count) for t in tb.tables][:3])
            if tb.tables:
                for r in tb.tables[0].extract()[:6]: print("  ROW", r)
        except Exception as e:
            print("find_tables hata", e)
