# Seoul Curator

지금 가도 되는 서울만 싣는 텍스트 큐레이션 — 잇 · 드링크 · 컬쳐 · 쇼핑 · 플레이, 카테고리당 최대 20곳, 총 최대 100곳(상한이지 목표가 아니다 — 검증된 2차소스가 뒷받침하는 장소만 싣는다. [docs-internal/CURATION.md](docs-internal/CURATION.md) §7 참조).

## 구조

```
index.html          메인 (카드 피드 + 바텀시트, KO/EN 토글)   ← 빌드 산출물
all.html            전체 목록 텍스트판 (no-JS/인쇄용)          ← 빌드 산출물
about.html          큐레이션 기준 공개판                       ← 빌드 산출물
assets/style.css    디자인 시스템 (paper/ink/accent, 다크모드 자동)
assets/app.js       탭 필터·검색·바텀시트·언어 토글 (의존성 없음)
build/build.py      정적 빌드 (stdlib만 사용)
data/items.json     발행 데이터 100선 (유일한 공개 데이터)
data/items.sample.json  레이아웃용 표본 (items.json 없을 때 폴백)
docs-internal/      큐레이션·에디토리얼 기준, 인수인계 문서
```

## 빌드 & 배포

```bash
python3 build/build.py   # data/items.json → *.html
```

GitHub Pages가 main 브랜치 루트를 서빙한다. 데이터 수정 → 빌드 → 커밋 → 푸시가 배포의 전부다.

## 데이터 계층 원칙

- `data/items.json`에는 **선정된 100곳의 긍정 정보만** 싣는다.
- 후보 풀·탈락 사유·delisted 기록은 공개 레포에 커밋하지 않는다(.gitignore 처리). 정본 위치는 `docs-internal/HANDOFF.md` 참조.
- 큐레이션 규칙: [docs-internal/CURATION.md](docs-internal/CURATION.md) · 글쓰기 규칙: [docs-internal/EDITORIAL.md](docs-internal/EDITORIAL.md)
