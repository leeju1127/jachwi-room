"""data/ 의 자료를 합쳐 dist/ 에 사이트를 만든다. 파이썬만 있으면 돌아간다.

실행: python scripts/build.py
미리 보기: python -m http.server -d dist 8000
"""
import hashlib
import html
import json
import os
import pathlib
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
SITE = os.environ.get("SITE_URL", "http://localhost:8000").rstrip("/")
REPO = os.environ.get("REPO_URL", "")
G = "https://www.genrank.com/ko-kr/"
NAME = "AI 말만 듣고 자취 시작하기"
CAT = {"products-home-mattresses": "매트리스", "products-home-bedding": "침구", "products-home-vacuums": "청소기",
       "products-home-appliances-small": "주방가전", "products-home-furniture": "가구",
       "products-home-lighting": "조명", "places-realestate": "동네"}
RATE = .05  # 법정 전월세 전환율 상한: 기준금리 3% + 2%

load = lambda n: json.loads((ROOT / "data" / n).read_text(encoding="utf-8"))
P, T, R = load("products.json"), load("towns.json"), load("genrank.json")
ITEMS, TOWNS = P["items"], T["towns"]
QS = R["questions"]
e = lambda t: html.escape(str(t))
# 파일 내용이 바뀌면 주소도 바뀌게 해서, 브라우저가 기억한 옛날 파일과 섞이지 않게 한다
V = hashlib.sha1(b"".join((ROOT / "src" / f).read_bytes() for f in ("app.css", "app.js"))).hexdigest()[:8]


def week(w):
    return f"{int(w[5:7])}월 {int(w[8:])}일 주차"


WK = week(R["week"])


def josa(word, a, b):
    code = ord(word[-1]) - 44032
    return word + (a if 0 <= code <= 11171 and code % 28 else b)


def won(n):
    n = round(n) if n >= 100 else round(n * 10) / 10
    big, rest = divmod(n, 10000)
    if big:
        return f"{int(big)}억{f' {int(rest):,}만' if rest else ''} 원"
    return f"{n:,.0f}만 원" if float(n).is_integer() else f"{n:,.1f}만 원"


def rent(base, deposit):
    return max(0, int(base - (deposit - 1000) * RATE / 12 + .5))


def link(path, text):
    return f'<a href="{G}{e(path)}">{text}</a>'


# ---------- AI 방: GenRank 순위에서 물건마다 제일 위에 있는 것 ----------
def pick_top(item):
    """우리 목록 제품 중 이번 주 순위가 제일 높은 것을 고른다. 순위에 없으면 None."""
    r = R["rankings"][item["cat"]]
    found = [(r["items"][m]["rank"], m) for o in item["o"] for m in o["m"] if m in r["items"]]
    if not found:
        return {"pick": None, "same": [], "g": None, "miss": None}
    rank, name = min(found)
    same = [n for n, o in enumerate(item["o"]) if name in o["m"]]
    miss = r["first"] if item["own"] and rank > 1 else None
    return {"pick": same[-1], "same": same, "miss": miss,
            "g": {"c": item["cat"], "cn": CAT[item["cat"]], "r": rank, "slug": r["items"][name]["slug"]}}


def app_data():
    items = []
    for i in ITEMS:
        opts = [{k: o[k] for k in ("n", "p", "f", "w", "ai", "c", "old", "v")} for o in i["o"]]
        items.append({"k": i["k"], "n": i["n"], "no": i["no"], "q": i["q"], "cat": i["cat"], "o": opts, **pick_top(i)})
    r = R["rankings"][T["cat"]]["items"]
    top = min((r[t["n"]]["rank"], t["n"]) for t in TOWNS if t["n"] in r) if any(t["n"] in r for t in TOWNS) else None
    return {"week": R["week"], "Q": {s: q["text"] for s, q in QS.items()}, "ITEMS": items,
            "HOOD": [{k: t[k] for k in ("n", "p", "w", "ai", "c", "id")} for t in TOWNS], "HQ": T["q"],
            "HT": top and {"n": top[1], "g": {"c": T["cat"], "r": top[0]}}}


