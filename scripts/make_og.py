"""공유 그림(assets/og/*.png)을 앱의 방 그림으로 만든다. 그림을 바꿀 때만 직접 돌린다.

준비: pip install playwright && playwright install chromium
실행: python scripts/build.py && python -m http.server -d dist 8000 (다른 창) 후 python scripts/make_og.py
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/"
CAT, DOG = 1, 2
base = dict(bed=2, quilt=1, vac=2, fry=1, desk=1, lamp=0, chair=3)
D = lambda **k: dict(lights=1, frame=1, plant=1, bear=1, cur=1, rug=1, pet=CAT, wall=0, quilt=1, **k) if not k else {**D(), **k}
SHOTS = {
    "home": ("내 방 vs AI 추천 1위 방", base, D()),
    "town": ("서울 원룸, 어디서 살까?", {}, {}),
    "bed": ("매트리스, 나는 이런 사람", {"bed": 3, "quilt": 0}, D(quilt=0, wall=1, rug=0, plant=0, pet=0, bear=1)),
    "quilt": ("이불, 나는 이런 사람", {**base, "quilt": 2}, D(quilt=3, wall=3, cur=3, pet=DOG)),
    "vac": ("청소기, 나는 이런 사람", {**base, "vac": 5}, D(rug=0, wall=2, cur=2, quilt=2)),
    "fry": ("에어프라이어, 나는 이런 사람", {**base, "fry": 4}, D(wall=1, rug=2, quilt=4)),
    "desk": ("책상, 나는 이런 사람", {**base, "desk": 3, "chair": 0}, D(wall=2, cur=3, quilt=3, rug=3)),
    "lamp": ("스탠드, 나는 이런 사람", {**base, "lamp": 2}, D(wall=3, cur=1, quilt=4, pet=DOG)),
    "chair": ("의자, 나는 이런 사람", {**base, "chair": 6}, D(wall=0, cur=2, quilt=2, rug=1)),
}
CSS = """body>*:not(#stage):not(#defs),#stat,#say{display:none!important}#stage,#view{position:fixed!important;inset:0;margin:0!important;padding:0!important;border-radius:0!important;height:630px!important;width:1200px}
#room{width:1200px!important;height:630px!important;aspect-ratio:auto!important}.new{animation:none!important}
body>#t#t#t{display:block!important;position:fixed;right:36px;bottom:32px;background:#fffdf9;color:#33291f;border-radius:22px;padding:20px 32px 22px;font:400 58px/1.15 "Do Hyeon","Noto Sans CJK KR",sans-serif;box-shadow:0 8px 30px #3b2a1e40}#t small{display:block;font-size:28px;color:#6a5b4a;margin-bottom:6px}"""

with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1200, "height": 630})
    page.goto(URL)
    page.wait_for_selector("#next")
    s0 = json.loads(page.evaluate("localStorage.getItem('jachwi-plan-9')"))
    for name, (title, got, deco) in SHOTS.items():
        s = {**s0, "step": 4, "max": 4, "hood": 0, "got": {k: {"i": v} for k, v in got.items()}, "deco": deco}
        page.evaluate("s=>localStorage.setItem('jachwi-plan-9',s)", json.dumps(s))
        page.reload()
        page.wait_for_selector("#copy")
        page.add_style_tag(content=CSS)
        page.evaluate("t=>{const d=document.createElement('div');d.id='t';d.innerHTML='<small>AI 말만 듣고 자취 시작하기</small>';d.append(t);document.body.append(d)}", title)
        page.evaluate("document.getElementById('room').setAttribute('viewBox','0 52 1000 525')")
        page.wait_for_timeout(500)
        page.screenshot(path=ROOT / "assets" / "og" / f"{name}.png")
        print(name)
