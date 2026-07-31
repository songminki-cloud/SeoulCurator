# OPEN_QUESTIONS.md

> 문서 28종을 대조해 발견한 미결 사항. 구현 전 확정이 필요한 것부터 정렬했다.
> 이 문서는 정본이 아니라 **정본에 대한 질문 목록**이다. 답이 정해지면 해당 문서를
> 고치고 여기서 지운다.
>
> 최종 갱신: 구현 스펙 9종(ENGINEERING_STANDARDS, DATABASE_SPEC, API_SPEC,
> OPENAPI_SPEC_GUIDE, JSON_SCHEMA_PACK, EVENT_SPEC, AI_WORKER_SPEC,
> SEQUENCE_DIAGRAM_SPEC, IMPLEMENTATION_PLAN) 반영.

## 문서 권위 순서 (가정 — 확정 필요)

같은 주제를 여러 문서가 다르게 말할 때 무엇을 따를지 명시된 규칙이 없다.

1. `adr/` ADR-001~007 — 2026-07-31, `Status: Accepted`. 유일한 확정 문서.
2. 구현 스펙 v1.0 (DATABASE / EVENT / AI_WORKER / JSON_SCHEMA_PACK /
   OPENAPI_SPEC_GUIDE / SEQUENCE_DIAGRAM) — 버전은 1.0이나 상태 표기가 없다.
3. v0.1 Draft 문서셋 (README, PRODUCT, PRINCIPLES, ARCHITECTURE, DATA_MODEL,
   EVIDENCE_MODEL, EDITORIAL_SYSTEM, AI_SYSTEM, WORKFLOW, UI_UX, API_SPEC,
   ENGINEERING_STANDARDS, IMPLEMENTATION_PLAN).
4. `PRD_v0.2.md` — 후속 문서가 여러 지점에서 뒤집었다. 비전 문서로 읽는다.

---

# 1. 치명적 — 스키마에 핵심 필드가 없음

## 1-1. `experiences` 테이블에 시작일·종료일이 없다

`DATABASE_SPEC_v1.0`의 `experiences` 필드는 title, category, status, venue_id,
description, created_at, updated_at뿐이다. **`start_date`/`end_date`가 없다.**

그런데 제품 전체가 기간 한정 경험 위에 서 있다:

- `DATA_MODEL.md` Experience는 `start date`, `end date`를 명시한다.
- `UI_UX.md` Home에 `Ending Soon`, 카드에 `Time-sensitive badge`.
- `ADR-006` 예시: "전시가 마지막 주말에 들어감 → 추천 긴급도 상승".
- `EVIDENCE_MODEL.md` 근거 예시: "Ends on August 31".
- `PRD_v0.2.md`의 대상 자체가 팝업·전시·축제·시즌 이벤트.

날짜 없이는 "왜 오늘인가"를 계산할 수 없다. **확정 필요**: 날짜를
`experiences` 컬럼으로 둘지, `evidence`의 claim으로만 둘지. 후자라면 정렬·필터를
어떻게 할지.

## 1-2. `experiences`에 tags / images / official_links 컬럼이 없다

`JSON_SCHEMA_PACK`의 Experience는 optional로 `images[]`, `tags[]`,
`officialLinks[]`를 정의하고, `OPENAPI_SPEC_GUIDE`의 `/search`는 `tags` 필터를
지원한다. 그러나 DB 스펙에는 해당 컬럼도, 별도 테이블도 없다.

`PRD_v0.2.md`의 태그 6축(카테고리·상황·분위기·조건·소요시간·날씨)과 `UI_UX.md`
Explore의 축(Theme/Area/Mood/Time/Family/Date)도 서로 다르다.

**확정 필요**: 태그 정본 축, 저장 형태(컬럼/조인 테이블), 이미지·공식링크 테이블.

## 1-3. 편집 제안(EditorialProposal) 테이블이 없다