APP = app_data()
FONT = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" '
        'href="https://fonts.googleapis.com/css2?family=Do+Hyeon&family=IBM+Plex+Sans+KR:wght@400;600&display=swap">')
URLS = []


def head(title, desc, path, og, up):
    url = f"{SITE}/{path}"
    URLS.append(url)
    return f"""<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/og/{og}.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}favicon.svg" type="image/svg+xml">
{FONT}
<link rel="stylesheet" href="{up}app.css?v={V}">"""


def foot(up):
    things = "".join(f'<li><a href="{up}things/{i["k"]}/">{i["n"]}</a></li>' for i in ITEMS)
    towns = "".join(f'<li><a href="{up}towns/{t["id"]}/">{t["n"]}</a></li>' for t in TOWNS)
    asks = "".join(f'<li><a href="{up}questions/{s}/">{e(q["text"])}</a></li>' for s, q in QS.items())
    code = f' <a href="{REPO}">만든 코드 보기</a>' if REPO else ""
    return f"""<footer class="foot"><div>
<div><h2>물건별로 이유 보기</h2><ul>{things}</ul></div>
<div><h2>서울 원룸 월세 보기</h2><ul>{towns}</ul></div>
<div><h2>AI에게 한 질문 보기</h2><ul>{asks}</ul></div>
<p>출처: <a href="{G}">GenRank.com</a>, {WK}. AI 답변은 저희가 짧게 줄여 썼고, 품질이나 판매 순위가 아니에요. 월세는 {e(T["source"])}, 물건 가격은 {P["priced"].replace("-", ".")} 기준이에요.{code}</p>
</div></footer>"""


def ld(data):
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def write(path, text):
    f = DIST / path
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(text, encoding="utf-8")


def doc(path, title, desc, og, body):
    """글 페이지 하나를 만든다. path는 things/bed/ 처럼 끝이 /"""
    up = "../" * path.count("/")
    crumbs = ld({"@context": "https://schema.org", "@type": "WebPage", "name": title, "description": desc,
                 "url": f"{SITE}/{path}", "inLanguage": "ko", "dateModified": R["checked"]})
    write(path + "index.html", f"""<!DOCTYPE html>
<html lang="ko">
<head>
{head(title, desc, path, og, up)}
{crumbs}
</head>
<body class="doc">
<header><div><a href="{up}">{NAME}</a></div></header>
<main>
{body}
</main>
{foot(up)}
</body>
</html>
""")


def said(slug, name):
    return QS.get(slug, {}).get("said", {}).get(name, [])


def note(o):
    if o["ai"] == "제품 설명":
        t = "제품 설명을 보고 저희가 쓴 말이에요."
    else:
        t = f"{e(o['ai'])} 답변에서 가져온 이유예요."
    if o["c"]:
        t += f" <b>조심할 점</b> {e(o['c'])}"
    if o.get("old"):
        t += " 가격은 예전 거라 살 때 다시 확인하세요."
    return t


def rank_of(cat, names):
    r = R["rankings"][cat]["items"]
    found = [(r[m]["rank"], r[m]["prev"], r[m]["slug"]) for m in names if m in r]
    return min(found) if found else None


def moved(rank, prev):
    if not prev:
        return "지난주에는 순위에 없었어요"
    return "지난주와 같아요" if prev == rank else f"지난주 {prev}위에서 {'올랐어요' if prev > rank else '내려갔어요'}"


