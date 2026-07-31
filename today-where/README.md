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

받은 문서 19종:

| 파일 | 버전 | 내용 |
|---|---|---|
| `docs/README.md` | v0.1 draft | SSOT 개요 |
| `docs/PRODUCT.md` | v0.1 draft | 제품 정의, MVP 범위, KPI |
| `docs/PRINCIPLES.md` | v0.1 draft | 8대 원칙, 충돌 시 우선순위 |
| `docs/ARCHITECTURE.md` | v0.1 draft | 레이어 구성, AI 책임 경계 |
| `docs/DATA_MODEL.md` | v0.1 draft | 핵심 객체, 관계, 버전 관리 |
| `docs/EVIDENCE_MODEL.md` | v0.1 draft | 근거 계층, confidence, 충돌 해소 |
| `docs/EDITORIAL_SYSTEM.md` | v0.1 draft | 편집국 조직, 다양성·의외성 규칙 |
| `docs/AI_SYSTEM.md` | v0.1 draft | AI 워커 6종, Truth Engine 4단계 |
| `docs/WORKFLOW.md` | v0.1 draft | 8단계 파이프라인, 일일 편집 사이클 |
| `docs/UI_UX.md` | v0.1 draft | 화면 구조, 카드 규격, 비주얼 언어 |
| `docs/PRD_v0.2.md` | v0.2 | Fact/Proof 2계층, AI 태그, TOP 20 |
| `docs/MASTER_PROJECT_Part1_Vision.md` | — | 미션·비전·Non-Goals |
| `docs/adr/ADR-001` ~ `ADR-007` | Accepted, 2026-07-31 | 확정된 아키텍처 결정 7건 |

ADR 원본은 .docx로 받아 마크다운으로 변환했다.

아직 못 받은 문서 (`docs/README.md`가 목록에 올려둔 것): `API_SPEC.md`, `ROADMAP.md`.

`docs/OPEN_QUESTIONS.md`는 위 문서들을 대조해 정리한 **미결 사항 목록**이다(정본 아님).

## 상태

기획 문서만 확보. 플랫폼·기술 스택·데이터 스키마가 미확정이라 구현은 시작하지 않았다.
확정이 필요한 항목은 `docs/OPEN_QUESTIONS.md` 참조 — 특히 A(플랫폼·스택),
B(MVP의 Proof 소스), C(자동 발행 허용 여부)가 나머지를 막고 있다.
