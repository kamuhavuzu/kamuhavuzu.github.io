import json
from pathlib import Path

d = json.loads(Path("tercih/data/kilavuz-2026-2.json").read_text(encoding="utf-8"))
expected = {"ortaogretim": (184, 568), "onlisans": (656, 1030), "lisans": (982, 2180)}
assert d.get("period") == "2026/2"
assert d.get("structured_positions_ready") is True
assert d.get("record_count") == len(d.get("records", [])) == 1822
for level, (count, quota) in expected.items():
    rows = [r for r in d["records"] if r.get("education") == level]
    assert len(rows) == count, (level, len(rows), count)
    assert sum(int(r["quota"]) for r in rows) == quota
    assert len({r["program_code"] for r in rows}) == len(rows)
    assert all(r.get("qualification_codes") for r in rows)
    assert d["catalogs"]["programs"][level], "missing program catalog: " + level
    assert d["catalogs"]["qualifications"][level], "missing qualification catalog: " + level
    assert d["program_qualification_map"][level], "missing program-to-qualification map: " + level
assert d["catalogs"]["special_conditions"]
# The official supporting PDF can revise a few mappings between runs; retain a strict floor without failing on a one-code change.
assert len(d["program_qualification_map"]["ortaogretim"]) >= 90
assert len(d["program_qualification_map"]["onlisans"]) >= 800
assert len(d["program_qualification_map"]["lisans"]) >= 1100
print("Official 2026/2 KPSS tables and all three candidate catalogs passed.")