# ---------- 물건 페이지 ----------
def things():
    for i, a in zip(ITEMS, APP["ITEMS"]):
        rows = ""
        for n, o in enumerate(i["o"]):
            k = rank_of(i["cat"], o["m"])
            rk = f'<p class="src">{link("e/" + k[2], f"이번 주 {CAT[i["cat"]]} 순위 {k[0]}위")}, {moved(k[0], k[1])}</p>' if k else ""
            rows += f"""<section class="li"><h3>{e(o["w"])}</h3><p>{e(o["n"])}, {e(o["f"])}</p><span class="p">{won(o["p"])}</span><p>{note(o)}</p>{rk}
<p><a class="go s" href="../../?item={i["k"]}&amp;pick={n}">내 방에 넣어 보기</a> <a href="../../brands/{o["id"]}/">{e(o["brand"])} 더 보기</a></p></section>
"""
        ps = [o["p"] for o in i["o"]]
        top = ""
        if a["pick"] is not None:
            t = i["o"][a["pick"]]
            top = f'<p>이번 주 AI 추천 순위가 제일 높은 건 <b>{e(t["n"])}</b>, {won(t["p"])}이에요. 제일 싼 것보다 {won(t["p"] - min(ps))} 비싸요.</p>' if t["p"] > min(ps) else f'<p>이번 주 AI 추천 순위가 제일 높은 <b>{e(t["n"])}</b>이 마침 제일 싸요. {won(t["p"])}이에요.</p>'
        asks = "".join(f'<li><a href="../../questions/{s}/">{e(QS[s]["text"])}</a></li>' for s in i["q"])
        doc(f"things/{i['k']}/", f"첫 자취방 {i['n']}, 나한테 맞는 건? {won(min(ps))}부터",
            f"자취방에 놓을 {i['n']} {len(ps)}개를 '이런 사람한테 맞아요'로 정리했어요. AI 6곳이 말한 이유와 조심할 점, 가격까지. {WK}.",
            i["k"], f"""<h1>첫 자취방 {i["n"]}, 나한테 맞는 건 뭘까요?</h1>
<p>AI 6곳의 답변에서 추천 이유를 뽑아 "이런 사람한테 맞아요"로 정리했어요. 가격은 {won(min(ps))}부터 {won(max(ps))}까지예요.</p>
<img class="cover" src="../../og/{i["k"]}.png" width="1200" height="630" alt="{e(josa(i["n"], "이", "가"))} 놓인 원룸 그림">
{top}
<div>{rows}</div>
<h2>AI에게 이렇게 물었어요</h2><ul>{asks}</ul>
<p class="src">출처: GenRank.com, {WK}. {link("c/" + i["cat"], CAT[i["cat"]] + " 순위 전체 보기")}</p>
<p><a class="go" href="../../">내 돈으로 방 채워 보기</a></p>""")


# ---------- 브랜드 페이지 ----------
def brands():
    by = {}
    for i in ITEMS:
        for n, o in enumerate(i["o"]):
            by.setdefault(o["id"], []).append((i, n, o))
    for bid, rows in by.items():
        name = rows[0][2]["brand"]
        slugs = list(dict.fromkeys(s for i, _, o in rows for s in i["q"] if said(s, name)))
        talk = "".join(f'<tr><td><a href="../../questions/{s}/">{e(QS[s]["text"])}</a></td><td>{len(said(s, name))}곳<br><span class="src">{", ".join(said(s, name))}</span></td></tr>' for s in slugs)
        items = "".join(f"""<section class="li"><h3>{e(o["w"])}</h3><p>{i["n"]}: {e(o["n"])}, {e(o["f"])}</p><span class="p">{won(o["p"])}</span><p>{note(o)}</p><p><a class="go s" href="../../?item={i["k"]}&amp;pick={n}">내 방에 넣어 보기</a> <a href="../../things/{i["k"]}/">다른 {i["n"]} 보기</a></p></section>""" for i, n, o in rows)
        most = max((len(said(s, name)) for s in slugs), default=0)
        kinds = ", ".join(dict.fromkeys(i["n"] for i, _, _ in rows))
        lead = f"AI 6곳 중 많게는 {most}곳이 {josa(name, '을', '를')} 말했어요." if most else f"이번 주 답변에는 {josa(name, '이', '가')} 나오지 않았어요."
        doc(f"brands/{bid}/", f"{name} {kinds}, 자취방에 어때요? AI가 말한 이유",
            f"{lead} 자취방에 놓을 {name} {kinds}의 가격과 AI가 말한 추천 이유, 조심할 점을 모았어요. {WK}.", rows[0][0]["k"],
            f"""<h1>{e(name)}, 자취방에 어때요?</h1><p>{lead}</p><div>{items}</div>
{f'<h2>어떤 질문에서 나왔나요?</h2><table><thead><tr><th>질문</th><th>말한 AI</th></tr></thead><tbody>{talk}</tbody></table>' if talk else ''}
<p class="src">출처: GenRank.com, {WK}. {" ".join(link("q/" + s, "원래 답변 보기: " + e(QS[s]["text"])) + "<br>" for s in slugs)}AI가 말했다는 뜻이고, 품질을 보증하지 않아요.</p>
<p><a class="go" href="../../">내 돈으로 방 채워 보기</a></p>""")


