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

받은 문서 28종:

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
| `docs/API_SPEC_v0.1.md` | v0.1 | 공개 REST 계약, 인증, 에러 형식 |
| `docs/ENGINEERING_STANDARDS.md` | v0.1 draft | 모노레포 구조, 명명·테스트·보안 규칙 |
| `docs/IMPLEMENTATION_PLAN.md` | v0.1 draft | Phase 0–8, 각 단계 DoD |
| `docs/DATABASE_SPEC_v1.0.md` | v1.0 | 테이블 7종, 관계, 마이그레이션 규칙 |
| `docs/JSON_SCHEMA_PACK_SPEC_v1.0.md` | v1.0 | 도메인 객체 JSON Schema 정본 |
| `docs/OPENAPI_SPEC_GUIDE_v1.0.md` | v1.0 | OpenAPI 3.1 변환용 계약 |
| `docs/EVENT_SPEC_v1.0.md` | v1.0 | 도메인 이벤트, Outbox, 전달 보장 |
| `docs/AI_WORKER_SPEC_v1.0.md` | v1.0 | AI 워커 6종 입출력 계약 |
| `docs/SEQUENCE_DIAGRAM_SPEC_v1.0.md` | v1.0 | 런타임 상호작용 흐름 4종 |
| `docs/adr/ADR-001` ~ `ADR-007` | Accepted, 2026-07-31 | 확정된 아키텍처 결정 7건 |

.docx로 받은 16종은 마크다운으로 변환했다(원본은 커밋하지 않음).

아직 못 받은 문서: `ROADMAP.md`.

`docs/OPEN_QUESTIONS.md`는 위 문서들을 대조해 정리한 **미결 사항 목록**이다(정본 아님).

## 상태

기획·설계 문서 확보 완료. 구현은 시작하지 않았다.

`ENGINEERING_STANDARDS`가 모노레포 구조·REST·이벤트 기반 아키텍처를 확정했으나,
언어·DB·이벤트 버스 등 **구체적 기술 선택이 하나도 지정되지 않았다**. 또한
`DATABASE_SPEC`에 기간 한정 경험의 시작일·종료일 컬럼이 없는 등 스키마 누락이 있다.

착수 전 확정이 필요한 항목은 `docs/OPEN_QUESTIONS.md` 참조. 특히 1장(스키마 누락)과
2장(문서 간 정면 충돌)은 코드를 쓰기 전에 정리해야 한다.
