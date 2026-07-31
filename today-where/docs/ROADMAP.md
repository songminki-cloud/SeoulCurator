# ROADMAP.md

> Version: v1.0
> `README.md`의 문서 목록에 있었으나 받지 못했던 문서다. `IMPLEMENTATION_PLAN.md`의 Phase 0–8을
> 웹사이트 범위(`ADR-008`)에 맞게 재구성했다.

## 원칙

`IMPLEMENTATION_PLAN.md`의 Guiding Principles를 유지한다.

- 가장 작은 **완전한** 시스템을 먼저 만든다 — 얇은 세로 한 줄이지, 반쪽짜리 가로 층이 아니다.
- 기능 수보다 신뢰를 지킨다.
- 각 단계는 테스트 가능해야 한다.

각 단계의 DoD에는 `ENGINEERING_STANDARDS.md`의 Definition of Done이 공통으로 적용된다:
테스트 통과, 문서 갱신, 관측 가능, 롤백 가능.

---

## Phase 0 — 기반

**목표**: 저장소, CI, 스키마가 서고 빈 화면이 뜬다.

- Next.js + TypeScript 프로젝트, `ADR-008`의 모듈 경계로 디렉터리 구성
- PostgreSQL + `db/schema.sql` 마이그레이션
- 린트·포맷·테스트 프레임워크, CI 파이프라인
- 환경변수 관리, 시크릿 분리

**DoD**: 빈 DB에서 마이그레이션이 성공한다. 모든 커밋이 자동 테스트된다.

## Phase 1 — 경험 데이터와 어드민

**목표**: 사람이 경험 하나를 손으로 등록하고 화면에서 볼 수 있다.

- Experience / Venue CRUD, 버전 관리
- 어드민 로그인 (`operators`). **1인 운영 전제** — 배정·큐 점유 기능 없음 (`DECISIONS.md` D-14)
- 어드민에서 수동 등록 — `SOURCES.md` 1-3의 경로
- 태그 마스터 데이터 투입 (`DECISIONS.md` §4)

**DoD**: 편집자가 팝업 하나를 등록하고 상세 페이지에서 확인할 수 있다.

## Phase 2 — 근거 엔진

**목표**: 모든 사실이 출처를 갖는다.

- `sources` 등록, 공공 API 커넥터 (서울 열린데이터광장, TourAPI)
- Fact Collector — 공식 페이지에서 구조화 사실 추출
- Evidence Worker — 주장을 근거 객체로, confidence 산출, 충돌 탐지
- `evidence_ledger` append-only 동작 확인
- **워커별 토큰 비용 실측** → `ADR-009`의 모델 선택 재검토 자료

**작업량 조정**: 공공 API 5종은 Jay_Pickers에 키와 수집 경험이 있다(`SOURCES.md` §4).
응답 형태·결측 패턴을 새로 파악할 필요가 없어 커넥터 작업은 **스펙 탐색이 아니라 기존 로직의
스키마 매핑**이다.

**DoD**: 모든 발행 후보 경험이 추적 가능한 근거를 갖는다. 근거 없는 사실은 저장되지 않는다.

## Phase 2.5 — 발견 보조 (계층 5–6)

**목표**: 공공 API가 놓치는 팝업·브랜드 이벤트 후보를 찾는다.

- YouTube Data API, 네이버 검색 API 커넥터
- 계층 5–6 신호 저장 — 사실 근거로는 승격 불가하게 제약
- 복수 소스 합의 검사 (단일 출처 가점 금지, `DECISIONS.md` D-4)

Phase 2와 병행 가능하다. 사실 확정 경로(계층 1–4)와 분리되어 있어 지연되어도 발행을 막지 않는다.

**DoD**: 공공 API에 없는 후보가 발견 큐에 올라오고, 그 신호만으로는 발행되지 않는다.

## Phase 3 — 편집 시스템

**목표**: 파이프라인이 끝까지 돈다.