# ---------- 질문 페이지 ----------
def questions():
    for s, q in QS.items():
        used = [i for i in ITEMS if s in i["q"]]
        where = {o["brand"]: f'brands/{o["id"]}/' for i in used for o in i["o"]}
        where.update({t["n"]: f'towns/{t["id"]}/' for t in TOWNS} if s in T["q"] else {})
        rows = sorted(((len(v), n, v) for n, v in q["said"].items()), key=lambda x: -x[0])
        table = "".join(f'<tr><td><a href="../../{where[n]}">{e(n)}</a></td><td>{c}곳<br><span class="src">{", ".join(v)}</span></td></tr>' for c, n, v in rows if n in where)
        kind = "동네" if s in T["q"] else "제품"
        best = f"저희 목록에서는 {josa(rows[0][1], '이', '가')} {rows[0][0]}곳으로 제일 많이 나왔어요." if rows else f"이번 주에는 저희 목록에 있는 {josa(kind, '이', '가')} 나오지 않았어요."
        more = " ".join(f'<a class="go s" href="../../things/{i["k"]}/">{i["n"]} 고르기</a>' for i in used) or '<a class="go s" href="../../">동네 고르기</a>'
        doc(f"questions/{s}/", f'"{q["text"]}" AI 6곳의 답', f"AI 6곳에 '{q['text']}'라고 물었어요. {best} 자취생한테 맞는 {josa(kind, '을', '를')} 골라 보세요. {week(q['week'])}.",
            used[0]["k"] if used else "town", f"""<h1>"{e(q["text"])}"</h1>
<p>AI 6곳에 이렇게 물었어요. {best}</p>
{f'<table><thead><tr><th>{kind}</th><th>말한 AI</th></tr></thead><tbody>{table}</tbody></table>' if table else ''}
<p>{more}</p>
<p class="src">자취방 앱에 나오는 {kind}만 세었어요. 전체 답변은 {link("q/" + s, "GenRank.com에서")} 볼 수 있어요. 출처: GenRank.com, {week(q["week"])}.</p>
<p><a class="go" href="../../">내 돈으로 방 채워 보기</a></p>""")


