"""GenRank.com API에서 이번 주 순위와 답변을 읽어 data/genrank.json에 저장한다.

실행: python scripts/fetch_genrank.py
키는 환경 변수 GENRANK_API_KEY 또는 저장소에 올리지 않는 .env 파일에서만 읽는다.

지수 전체를 저장하지 않는다. 앱에 나오는 제품과 동네의 순위, 어떤 AI가 말했는지만 남긴다.
중간에 오류가 나면 예전 자료를 그대로 두고 끝낸다.
"""
import datetime
import json
import os
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = os.environ.get("GENRANK_BASE", "https://www.genrank.com/api/v2")
WAIT = float(os.environ.get("GENRANK_WAIT", "6.5"))  # 1분에 10건 한도를 넘지 않게 쉰다
AI = [("claude", "Claude"), ("gemini", "Gemini"), ("gpt", "GPT"),
      ("google-ai", "구글 AI"), ("naver-ai-mode", "네이버 AI탭"), ("naver-ai-overview", "네이버 브리핑")]


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def api_key():
    key = os.environ.get("GENRANK_API_KEY", "").strip()
    env = ROOT / ".env"
    if not key and env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if line.startswith("GENRANK_API_KEY="):
                key = line.split("=", 1)[1].strip()
    return key


def call(path, key, **query):
    """API에 한 번 묻는다. 한도에 걸리거나 서버가 바쁘면 쉬었다가 다시 묻는다."""
    url = f"{BASE}{path}?{urllib.parse.urlencode({'language': 'ko', **query})}"
    req = urllib.request.Request(url, headers={
        "Authorization": f"Bearer {key}", "Accept": "application/json", "User-Agent": "jachwi-app/1.0"})
    for turn in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                return json.loads(res.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or turn == 2:
                raise
            time.sleep(30 * (turn + 1))
    raise RuntimeError("닿지 않는 줄")


def ai_name(model_id):
    return next((name for part, name in AI if part in model_id), model_id)


def wanted():
    """앱이 쓰는 카테고리, 순위에서 찾을 이름, 질문, 답변에서 찾을 말을 모은다."""
    items, towns = load("products.json")["items"], load("towns.json")
    names, asks = {}, {}
    for item in items:
        for o in item["o"]:
            names.setdefault(item["cat"], set()).update(o["m"])
            for slug in item["q"]:
                asks.setdefault(slug, {})[o["brand"]] = o["re"]
    for t in towns["towns"]:
        names.setdefault(towns["cat"], set()).add(t["n"])
        for slug in towns["q"]:
            asks.setdefault(slug, {})[t["n"]] = t["re"]
    return names, asks


def digest(rankings, results):
    """API 응답에서 앱에 필요한 것만 뽑는다."""
    names, asks = wanted()
    out = {"rankings": {}, "questions": {}}
    weeks = []
    for cat, r in rankings.items():
        rows = r.get("rankings") or []
        weeks.append(r["week_start"])
        pick = lambda x: {"rank": x["rank"], "prev": x.get("previous_rank"), "slug": x["slug"]}
        out["rankings"][cat] = {
            "name": r["category"]["name_ko"], "week": r["week_start"],
            "first": rows[0]["name"] if rows else None,
            "items": {x["name"]: pick(x) for x in rows if x["name"] in names[cat]}}
    for slug, r in results.items():
        said = {}
        for name, pattern in asks[slug].items():
            who = [ai_name(a["model_id"]) for a in r["responses"]
                   if any(re.search(pattern, e["name"], re.I) for e in a.get("entities") or [])]
            if who:
                said[name] = who
        out["questions"][slug] = {"text": r["question"]["text"], "week": r["week_start"], "said": said}
    out["week"] = max(weeks)
    return out


def save(data):
    path = ROOT / "data" / "genrank.json"
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    key = api_key()
    if not key:
        print("GENRANK_API_KEY가 없어서 예전 자료를 그대로 써요.")
        return 0
    names, asks = wanted()
    try:
        rankings, results = {}, {}
        for cat in names:
            rankings[cat] = call(f"/categories/{cat}/rankings", key, limit=100)
            print("순위", cat, rankings[cat]["week_start"], len(rankings[cat].get("rankings") or []), "개")
            time.sleep(WAIT)
        for slug in asks:
            results[slug] = call(f"/questions/{urllib.parse.quote(slug)}/results", key)
            print("답변", slug)
            time.sleep(WAIT)
        data = digest(rankings, results)
    except (urllib.error.URLError, TimeoutError, KeyError, ValueError) as e:
        # 키가 들어 있을 수 있는 주소나 머리글은 찍지 않는다
        print("자료를 못 받아서 예전 자료를 그대로 써요:", type(e).__name__, getattr(e, "code", ""))
        return 0
    data["checked"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    save(data)
    print("저장했어요:", data["week"], "주차")
    return 0


if __name__ == "__main__":
    sys.exit(main())