- Editorial Worker → `editorial_proposals`. 프롬프트에 `EDITORIAL_VOICE.md` §8 반영
- Chief Editor 판정 (다양성·중복·신선도)
- QA Worker (근거 완결성, 링크, 만료, 스키마) + **글쓰기 기계 검사**
  (`EDITORIAL_VOICE.md` §6 — 금지어, AI 패턴, 도입 반복, 종결어미)
- hold 큐와 어드민 승인 화면
- **첫 30일은 전량 사람 승인** (`DECISIONS.md` D-6)

**DoD**: 수집부터 승인까지 사람 개입 한 번으로 완주한다. 판정에는 사유가 남는다.

## Phase 4 — 컨텍스트와 발행

**목표**: "왜 오늘"이 계산된다.

- 기상청·특일정보 커넥터 → `context_snapshots`
- Context Worker — 종료 임박, 날씨 적합, 공휴일 반영
- 발행 배치 → `recommendations`
- 만료 추천 아카이빙

- 승인 밀린 날의 폴백 동작 (`DECISIONS.md` D-14)

**DoD**: 매일 5–7개가 자동 발행되고, 각 항목이 오늘인 이유를 근거와 함께 설명한다.
승인이 하루 밀려도 사이트가 비지 않고, 미승인 항목은 나가지 않는다.

## Phase 5 — 공개 웹

**목표**: 사용자가 결정하고 행동한다.

- Home / Detail / Search / Saved (`DECISIONS.md` D-2)
- **다국어 라우트** `/` `/en` `/ja` `/zh` + 언어 버튼, `hreflang` (`DECISIONS.md` D-13)
- 번역 워커 — 발행 시 영/일/중 생성, 어드민 미검수 목록
- `API_v1.md` 공개 엔드포인트
- 길찾기·공식사이트·저장 CTA
- `POST /v1/events` 계측, Decision Rate 대시보드

**DoD**: 사용자가 홈을 열고 1분 안에 한 곳을 정해 길찾기를 연다. 그 행동이 집계된다.

## Phase 6 — 운영 준비

- 보안 점검, 레이트 리밋, 백업·복구
- 성능 (`SEQUENCE_DIAGRAM_SPEC.md`의 추천 API < 500ms)
- 모니터링·알림, 비용 모니터링
- 자동 발행 활성화 (30일 품질 기준선 확보 후)

**DoD**: 공개 발표 가능한 상태.

---

## MVP 종료 조건

`README.md`의 Exit Criteria를 그대로 쓴다:

1. 검증된 경험이 존재한다.
2. 근거가 추적 가능하다.
3. 편집 워크플로가 끝까지 동작한다.
4. 추천이 설명 가능하다.
5. 사용자가 확신을 갖고 결정할 수 있다.

---

## MVP 이후 (순서는 데이터가 정한다)

| 항목 | 선행 조건 |
|---|---|
| 발행 수 확대 (7 → 20) | 품질 지표 안정, Surprise Rule 활성화 |
| 계층 5–6 신호를 근거로 승격 | 협찬 오염 판별 방법 확보. 현재는 승격 금지 (`DECISIONS.md` D-4) |
| Instagram·Threads 수집 | 합법적 제3자 탐색 경로가 열릴 때 |
| 사용자 계정 + 크로스 디바이스 저장 | 저장이 Decision Rate에 유의미하다는 근거 (`ADR-010`) |
| 모바일 앱 | 웹 Decision Rate 안정화 (`ADR-008`) |
| Experience Graph, AI 일정 생성 | 그래프 없이 Nearby가 한계에 도달할 때 |
| 메시지 브로커, 서비스 분리 | 단일 배포로 감당 안 될 때 (`ADR-008`) |
| 개인화 | `PRODUCT.md` Future Vision. 신뢰 확보 이후 |
| 광고 | MAU 100만 이후, 랭킹과 구조적 분리 유지 (`DECISIONS.md` D-11) |
