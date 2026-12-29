"""올리기 전에 확인한다: 키가 새지 않는지, 페이지마다 제목과 설명이 다른지, 끊긴 링크가 없는지.

실행: python scripts/build.py && python scripts/check.py
"""
import json
import pathlib
import re
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
bad = []

for f in ROOT.rglob("*"):
    if f.is_file() and ".git/" not in f.as_posix() and f.suffix not in (".png",) and f.name != ".env":
        if re.search(r"grk_[A-Za-z0-9]{6,}", f.read_text(encoding="utf-8", errors="ignore")):
            bad.append(f"API 키처럼 보이는 글자가 있어요: {f.relative_to(ROOT)}")

titles, descs = {}, {}
for f in DIST.rglob("*.html"):
    t, name = f.read_text(encoding="utf-8"), f.relative_to(DIST).as_posix()
    if "None" in t or "undefined" in t or "{{" in t:
        bad.append(f"빈 값이 보여요: {name}")
    if name == "404.html":
        continue
    title = re.search(r"<title>(.*?)</title>", t).group(1)
    desc = re.search(r'name="description" content="(.*?)"', t).group(1)
    for seen, v, what in ((titles, title, "제목"), (descs, desc, "설명")):
        if v in seen:
            bad.append(f"{what}이 같아요: {name}, {seen[v]}")
        seen[v] = name
    if "GenRank.com" not in t or "출처" not in t:
        bad.append(f"출처가 없어요: {name}")
    for href in re.findall(r'(?:href|src)="([^"#]+)"', t):
        if re.match(r"[a-z]+:", href):
            continue
        path = urllib.parse.unquote(href.split("?")[0])
        to = (f.parent / path).resolve() if path else f
        if to.is_dir():
            to = to / "index.html"
        if not to.exists():
            bad.append(f"끊긴 링크: {name} -> {href}")

app = json.loads((DIST / "data" / "app.json").read_text(encoding="utf-8"))
if not app["ITEMS"] or not app["week"]:
    bad.append("data/app.json이 비었어요")

print("\n".join(bad) if bad else f"괜찮아요. {len(titles)}쪽 확인했어요.")
sys.exit(1 if bad else 0)