`JSON_SCHEMA_PACK`에 EditorialProposal 스키마가 있고, `DATA_MODEL.md`에
Editorial Decision 객체가 있으며, `recommendations.editorial_version`이 이를
참조한다. 그러나 `DATABASE_SPEC`에 대응 테이블이 없다. `editorial_version`이
무엇을 가리키는지 미정.

## 1-4. Saved 기능에 필요한 users / saved 테이블이 없다 — 그리고 User는 MVP 제외다

- `API_SPEC` / `OPENAPI_SPEC_GUIDE`: `GET/POST/DELETE /v1/saved`, Bearer 토큰,
  역할 Public/User/Editor/Admin.
- `PRODUCT.md` MVP Included에 Saved 화면 포함.
- 그런데 `DATA_MODEL.md`는 `User Profile`을 **Future Objects(MVP 제외)**로 분류하고,
  `DATABASE_SPEC`에는 users·saved 테이블이 없다.

저장 기능은 사용자 계정을 전제한다. **확정 필요**: MVP에 계정을 넣는가. 넣지
않는다면 Saved를 기기 로컬 저장으로 처리하는가(그 경우 Decision Rate의 Save 지표를
서버에서 어떻게 집계할지도 함께 정해야 한다).

## 1-5. `context_snapshots` / `recommendations` 필드 누락

| 스키마 요구 | DB 스펙 |
|---|---|
| ContextSnapshot required: `generatedAt`, `date`, `timezone` | `generated_at`, `timezone` 없음 |
| ContextSnapshot optional: `temperature` | 없음 |
| Recommendation required: `whyToday` | 없음 |

`whyToday`는 API 응답의 핵심 필드다. 파생 캐시라 매번 재생성한다면 그 규칙을 적어야 한다.

---

# 2. 치명적 — 문서 간 정면 충돌

## 2-1. 추천을 미리 만드는가, 요청 때 만드는가

`SEQUENCE_DIAGRAM_SPEC` 1번 흐름은 **요청 시 동기 생성**이다:

```
User → API Gateway → Context Engine (스냅샷 생성)
     → Recommendation Engine → Evidence Service
     → Editorial Engine (편집 랭킹 요청) → 응답
```

반면 `EDITORIAL_SYSTEM.md`·`WORKFLOW.md`는 **일일 편집 사이클**로 아침에 근거를
갱신하고, 낮에 후보를 만들고, QA를 거쳐 Today's Picks를 발행한다. `ADR-003`은
"Publication is earned, never automatic"이고 `EVENT_SPEC`에는
`RecommendationPublished` 이벤트가 있다.

두 모델은 양립하지 않는다. 요청마다 Editorial Engine이 랭킹을 다시 돌리면
편집 승인·QA 게이트가 무의미해지고, `SEQUENCE_DIAGRAM_SPEC`의 지연 목표
(<500ms 캐시 / <2s 신규)도 지키기 어렵다.

**확정 필요**: 발행은 배치, API는 발행된 결과 조회 — 로 통일하는 것이 나머지
문서 전체와 맞는다. 그렇다면 시퀀스 1번을 고쳐야 한다.

## 2-2. API 응답 봉투가 두 가지다

| 문서 | 성공 | 실패 |
|---|---|---|
| `API_SPEC_v0.1` | `{"items":[…],"nextCursor":"…"}` | `{"success":false,"code":…,"message":…}` |
| `OPENAPI_SPEC_GUIDE_v1.0` | `{"data":{},"meta":{},"links":{}}` | `{"success":false,"error":{"code":…,"message":…}}` |
| `ENGINEERING_STANDARDS` | — | `{"success":false,"code":…,"message":…}` (평면형) |

에러 형식이 평면형과 중첩형으로 갈리고, 페이지네이션도 최상위 `nextCursor` vs
`meta.nextCursor`로 갈린다. **클라이언트 코드를 쓰기 전에 하나로 확정해야 한다.**

## 2-3. 자동 발행 허용 여부

