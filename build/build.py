#!/usr/bin/env python3
"""Seoul Curator static build.

Reads data/items.json (falls back to data/items.sample.json), writes
index.html, about.html, all.html at the repo root. Stdlib only — run:

    python3 build/build.py
"""
import json
import html
import pathlib
import datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "items.json"
SAMPLE = ROOT / "data" / "items.sample.json"

CATS = ["잇", "드링크", "컬쳐", "쇼핑", "플레이"]
CAT_EN = {"잇": "Eat", "드링크": "Drink", "컬쳐": "Culture", "쇼핑": "Shop", "플레이": "Play"}


def e(s):
    return html.escape(str(s or ""), quote=True)


def head(meta, title_suffix=""):
    title = e(meta.get("title", "Seoul Curator")) + title_suffix
    tagline = e(meta.get("tagline_ko", ""))
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{tagline} — 잇·드링크·컬쳐·쇼핑·플레이 100선">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>"""


def header_html(meta, updated_h):
    return f"""
<header class="site-head wrap">
  <div class="masthead">
    <h1 class="site-title"><a href="./">Seoul Curator</a></h1>
    <div class="head-tools">
      <button id="lang-toggle" class="lang-toggle" aria-label="language">EN</button>
    </div>
  </div>
  <div class="site-date">{updated_h}</div>
  <p class="site-tagline" id="site-tagline">{e(meta.get("tagline_ko", ""))}</p>
  <div class="search-row"><input id="search" class="search-input" type="search" placeholder="이름, 동네, 키워드로 찾기"></div>
  <nav class="tabs" id="tabs"></nav>
</header>"""


def footer_html(meta):
    return f"""
<footer class="site-foot wrap">
  <span>Seoul Curator — {e(meta.get("tagline_ko", ""))}</span>
  <span><a href="about.html" id="about-link">큐레이션 기준</a> · <a href="all.html">전체 목록(텍스트판)</a></span>
</footer>"""


def build_index(data):
    meta = data["meta"]
    updated = meta.get("updated", datetime.date.today().isoformat())
    updated_h = updated + " 기준"
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    return (
        head(meta)
        + header_html(meta, updated_h)
        + '\n<main class="feed wrap" id="feed"><noscript><p class="empty-note">'
        + '자바스크립트 없이 보시려면 <a href="all.html">텍스트판</a>으로 이동하세요.</p></noscript></main>\n'
        + footer_html(meta)
        + f'\n<div class="sheet-backdrop" id="sheet-backdrop"></div>'
        + '<aside class="sheet" id="sheet" role="dialog" aria-modal="true"><div class="sheet-inner" id="sheet-inner"></div></aside>'
        + f'\n<script type="application/json" id="sc-data">{payload}</script>'
        + '\n<script src="assets/app.js"></script>\n</body>\n</html>\n'
    )


def item_static(it):
    i = it.get("info", {})
    rows = []

    def row(k, ko, en):
        if not ko and not en:
            return
        sub = f'<span class="sub">{e(en)}</span>' if en else ""
        rows.append(f'<div class="info-row"><div class="info-key">{e(k)}</div><div class="info-val">{e(ko)}{sub}</div></div>')

    if i.get("end_date"):
        rows.append(f'<div class="info-row"><div class="info-key">~</div><div class="info-val end-date">{e(i["end_date"])} 까지</div></div>')
    row("뭔데", i.get("what_ko"), i.get("what_en"))
    row("주소", i.get("address_ko"), i.get("address_en"))
    row("가는 길", i.get("station_ko"), i.get("station_en"))
    row("시간", i.get("hours_ko"), i.get("hours_en"))
    row("가격", i.get("price_ko"), i.get("price_en"))
    row("예약", i.get("reserve_ko"), i.get("reserve_en"))
    row("팁", i.get("tip_ko"), i.get("tip_en"))
    maps = it.get("maps", {})
    map_html = "".join(
        f'<a class="map-btn" target="_blank" rel="noopener" href="{e(u)}">{lbl}</a>'
        for lbl, u in (("구글맵", maps.get("google")), ("네이버지도", maps.get("naver"))) if u
    )
    sources = "".join(
        f'<a target="_blank" rel="noopener" href="{e(s.get("url"))}">{e(s.get("label"))} ↗</a>'
        for s in it.get("sources", [])
    )
    letter_en = f'<div class="sheet-letter-en">{e(it.get("letter_en"))}</div>' if it.get("letter_en") else ""
    return f"""
<article class="static-item" id="{e(it["id"])}" style="padding:34px 0;border-bottom:1px solid var(--hairline)">
  <div class="sheet-meta"><span class="cat">{e(it["category"])}</span> · {e(it.get("neighborhood_ko", ""))}</div>
  <h2 class="sheet-name">{e(it["name_ko"])}</h2>
  <div class="sheet-name-en">{e(it.get("name_en", ""))}</div>
  <div class="sheet-letter">{e(it.get("letter_ko", ""))}</div>{letter_en}
  <div class="info-block">{"".join(rows)}</div>
  <div class="map-row">{map_html}</div>
  <div class="sources"><div class="sources-label">출처</div>{sources}</div>
  <div class="verified">확인 {e(it.get("verified_at", ""))}</div>
</article>"""


