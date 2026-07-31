# today-where (오늘어디가지)

기존 서울큐레이터와 **별개 프로젝트**다. 같은 레포에 담기지만 코드·데이터·문서를 일절 공유하지 않는다.

**오늘 무엇을 할지 결정하도록 돕는 의사결정 엔진.** 검색 시간이 아니라 결정 마찰을 줄인다.
근거 없는 추천은 발행하지 않는다.

- 서비스명 (잠정): **오늘 어디 가지? — 서울**
- 도메인 (예정): `carrygoseoul.com`
- 지원 언어: 한 · 영 · 일 · 중

## 분리 원칙

- 이 프로젝트의 모든 것은 `today-where/` 아래에만 둔다. 레포 루트의 서울큐레이터 파일
  (`index.html`, `assets/`, `build/`, `data/`, `docs-internal/`)은 건드리지 않는다.
- 서울큐레이터의 기준 문서는 이 프로젝트에 적용되지 않는다.
- **배포는 별도 도메인이다.** `ADR-008`/`ADR-009`로 DB를 쓰는 Next.js 앱이 되었으므로
  GitHub Pages 정적 서빙 대상이 아니다. 이 폴더는 소스 위치일 뿐 배포 경로가 아니다.
  레포 루트 `/`는 계속 서울큐레이터가 서빙한다.

## 상태

**기획·설계 확정. 구현 미착수.**

문서 간 충돌 12건을 해소하고, 스키마 누락을 채우고, 기술 스택을 확정했다. `db/schema.sql`은
빈 데이터베이스에 그대로 적용할 수 있다. `ROADMAP.md` Phase 0부터 착수 가능하다.

착수 전 **사용자 결정이 필요한 항목**은 `docs/OPEN_QUESTIONS.md` 참조. 대부분 해소되었고
호스팅과 OpenAI 키만 남았다. 수집 소스 키는 확보했다. **Phase 0을 막는 항목은 없다.**

## 확정 사항 요약

| 항목 | 결정 | 근거 |
|---|---|---|
| 형태 | 반응형 웹 (모바일 앱 연기) | `ADR-008` |
| 구조 | 모듈 경계를 지킨 단일 배포 | `ADR-008` |
| 스택 | TypeScript / Next.js / PostgreSQL / Prisma | `ADR-009` |
| AI | OpenAI API, 구조화 출력 강제 (모델은 구현 시 확정) | `ADR-009` |
| 계정 | 없음. 저장은 기기 로컬 | `ADR-010` |
| 발행 | 배치 발행, API는 조회만 | `DECISIONS.md` D-5 |
| 발행량 | 하루 5–7개로 시작 | `DECISIONS.md` D-3 |
| 자동 발행 | confidence 95+ 자동, 80–94 사람 검토 | `DECISIONS.md` D-6 |
| MVP 근거 | 사실은 계층 1–4만. 소셜·후기는 발견·신호 한정 | `DECISIONS.md` D-4 |
| 화면 | Home / Detail / Search / Saved / Admin | `DECISIONS.md` D-2 |
| 다국어 | 한/영/일/중. 발행 시점 번역, 언어별 라우트 | `DECISIONS.md` D-13 |
| 운영 | 1인 승인. 밀린 날은 유효한 이전 추천 유지 | `DECISIONS.md` D-14 |

## 구조

```
today-where/
├── db/schema.sql          PostgreSQL 스키마 (적용 가능)
└── docs/
    ├── DECISIONS.md       ← 충돌 해소 확정본. 원본 스펙보다 우선한다
    ├── SOURCES.md         ← 데이터 출처 (원본 문서에 없던 것)
    ├── API_v1.md          ← 통합 API 계약
    ├── ROADMAP.md         ← Phase 0–6
    ├── EDITORIAL_VOICE.md ← 글쓰기 기준
    ├── OPEN_QUESTIONS.md  ← 사용자 결정 대기 항목
    ├── adr/               ADR-001~010
    └── (원본 스펙 21종)
```

## 문서

기획 정본은 `docs/`에 있다. 코드와 문서가 충돌하면 문서를 먼저 고친다.

**권위 순서**: `adr/` → `DECISIONS.md` → `db/schema.sql`·`API_v1.md`·`SOURCES.md` →
v1.0 구현 스펙 → v0.1 Draft → `PRD_v0.2.md`.

### 이번에 작성한 문서

| 파일 | 내용 |
|---|---|
| `docs/DECISIONS.md` | 미결 12건의 확정 결정, 태그 체계, 폐기 구절 목록 |
| `docs/EDITORIAL_VOICE.md` | 글쓰기 기준. 말투, AI 티 제거, 할루시네이션 게이트 |
| `docs/SOURCES.md` | 실제 데이터 제공자, 신뢰 계층 매핑, 갱신 주기 |
| `docs/API_v1.md` | 응답 봉투 충돌 해소, 공개·관리 엔드포인트 |
| `docs/ROADMAP.md` | Phase 0–6 (미확보 문서였음) |
| `db/schema.sql` | 테이블 19종. 누락 필드 전부 반영, 4개 언어 지원 |
| `docs/adr/ADR-008` | 웹 우선 + 모듈형 단일 배포 |
| `docs/adr/ADR-009` | 기술 선택 (언어·DB·모델까지) |
| `docs/adr/ADR-010` | 계정 없이 저장 기능 성립시키기 |

### 원본 문서 (2026-07-31 수령, 21종)

| 파일 | 버전 |
|---|---|
| `docs/README.md`, `PRODUCT.md`, `PRINCIPLES.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `EVIDENCE_MODEL.md`, `EDITORIAL_SYSTEM.md`, `AI_SYSTEM.md`, `WORKFLOW.md`, `UI_UX.md`, `API_SPEC_v0.1.md`, `ENGINEERING_STANDARDS.md`, `IMPLEMENTATION_PLAN.md` | v0.1 draft |
| `docs/DATABASE_SPEC_v1.0.md`, `JSON_SCHEMA_PACK_SPEC_v1.0.md`, `OPENAPI_SPEC_GUIDE_v1.0.md`, `EVENT_SPEC_v1.0.md`, `AI_WORKER_SPEC_v1.0.md`, `SEQUENCE_DIAGRAM_SPEC_v1.0.md` | v1.0 |
| `docs/PRD_v0.2.md`, `MASTER_PROJECT_Part1_Vision.md` | 비전 |
| `docs/adr/ADR-001` ~ `ADR-007` | Accepted |

.docx로 받은 16종은 마크다운으로 변환했다(원본은 커밋하지 않음).
