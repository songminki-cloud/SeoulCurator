# today-where (오늘어디가지)

기존 서울큐레이터와 **별개 프로젝트**다. 같은 레포에 담기지만 코드·데이터·문서를 일절 공유하지 않는다.

## 분리 원칙

- 이 프로젝트의 모든 것은 `today-where/` 아래에만 둔다. 레포 루트의 서울큐레이터 파일
  (`index.html`, `assets/`, `build/`, `data/`, `docs-internal/`)은 건드리지 않는다.
- 서울큐레이터의 기준 문서(`docs-internal/CURATION.md`, `docs-internal/EDITORIAL.md`)는
  이 프로젝트에 적용되지 않는다. 필요하면 이 폴더 안에 별도 기준을 세운다.
- 배포 경로: `/today-where/` (GitHub Pages 경로는 대소문자를 구분하므로 소문자·하이픈으로 고정).
  루트 `/`는 계속 서울큐레이터가 서빙한다.

## 문서

기획 정본은 `docs/`에 있다. `docs/README.md`가 SSOT이며, 코드와 문서가 충돌하면
문서를 먼저 고친다(문서 없는 기능은 만들지 않는다).

받은 문서:

| 파일 | 버전 | 내용 |
|---|---|---|
| `docs/README.md` | v0.1 | SSOT 개요 |
| `docs/PRODUCT.md` | v0.1 | 제품 정의, MVP 범위, KPI |
| `docs/PRINCIPLES.md` | v0.1 | 8대 원칙, 충돌 시 우선순위 |
| `docs/WORKFLOW.md` | v0.1 | 8단계 파이프라인, 일일 편집 사이클 |
| `docs/UI_UX.md` | v0.1 | 화면 구조, 카드 규격, 비주얼 언어 |
| `docs/PRD_v0.2.md` | v0.2 | Fact/Proof 2계층, AI 태그, TOP 20 |
| `docs/MASTER_PROJECT_Part1_Vision.md` | — | 미션·비전·Non-Goals |

아직 못 받은 문서 (`docs/README.md`가 목록에 올려둔 것): `ARCHITECTURE.md`,
`DATA_MODEL.md`, `AI_SYSTEM.md`, `API_SPEC.md`, `ROADMAP.md`.

## 상태

기획 문서만 확보. 기술 스택·데이터 스키마·랭킹 로직 미확정이라 구현은 시작하지 않았다.
문서 간 미해결 충돌은 아래 참조.

## 미해결 충돌 (확인 필요)

1. **소셜 수집 시점** — `PRD_v0.2.md`는 Instagram·Threads·YouTube 수집을 Proof DB의
   핵심으로 두는데, `WORKFLOW.md` Stage 1은 소셜을 `(future)`로 미룬다. MVP에서
   "진짜 좋은가?"를 무엇으로 답할지가 여기에 달려 있다.
2. **Explore 화면** — `UI_UX.md`는 하단 내비게이션 4탭에 Explore를 넣지만,
   `PRODUCT.md`/`docs/README.md`의 MVP 범위에는 Explore가 없다.
3. **PRD v0.2 vs 문서셋 v0.1** — 어느 쪽이 최신 정본인지 미확정.