def build_all(data):
    meta = data["meta"]
    body = ""
    for c in CATS:
        group = [it for it in data["items"] if it["category"] == c]
        if not group:
            continue
        body += f'<div class="group-label" style="margin-top:56px">{e(c)} · {CAT_EN[c]}</div>'
        body += "".join(item_static(it) for it in group)
    return (
        head(meta, " — 전체 목록")
        + f"""
<header class="site-head wrap">
  <div class="masthead"><h1 class="site-title"><a href="./">Seoul Curator</a></h1></div>
  <div class="site-date">{e(meta.get("updated", ""))} 기준 · 전체 목록 (텍스트판)</div>
</header>
<main class="wrap" style="padding-bottom:80px">{body}</main>"""
        + footer_html(meta).replace('id="lang-toggle"', "")
        + "\n</body>\n</html>\n"
    )


def build_about(data):
    meta = data["meta"]
    return (
        head(meta, " — 큐레이션 기준")
        + f"""
<header class="site-head wrap">
  <div class="masthead"><h1 class="site-title"><a href="./">Seoul Curator</a></h1></div>
  <div class="site-date">큐레이션 기준 · How we curate</div>
</header>
<main class="wrap prose">
  <h1>지금 가도 되는 서울만 싣습니다</h1>
  <p>Seoul Curator는 잇·드링크·컬쳐·쇼핑·플레이 다섯 카테고리에서 각 20곳, 100곳만 싣습니다.
  자리를 지키는 것이 아니라 지금 살아 있는 것이 기준입니다.</p>
  <h2>어떻게 고르나</h2>
  <li>모든 항목은 성격이 다른 출처 3종 이상으로 교차 확인합니다. 광고와 협찬이 섞이기 쉬운 단일 출처(블로그 등)만으로는 싣지 않습니다.</li>
  <li>그중 하나 이상은 구글맵 리뷰·레딧 등 외국인 방문자의 시선을 거칩니다.</li>
  <li>최근 6주 안의 활동 근거(리뷰·방문·공지)가 없으면 싣지 않습니다. 전시·팝업 등 기간이 있는 항목은 종료일을 함께 표기합니다.</li>
  <li>서울이 처음인 사람이 이 정보만으로 실제로 찾아가 이용할 수 있어야 합니다. 주소·시간·가격대·예약 여부를 확인해 함께 싣습니다.</li>
  <h2>어떻게 빼나</h2>
  <p>한때 좋았지만 지금은 아닌 곳은 뺍니다. 리뷰가 끊기고, "예전만 못하다"는 말이 반복되고,
  긴 휴업이나 원형을 잃은 확장이 확인되면 목록에서 내립니다. 빼는 일이 곧 큐레이션이라고 믿습니다.</p>
  <h2>How we curate</h2>
  <p class="muted">Every entry is cross-checked against three or more independent source types —
  at least one through a visitor's eyes (Google Maps reviews, Reddit). Nothing goes on the list
  without evidence of life in the last six weeks, and nothing stays once it fades. Addresses,
  hours, prices and booking notes are verified so that a first-time visitor can walk in with
  this page alone. Delisting is curation.</p>
</main>"""
        + footer_html(meta).replace('id="lang-toggle"', "")
        + "\n</body>\n</html>\n"
    )


def main():
    src = DATA if DATA.exists() else SAMPLE
    data = json.loads(src.read_text(encoding="utf-8"))
    (ROOT / "index.html").write_text(build_index(data), encoding="utf-8")
    (ROOT / "all.html").write_text(build_all(data), encoding="utf-8")
    (ROOT / "about.html").write_text(build_about(data), encoding="utf-8")
    n = len(data["items"])
    print(f"built from {src.name}: {n} items -> index.html, all.html, about.html")


if __name__ == "__main__":
    main()