| 문서 | 내용 |
|---|---|
| `EVIDENCE_MODEL.md` | confidence 95–100 → **Auto publish** |
| `EDITORIAL_SYSTEM.md` | "Publication is earned. **Never automatic by default.**" |
| `WORKFLOW.md` | "Humans approve publication." |
| `ADR-002` | "Human-only editorial workflow" **기각** (확장 불가) |

ADR이 최신·확정이므로 "사람은 예외만 처리"로 읽히나, 앞 두 문서 문구를 두면 매일
사람이 발행을 승인해야 한다. 일일 운영 인력이 완전히 달라진다.

## 2-4. 편집 상태 용어가 4가지

| 문서 | 값 |
|---|---|
| `DATA_MODEL.md` | Candidate / **Approved** / Hold / Rejected / Archived |
| `WORKFLOW.md` | Candidate / Hold / Reject |
| `ARCHITECTURE.md` | **Publish** / Hold / Reject |
| `AI_WORKER_SPEC` Chief Editor | **APPROVE** / HOLD / REJECT |

`EVENT_SPEC`의 이벤트명이 `EditorialApproved`이므로 Approved 계열이 유력하다.
`JSON_SCHEMA_PACK`의 EditorialProposal `status`는 값 목록이 비어 있다.

---

# 3. 기술 선택 미정

`ENGINEERING_STANDARDS`가 **구조**는 확정했다: 모노레포
(`/apps/{web,mobile,admin}`, `/services/{experience,evidence,editorial,context,search}`,
`/packages/{shared,ui,types,config}`), REST `/v1`, 이벤트 기반(Outbox + DLQ),
관계형 DB(FK 필수, forward-only 마이그레이션).

그러나 **구체적 제품이 하나도 지정되지 않았다.**

| 항목 | 근거 문서 | 미정 사항 |
|---|---|---|
| 언어·런타임 | 명명 규칙(PascalCase 클래스 / camelCase 함수 / kebab-case 파일)이 TypeScript 관행과 일치하나 명시 없음 | TS/Node? 다른 언어? |
| DB | `DATABASE_SPEC`: PK/FK, 인덱스, 마이그레이션 | PostgreSQL? MySQL? |
| 이벤트 버스 | `EVENT_SPEC`: at-least-once, 순서 보장(aggregate 내), DLQ, Outbox | Kafka? SQS? Redis Stream? |
| 검색 | `EVENT_SPEC`: "Event Bus → Search Index" | Elasticsearch? Postgres FTS? |
| 인증 | `API_SPEC`: Bearer, 4개 역할 | 자체 구현? Auth0/Firebase? |
| 모바일 | `/apps/mobile`, Phase 6 "Mobile app" | React Native? 네이티브? |
| 호스팅·CI | Phase 0 "CI/CD" | 클라우드·CI 미정 |
| LLM | `AI_WORKER_SPEC`: model_version 로깅, 모델 교체 가능성 | 초기 모델 미정 |

**확정 필요**: 위 8개. 특히 이벤트 버스와 DB는 Phase 0에서 정해야 한다.

---

# 4. MVP 범위 관련

## 4-1. MVP에서 "진짜 좋은가?(Proof)"를 무엇으로 답하는가

- `PRD_v0.2.md` Layer 2는 Instagram·Threads·YouTube·블로그 수집이 핵심.
- `WORKFLOW.md` Stage 1은 소셜을 `Social platforms (future)`로 미룬다.
- `EVIDENCE_MODEL.md`에서 소셜은 8단계 중 6위, `ADR-001`은 review-driven
  recommendations를 근거의 토대로 삼는 것을 **명시적으로 기각**했다.

후속 문서가 PRD를 뒤집은 것으로 보인다. 그렇다면 MVP의 근거는 공식 출처·공공 API·
지도·예약 플랫폼의 사실 정보뿐이고, `DATA_MODEL.md`가 예로 든 "Review-derived
average stay" 같은 항목은 출처가 없어진다.

**확정 필요**: MVP에서 후기 기반 근거를 쓰는가. 쓴다면 어느 소스에서 어떻게
가져오는가(구글맵 Places API는 리뷰 노출이 제한적이고, 네이버는 공개 리뷰 API가 없다).