# ---------- 동네 페이지 ----------
def towns():
    order = sorted(TOWNS, key=lambda t: t["p"])
    r = R["rankings"][T["cat"]]["items"]
    for t in TOWNS:
        rows = "".join(f"<tr><td>{won(d)}</td><td>{won(rent(t['p'], d))}</td></tr>" for d in (500, 1000, 3000, 5000, 10000))
        place = order.index(t) + 1
        why = f"<h2>이런 사람한테 맞아요</h2><p><b>{e(t['w'])}</b><br>{e(t['ai'])} 답변에서 가져온 이유예요.{' <b>조심할 점</b> ' + e(t['c']) if t['c'] else ''}</p>" if t["w"] else "<p>이번 주 AI 답변에는 이 동네를 추천한 이유가 없었어요.</p>"
        rk = f'<p class="src">{link("e/" + r[t["n"]]["slug"], f"이번 주 AI 추천 동네 순위 {r[t["n"]]["rank"]}위")}, {moved(r[t["n"]]["rank"], r[t["n"]]["prev"])}. 출처: GenRank.com, {WK}</p>' if t["n"] in r else ""
        near = "".join(f'<li><a href="../{x["id"]}/">{x["n"]} 월세 {won(x["p"])}</a></li>' for x in order[max(0, place - 3):place + 2] if x is not t)
        how = "발표된 금액이에요" if t["n"] in T["exact"] else "서울 평균 71만 원에 발표된 비율을 곱한 값이에요"
        doc(f"towns/{t['id']}/", f"{t['n']} 원룸 월세 {won(t['p'])}, 보증금 올리면 얼마?",
            f"{t['n']} 원룸 평균 월세는 보증금 1,000만 원일 때 {won(t['p'])}이에요. 보증금별 월세와 AI가 말한 장점, 조심할 점을 보세요.", "town",
            f"""<h1>{t["n"]} 원룸 월세는 {won(t["p"])}이에요</h1>
<p>보증금 1,000만 원일 때 평균이에요. 저희가 모은 서울 {len(TOWNS)}개 구 중 {'제일' if place == 1 else f'{place}번째로'} 싸요.</p>
{why}{rk}
<h2>보증금을 올리면 이렇게 내려가요</h2><table><thead><tr><th>보증금</th><th>월세 (어림값)</th></tr></thead><tbody>{rows}</tbody></table>
<p class="src">월세는 {e(T["source"])}의 원룸(전용 33제곱미터 이하 연립, 다세대) 평균이고, {how}. 보증금별 월세는 연 5%로 계산한 어림값이라 실제 방과 달라요.</p>
<p><a class="go" href="../../?town={t["id"]}">{t["n"]}에서 내 방 채우기</a></p>
<h2>월세가 비슷한 동네</h2><ul>{near}</ul>""")


# ---------- 첫 화면 ----------
def home():
    tpl = (ROOT / "src" / "app.html").read_text(encoding="utf-8")
    desc = "이사 전에 내 돈으로 서울 동네와 물건 7개를 골라 원룸을 채워 보고, AI 추천 1위로만 채운 방과 비교해요. 이사할 때 필요한 돈과 계약 전 확인할 것까지."
    app = ld({"@context": "https://schema.org", "@type": "WebApplication", "name": NAME, "url": f"{SITE}/", "description": desc,
              "applicationCategory": "LifestyleApplication", "operatingSystem": "Any", "inLanguage": "ko",
              "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}})
    data = json.dumps(APP, ensure_ascii=False).replace("</", "<\\/")
    fill = {"HEAD": head(f"{NAME}: 내 방 vs AI 추천 1위 방", desc, "", "home", "") + "\n" + app, "DATA": data, "FOOT": foot(""), "WEEK": WK,
            "TOWNS": str(len(TOWNS)), "COUNT": str(sum(len(i["o"]) for i in ITEMS))}
    for k, v in fill.items():
        tpl = tpl.replace("{{" + k + "}}", v)
    tpl = tpl.replace("{{V}}", V)
    write("index.html", tpl)


def main():
    shutil.rmtree(DIST, ignore_errors=True)
    DIST.mkdir()
    home(); things(); brands(); questions(); towns()
    write("data/app.json", json.dumps(APP, ensure_ascii=False))
    for f in ("app.css", "app.js"):
        shutil.copy(ROOT / "src" / f, DIST / f)
    shutil.copy(ROOT / "assets" / "favicon.svg", DIST / "favicon.svg")
    shutil.copytree(ROOT / "assets" / "og", DIST / "og")
    write("robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + "".join(f"<url><loc>{u}</loc><lastmod>{R['checked']}</lastmod></url>\n" for u in URLS) + "</urlset>\n")
    write("404.html", f"""<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>없는 페이지예요</title>{FONT}<link rel="stylesheet" href="{SITE}/app.css?v={V}"></head>
<body class="doc"><main><h1>여기는 빈 방이에요</h1><p>주소가 바뀌었거나 없는 페이지예요.</p><p><a class="go" href="{SITE}/">내 방 채우러 가기</a></p></main></body></html>""")
    write(".nojekyll", "")
    print(f"{len(URLS)}쪽을 만들었어요. {WK}, {SITE}/")


if __name__ == "__main__":
    main()