## 4-2. Experience Graph — 포함 여부 충돌

`ARCHITECTURE.md`는 핵심 다이어그램 안에 두고, `DATA_MODEL.md`는
`Experience Graph Edge`를 Future Objects(MVP 제외)로 뺀다. 그런데 `UI_UX.md`
Detail에 `Nearby Experiences`, Home에 `Nearby Inspiration`이 있다.

**해소 가능**: `DATABASE_SPEC`의 `venues`가 `lat`/`lng`를 가지므로, MVP의 Nearby는
그래프 없이 거리 계산으로 구현할 수 있다. 이 방향으로 확정하면 충돌이 사라진다.

## 4-3. Explore 화면

`UI_UX.md` 하단 내비게이션은 Home / **Explore** / Search / Saved 4탭인데,
`PRODUCT.md`·`README.md`의 MVP Included에는 Explore가 없다.

## 4-4. 추천 API의 lat/lng 파라미터

`GET /v1/recommendations`가 `lat`/`lng`를 받는다. 그런데 발행 모델은 매일
편집국이 Today's Picks를 정하는 방식이고, 개인화는 Non-Goal이다. 위치로 결과를
거르는 것이 편집 큐레이션과 어떻게 공존하는지 미정.

**확정 필요**: 위치는 정렬 보조인가, 필터인가, 아니면 Nearby 섹션 전용인가.

---

# 5. 그 외

## 5-1. Context 입력 소스 미지정

Context Engine은 날씨·기온·공휴일·계절을 소비하고 `ADR-006`은 여기에
`Crowd levels`, `Operating status`, `Temporary advisories`를 더한다. 어느 문서에도
제공자가 없다. 혼잡도·임시공지는 국내 공개 API로 구하기 어렵다.

**확정 필요**: 기상청·공휴일 API 등 구체 제공자, 혼잡도의 MVP 포함 여부.

## 5-2. Decision Rate에서 MVP에 측정 가능한 행동

`ADR-007`은 성공 행동에 `Starting a booking flow`를 포함하나 예약은 MVP 제외다.
MVP에서 계측 가능한 분자는 **길찾기 / 공식사이트 / 저장** 셋뿐이며, 저장은 1-4
(계정 문제)에 걸려 있다.

또 `PRD_v0.2.md`는 사업 목표로 DAU 5만·MAU 100만을 잡는데 `ADR-007`은 DAU를
"주의를 재는 지표"로 분류해 직접 최적화 대상에서 뺀다. 사업 목표와 제품 최적화
지표의 구분을 문서에 적어두는 편이 낫다.

## 5-3. Surprise Rule과 근거 기준

`EDITORIAL_SYSTEM.md`의 10% "unexpected discoveries"가 근거 기준을 낮춘다는 뜻은
아닐 것이나 명시가 없다. 의외성은 **인지도가 낮다**는 뜻이지 **근거가 약하다**는
뜻이 아님을 박아두는 편이 안전하다.

## 5-4. 발행 규모 현실성 (제안)

`PRD_v0.2.md`는 매일 TOP 20을 MVP로 잡는다. 전 항목 근거 추적·confidence 산출·
다양성 규칙·QA·만료 아카이빙이 걸린다. 동시에 `UI_UX.md`는 "1분 이내 결정",
"endless feeds 지양"을 요구한다. 초기 발행 수를 5–7개로 시작하는 것을 검토할 만하다.
충돌이 아니라 제안이다.

## 5-5. 미확보 문서

`README.md`의 문서 목록 기준으로 `ROADMAP.md`가 아직 없다. `IMPLEMENTATION_PLAN`이
Phase 0–8로 일정 역할을 일부 대신한다.

또 `README.md`의 문서 목록에 `EVIDENCE_MODEL.md`, `EDITORIAL_SYSTEM.md`와 구현 스펙
9종이 빠져 있다. 목록 갱신이 필요하다.
