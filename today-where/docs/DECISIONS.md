# DECISIONS.md

> Version: v1.0
> `OPEN_QUESTIONS.md`에 정리했던 미결 사항 12건에 대한 **확정 결정**이다.
> 기존 문서와 충돌하는 항목은 이 문서가 우선한다. 원본 문서는 이력으로 보존한다.
>
> 결정 원칙은 `PRINCIPLES.md`의 Decision Rule을 따랐다:
> 신뢰 → 근거 → 설명가능성 → 편의 → 참여.

## 문서 권위 순서 (확정)

1. `adr/` — ADR-001~010. 확정된 아키텍처 결정.
2. `DECISIONS.md` (이 문서) — 스펙 간 충돌의 확정 해소.
3. `db/schema.sql`, `API_v1.md`, `SOURCES.md` — 구현 정본.
4. v1.0 구현 스펙 (DATABASE / EVENT / AI_WORKER / JSON_SCHEMA_PACK / OPENAPI / SEQUENCE).
5. v0.1 Draft 문서셋.
6. `PRD_v0.2.md` — 비전 문서. 후속 문서가 뒤집은 부분은 효력 없음.

---

# 1. 범위 — 무엇을 만드는가

## D-1. 웹사이트 우선, 모바일 앱 연기

`UI_UX.md`의 "Open App" / 하단 4탭은 **반응형 웹**으로 구현한다. `ENGINEERING_STANDARDS.md`의
`/apps/mobile`과 `IMPLEMENTATION_PLAN.md` Phase 6의 "Mobile app"은 MVP 범위에서 제외한다.

근거: 사용자 지시("웹사이트 제작"). 또한 콘텐츠 사이트로서 검색 유입이 초기 유통 경로이므로
서버 렌더링되는 웹이 앱보다 먼저다. 상세: `adr/ADR-008`.

## D-2. MVP 화면 4개 + 어드민

| 화면 | 포함 | 비고 |
|---|---|---|
| Home | ✅ | Today's Picks / Why Today / Ending Soon / Nearby |
| Detail | ✅ | 근거 요약, 길찾기·공식사이트·저장 CTA |
| Search | ✅ | Explore의 테마·지역·상황 필터를 여기에 흡수 |
| Saved | ✅ | 계정 없이 기기 로컬 저장 (D-9) |
| Admin | ✅ | 편집 승인·근거 점검·발행 |
| ~~Explore~~ | ❌ | 별도 탭으로 만들지 않는다 |

`UI_UX.md`는 하단 내비게이션에 Explore를 넣고 `PRODUCT.md`는 MVP 범위에서 뺐다. **Explore를
독립 탭으로 만들지 않고 Search의 필터로 흡수**한다. 근거: `UI_UX.md` 스스로 "Search is a
fallback. Users should ideally find what they need from Home"이라 했고, 탐색 탭을 따로 두면
"decision before discovery" 원칙과 충돌한다. Home이 결정을 담당하고 Search가 그 외 전부를
담당하는 2단 구조가 더 단순하다.

`UI_UX.md`의 Home 항목 중 **Trending은 제외**한다. `EDITORIAL_SYSTEM.md`의 "Context before
popularity"와 `PRINCIPLES.md`의 "No fabricated popularity"에 어긋나고, MVP에는 인기도를
측정할 트래픽 자체가 없다.

## D-3. 발행 규모 — 하루 5~7개로 시작

`PRD_v0.2.md`의 "오늘 서울 TOP 20"은 **초기 하루 5~7개**로 낮춘다. 근거 추적·confidence 산출·
QA·다양성 규칙을 전 항목에 걸어야 하고, `UI_UX.md`가 "1분 이내 결정"과 "endless feeds 지양"을
요구하기 때문이다. 품질이 안정되면 단계적으로 늘린다 (`ROADMAP.md` 참조).

`EDITORIAL_SYSTEM.md`의 Surprise Rule(90:10)은 **발행 수가 10개를 넘을 때부터 적용**한다.
5개에서 10%는 0.5개라 의미가 없다.

## D-4. 소셜·후기는 **신호로만** 쓴다 — 토대로는 쓰지 않는다

> 개정 이력: 초판은 소셜·후기를 MVP에서 전면 제외했다. 근거로 든 `ADR-001`을 과하게 읽은
> 결과였다. ADR-001의 실제 문장은 "Reviews are valuable signals **but cannot serve as the
> foundation of truth**"로, 후기를 **토대**로 삼는 것을 기각했을 뿐 사용 자체를 금지하지
> 않는다. `EVIDENCE_MODEL.md`는 신뢰 계층 5위에 Verified reviews, 6위에 Social media를
> 명시적으로 배치했고 `DATA_MODEL.md`의 Source types에도 `Social media`가 있다. 문서셋은
> 소셜을 모델 안에 이미 수용하고 있었다. 아래가 확정본이다.

### 플랫폼별로 판단이 다르다

"소셜"로 뭉뚱그리면 안 된다. 합법적 접근 경로의 유무가 플랫폼마다 다르다.

| 플랫폼 | 합법적 API | MVP 채택 |
|---|---|---|
| Instagram | ❌ 제3자 콘텐츠 탐색 경로 없음. Graph API는 소유·인증 계정 한정 | **제외** |
| Threads | ❌ 자기 콘텐츠 발행·조회용 | **제외** |
| YouTube | ✅ Data API v3 (검색·댓글, 쿼터 있음) | **채택** |
| 네이버 블로그 | ✅ 네이버 검색 API | **채택** |
| Google Places | ✅ 평점·리뷰 수 (집계 지표) | **채택** |

Instagram·Threads 제외는 원칙이 아니라 **경로가 없어서**다. 합법적 접근이 열리면 재검토한다.

### 채택한 소스의 사용 범위 — 엄격히 제한한다

YouTube·네이버 블로그·Google Places는 `EVIDENCE_MODEL.md` 계층 **5–6위로 강등**하여 쓴다.

**할 수 있는 것**

- **발견(discovery)** — 공공 API에 잡히지 않는 팝업·브랜드 이벤트 후보를 찾는다.
- **화제성·현재성 신호** — 최근 언급이 늘고 있는가. 편집 판정의 가점 신호.
- **집계 지표** — 평점, 리뷰 수, 언급 수 같은 숫자.

**할 수 없는 것**

- **사실 주장의 근거로 쓸 수 없다.** 기간·시간·가격·예약 여부는 계층 1–4(공식·공공 API·
  예약 플랫폼·지도)에서만 확정한다. 블로그가 "9월까지 한다"고 해도 근거가 아니다.
- **상위 계층을 덮어쓸 수 없다.** 충돌하면 무조건 상위가 이긴다
  (`EVIDENCE_MODEL.md` Conflict Resolution).
- **단독으로 발행을 정당화할 수 없다.** 계층 5–6 근거만 가진 항목은 발행 불가.
- **후기 본문을 저장·재배포하지 않는다.** 플랫폼 ToS 준수.

### 협찬 오염을 전제로 다룬다

기술적으로 가능하다는 것과 믿을 만하다는 것은 다르다. 국내 블로그·SNS는 협찬 표기가 불완전한
경우가 많아, 언급량이 인기의 지표인지 집행 예산의 지표인지 구분되지 않는다.

따라서 계층 5–6 신호는 **단일 출처로 인정하지 않는다.** 서로 다른 유형의 소스 둘 이상이
같은 방향을 가리킬 때만 편집 판정의 가점으로 쓴다. 이는 `EVIDENCE_MODEL.md`가 이미 요구하는
소스 간 합의(agreement between sources)를 계층 5–6에 강제 적용하는 것이다.

### 결과: MVP가 답하는 "진짜 좋은가?"

- 공식 채널이 확정한 사실(기간·시간·가격·예약)의 **완전성** — 계층 1–2
- 지도 플랫폼의 **집계 지표** — 계층 4
- **복수 소스가 합의한 화제성 신호** — 계층 5–6, 가점 한정
- 편집자의 **명시적 판단**과 그 근거 — 계층 8

`DATA_MODEL.md`가 예시로 든 "Review-derived average stay"는 여전히 MVP에서 제외한다.
체류시간을 후기에서 추출하려면 본문 분석이 필요한데, 그건 본문 저장 금지와 충돌한다.

---

# 2. 파이프라인 — 어떻게 만드는가

## D-5. 추천은 배치 발행, API는 조회만

`SEQUENCE_DIAGRAM_SPEC.md` 1번 흐름(요청 시 동기 생성)을 **폐기**한다.

확정 흐름:

```
[배치·하루 1회+]  수집 → 정규화 → 검증 → 근거 → 편집 → QA → 발행
                                                              ↓
                                            recommendations 테이블에 기록
[요청 시]         GET /v1/recommendations → 발행된 행 조회 + 정렬만
```

근거: 요청마다 Editorial Engine을 돌리면 `ADR-003`의 편집 승인과 `WORKFLOW.md`의 QA 게이트가
무의미해지고, `SEQUENCE_DIAGRAM_SPEC.md` 자신의 지연 목표(<500ms)도 지킬 수 없다.
`ADR-004`의 "recommendations are temporary derived objects"와도 배치 쪽이 맞는다 —
파생물이라는 것은 매 요청 생성한다는 뜻이 아니라 언제든 재생성 가능하다는 뜻이다.

컨텍스트가 크게 바뀌면(비 시작 등) 재생성 배치를 다시 돌린다. 사용자 요청이 트리거가 아니다.

## D-6. 자동 발행 허용 — 사람은 예외만 처리

`EVIDENCE_MODEL.md`의 임계값을 채택하고, `EDITORIAL_SYSTEM.md`의 "Never automatic by default"와
`WORKFLOW.md`의 "Humans approve publication" 문구는 **폐기**한다. 근거: `ADR-002`가
"Human-only editorial workflow"를 확장 불가를 이유로 기각했다.

| confidence | 처리 |
|---|---|
| 95–100 | 자동 발행 |
| 80–94 | **hold 큐** → 사람 승인 필요 |
| < 80 | 자동 기각 |

추가로 confidence와 무관하게 사람 검토가 강제되는 경우:

- 근거 간 충돌이 미해소인 항목 (`EVIDENCE_MODEL.md` 충돌 해소 규칙)
- QA가 `WARNING`을 낸 항목
- 첫 30일간의 **모든** 발행 (품질 기준선 확보 후 자동 발행 활성화)

## D-7. 편집 상태 어휘 통일

`DATA_MODEL.md` 계열로 통일한다. `EVENT_SPEC.md`의 `EditorialApproved` 이벤트명과 맞고,
`AI_WORKER_SPEC.md`의 Chief Editor 출력(`APPROVE|HOLD|REJECT`)과도 대응한다.

```
candidate → approved | hold | rejected
approved  → (발행 후) archived
```

`ARCHITECTURE.md`의 `Publish`는 `approved`로 읽는다. 발행 여부는 `recommendations` 행의
존재 여부로 표현하며, 편집 상태값이 아니다.

## D-8. Experience Graph 제외, Nearby는 거리 계산

`DATA_MODEL.md`의 분류(Future Objects)를 따라 MVP에서 제외한다. `ARCHITECTURE.md`의 다이어그램은
장기 구조로 읽는다.

`UI_UX.md`의 Nearby Experiences / Nearby Inspiration은 `venues.lat/lng` 기반 반경 질의로
구현한다. 그래프 없이 충분하다.

---

# 3. 사용자 — 계정과 계측

## D-9. 계정 없음, 저장은 기기 로컬

`DATA_MODEL.md`가 `User Profile`을 MVP 제외로 분류했으므로 **계정을 만들지 않는다.**
Saved 화면은 브라우저 `localStorage`로 동작한다. 상세: `adr/ADR-010`.

- 로그인 없음 → `API_SPEC_v0.1.md`의 `POST/DELETE /v1/saved`는 MVP에서 **삭제**.
- 저장 지표는 익명 기기 ID로 서버에 이벤트만 남긴다(내용 아님, 행위만).
- Editor/Admin 역할만 실제 인증을 갖는다.

## D-10. Decision Rate 측정 대상

`ADR-007`의 성공 행동 중 예약(booking)은 MVP 제외 항목이므로 빠진다. 확정 분자:

```
Decision Rate = (길찾기 열기 + 공식사이트 열기 + 저장) / 추천 조회 세션
```

`PRD_v0.2.md`의 DAU 5만·MAU 100만은 **사업 목표**이고, `ADR-007`의 Decision Rate는 **제품
최적화 지표**다. 서로 다른 층위이며 충돌이 아니다. DAU를 올리기 위해 Decision Rate를 희생하는
변경은 하지 않는다.

## D-11. 광고는 랭킹과 구조적으로 분리

`PRODUCT.md`가 MVP에서 광고를 제외했고 `PRD_v0.2.md`는 MAU 100만 이후 도입이라 했다. 충돌은
아니나, `PRINCIPLES.md`의 "No hidden advertising / No ranking manipulation"을 나중에 지키려면
**지금 구조를 잡아야 한다.**

확정: 추천 랭킹 계산에 들어가는 입력에 상업적 필드를 두지 않는다. 스폰서 콘텐츠는 도입 시
`recommendations`가 아닌 별도 테이블·별도 슬롯으로 만들고 명시적으로 표시한다. 랭킹 함수가
스폰서 여부를 읽을 수 없게 한다.

---

# 3-A. 다국어 (2026-07-31 추가)

## D-13. 한국어가 원본, 나머지는 발행 시점에 번역해 저장

한/영/일/중 4개 언어를 지원한다. 버튼으로 전환한다.

**핵심 결정: 방문 시점 번역이 아니라 발행 시점 번역이다.**

브라우저에 번역 위젯을 붙이는 방식(방문할 때마다 기계번역)이 흔하지만 채택하지 않는다.
사용자가 보는 화면은 똑같지만 아래가 전부 달라진다.

| | 방문 시점 번역 | **발행 시점 번역 (채택)** |
|---|---|---|
| 검색 노출 | 번역문이 색인되지 않음 | `/en` `/ja` `/zh`가 각각 색인됨 |
| 비용 | 조회수 비례 | 항목당 1회. 하루 5–7건 |
| 품질 통제 | 불가 | 어색한 번역을 사람이 고칠 수 있음 |
| 사실 왜곡 | 날짜·가격이 틀려도 모름 | 검수 대상 |

콘텐츠 사이트에서 검색 유입은 초기 유통 경로다. 방문 시점 번역은 그걸 통째로 버린다.

## D-13-1. 저장 구조 — 컬럼이 아니라 테이블

`_ko`/`_en`처럼 언어를 컬럼으로 붙이면 4개 언어 × 필드마다 컬럼이 늘어난다. `translations`
테이블 하나로 바꿨다(`db/schema.sql`). 언어를 추가해도 스키마가 안 변한다.

- **한국어는 본체 테이블에** (`title_ko`, `why_today_ko` …) — 원본이다.
- **나머지 언어는 전부 `translations`에.** 한국어를 여기 넣으면 제약조건이 거부한다.
  정본이 둘이 되는 것을 막는다.
- 출처를 `official` / `machine` / `human`으로 구분한다. TourAPI가 주는 공식 영문 표기는
  `official`이고 기계번역보다 우선한다.

## D-13-2. 번역도 할루시네이션 게이트를 통과한다

기계번역이 **사실을 바꾸는 것**이 실제 위험이다. 날짜, 가격, 고유명사가 조용히 틀어진다.

- 번역 워커는 원문에 없는 고유명사·숫자를 만들 수 없다.
- 날짜·가격·시간은 **번역하지 않고 그대로 옮긴다.**
- 미검수 기계번역은 `translations`에서 조회 가능하다(전용 인덱스). 어드민에서 목록으로 본다.
- 노출은 막지 않는다. 1인 운영에서 검수를 발행 조건으로 걸면 다국어가 영원히 안 나간다.

`EDITORIAL_VOICE.md` §7은 원래 "영어는 번역이 아니라 같은 목소리로 다시 쓴다"였으나,
4개 언어를 1인이 다시 쓰는 것은 불가능하다. **한국어를 쓰고 나머지는 목소리를 지키도록
지시받은 번역**으로 개정한다.

# 3-B. 운영 (2026-07-31 추가)

## D-14. 1인 운영을 전제로 설계한다

편집 승인자는 1명이다 (`OPEN_QUESTIONS.md` Q2).

- 어드민에 담당자 배정·큐 점유·다중 사용자 충돌 처리를 만들지 않는다.
- `operators` 테이블과 역할 컬럼은 유지한다. 나중에 늘리는 것을 막지 않는다.

### 승인이 밀린 날은 어떻게 되는가

하루 5–7건을 매일 판정하는 것은 현실적으로 빠지는 날이 생긴다. **그날 사이트가 비면 안 되고,
미승인 항목이 나가서도 안 된다.**

확정 동작:

1. 오늘 승인된 추천이 없으면 **아직 유효한 이전 추천을 계속 보여준다.**
   기간 한정 경험은 며칠씩 지속되므로 어제 승인한 항목이 오늘도 유효하다.
2. 그 경우 `whyToday`의 컨텍스트 부분(날씨 등)은 오늘 기준으로 재계산하되,
   **편집 문구 자체는 승인된 것을 그대로 쓴다.** 승인 안 된 문장은 절대 나가지 않는다.
3. 유효한 항목이 하나도 없으면 발행 수가 5개 미만이어도 그대로 낸다.
   **채우려고 미승인 항목을 밀어넣지 않는다.**

`ADR-003`의 "Publication is earned"는 이 지점에서 지켜진다.

## D-15. 규칙은 후보를 좁히고, 무엇을 낼지는 사람이 정한다

2026-07-31 실수집(19,491행)에서 **오늘 진행 중인 항목이 242건** 나왔다. 발행량은
문제가 아니다. 문제는 그중 무엇을 내느냐다.

마감 임박 순으로 뽑아 보니 구립도서관 월간 북큐레이션과 서울시립미술관 기획전이
같은 무게로 올라왔다. **데이터에 유명도 신호가 없기 때문이다.** 서울시 API는 규모도
관람객 수도 화제성도 주지 않고, `ADR-001`상 그런 값은 지어낼 수 없다.

확정:

1. **규칙은 좋은 것을 고르지 않는다. 골고루 남긴다.** 선정 기준은 유명도가 아니라
   다양성이다. 구현은 `src/services/editorial/shortlist.ts` 한 곳에 있다.
2. 하루 후보는 **30건**으로 좁힌다. 242건을 매일 훑는 것은 1인 운영에서 지속
   불가능하다 (`D-14`). 30건은 훑을 수 있는 양이다.
3. 그중 **발행할 5–7건은 사람이 고른다** (`D-3`, `D-6`).

다양성 규칙:

| 축 | 규칙 | 이유 |
|---|---|---|
| 건물 | 한 건물당 1건 | 같은 건물 목록은 추천이 아니라 시간표다 |
| 분류 | 한 분류가 1/3을 넘지 않음 | 실데이터에서 `workshop`이 39%였다 |
| 자치구 | 한 구가 1/5을 넘지 않음 | 한 동네에 몰리면 "어디 가지"의 답이 못 된다 |
| 시점 | 오늘 진행 중 14 / 오늘 마감 5 / 이번 주 마감 6 / 갓 시작 5 | 아래 참조 |

### 마감 임박은 최우선이 아니다

초판은 30자리 중 20을 마감 임박에 줬다. **역선택이었다.**

좋은 기획전은 대개 기간이 길고, 하루짜리 프로그램은 대개 작다. 마감 임박 순 정렬은
사실상 "짧은 행사 우선"이고, 그래서 구립도서관 월간 프로그램이 목록 상단을 차지했다.
더 나빴던 것은 **기간이 긴 항목을 후보에서 아예 뺐다는 점이다** — 규칙이 "왜 오늘인가"
문장을 못 만든다는 이유였는데, 그 결과 두 달짜리 미술관 기획전이 큐에 오르지 못했다.

고친 내용:

1. **오늘 진행 중이면 전부 후보다.** 마감이 멀다고 빼지 않는다.
2. 목록의 주력은 마감이 아니라 **오늘 볼 수 있는 것**이다. 마감은 이유 중 하나일 뿐이다.
3. 같은 칸 안에서는 **기간이 긴 것을 위로** 둔다. 유명도 신호가 없는 대신 기간은 있고,
   두 달 거는 기획전과 하루 프로그램 사이에 규모 차이가 있는 것은 대체로 사실이다.
   완벽한 대리 지표는 아니다 — 짧고 훌륭한 공연이 밀린다. 그래서 이건 **순위일 뿐
   판정이 아니며**, 화면에 "규모가 크다"고 쓰지 않고, 최종 선택은 사람이 한다.

### 문구 없는 후보를 허용한다

규칙이 만들 수 있는 문장은 마감·시작에서 나오는 것뿐이다. 오늘 진행 중이지만 마감이
한참 남은 기획전은 규칙이 할 말이 없다.

그래서 `editorial_proposals.why_today_ko`를 nullable로 바꾸고, 대신 **승인된 것은 반드시
문구를 갖도록** DB 제약으로 강제했다 (`editorial_approved_needs_why`). 근거 없이 이유를
지어내는 대신 사람이 쓴다. 이 제약이 있는 한 문구 없는 항목은 발행될 수 없다.

**건물 판정은 어림짐작이다.** `PLACE`에 층·호실이 섞여 오기 때문에(`마포구립서강도서관
4층 어린이자료실 내 해봄`) 이름을 잘라 묶는다. 이 값은 **다양성 계산에만 쓰고 화면에
나가지 않는다.** 장소 이름은 원문 그대로 저장하고 표시한다 — 잘라낸 이름을 사실로
쓰면 그건 지어낸 주소다.

### 하지 않기로 한 것

구립도서관·주민센터 정기 프로그램을 규칙으로 제외하는 방안은 채택하지 않았다.
편집 방침을 코드에 굳히는 일인데, 아직 그 방침을 뒷받침할 운영 경험이 없다.
승인 화면에서 실제 후보를 며칠 훑어본 뒤에 다시 판단한다.

# 4. 태그 체계

`PRD_v0.2.md`의 6축과 `UI_UX.md` Explore의 축이 달랐다. 아래로 통일한다.
`experiences.tags`가 아니라 `experience_tags` 조인 테이블로 저장한다 (`db/schema.sql`).

| 축 (`axis`) | 값 | 출처 |
|---|---|---|
| `category` | 팝업 / 전시 / 공연 / 축제 / 마켓 / 시즌 | PRD + `DATA_MODEL.md` |
| `companion` | 혼자 / 데이트 / 친구 / 가족 / 아이와 | PRD 상황 |
| `mood` | 힐링 / 감성 / 사진 / 쇼핑 / 문화 / 액티브 | PRD 분위기 + UI_UX mood |
| `condition` | 실내 / 실외 / 무료 / 예약필수 / 영어가능 / 주차가능 / 반려동물 | PRD 조건 |
| `duration` | 30분 / 1시간 / 2시간 / 반나절 | PRD 시간 |
| `weather` | 비오는날 / 더운날 / 추운날 / 야간 | PRD 날씨 |
| `area` | 서울 25개 자치구 | UI_UX Area |

**태그는 근거가 아니다.** AI가 생성하고(`AI_SYSTEM.md` Classification Worker), 사실 주장을
담지 않으며, `Truth Engine` Level 3(Editorial Inference) 이하로 취급한다. 태그만으로는
아무것도 발행되지 않는다.

`weather` 축은 Experience의 고정 속성이고, 오늘의 날씨는 Context Snapshot이다. 둘을 혼동하지
않는다 (`ADR-006`).

---

# 5. API 계약

`API_SPEC_v0.1.md`(평면 에러 + 최상위 `nextCursor`)와 `OPENAPI_SPEC_GUIDE_v1.0.md`
(`{data,meta,links}` + 중첩 에러)가 충돌했다.

**`OPENAPI_SPEC_GUIDE_v1.0.md` 형식을 채택한다.** 버전이 높고, `meta`에 페이지네이션 외
정보를 담을 여지가 있다. 전체 계약은 `API_v1.md`.

---

# 6. Context 입력 소스

`ADR-006`의 Context Snapshot 항목 중 MVP 채택 범위:

| 항목 | MVP | 소스 |
|---|---|---|
| 날짜·요일·시간 | ✅ | 서버 시계 (Asia/Seoul) |
| 계절 | ✅ | 날짜에서 파생 |
| 공휴일 | ✅ | 한국천문연구원 특일 정보 API |
| 날씨·기온 | ✅ | 기상청 단기예보 API |
| 종료 임박 | ✅ | `experiences.end_date` 계산 |
| 혼잡도(Crowd levels) | ❌ | 신뢰할 공개 소스 없음 |
| 임시 공지(Advisories) | ❌ | 자동 수집 불가, 편집자 수동 입력으로 대체 |

상세는 `SOURCES.md`.

---

# 7. 이 결정들이 폐기하는 문서 구절

구현 시 아래 구절은 따르지 않는다. 원문은 이력으로 보존한다.

| 문서 | 폐기 구절 | 대체 |
|---|---|---|
| `PRD_v0.2.md` | Layer 2 중 Instagram·Threads 수집 | D-4 (합법적 경로 없음) |
| `PRD_v0.2.md` | Proof를 근거의 토대로 두는 구조 | D-4 (계층 5–6 신호로 강등) |
| `PRD_v0.2.md` | 오늘 서울 TOP 20 | D-3 (5~7개 시작) |
| `EDITORIAL_SYSTEM.md` | "Publication is earned. Never automatic by default." | D-6 |
| `WORKFLOW.md` | "Humans approve publication." | D-6 |
| `SEQUENCE_DIAGRAM_SPEC.md` | 1번 흐름의 요청 시 Editorial 랭킹 | D-5 |
| `API_SPEC_v0.1.md` | 평면 에러 형식, 최상위 `nextCursor` | D-12 (`API_v1.md`) |
| `API_SPEC_v0.1.md` | `POST/DELETE /v1/saved` | D-9 |
| `UI_UX.md` | 하단 내비게이션의 Explore 탭 | D-2 |
| `UI_UX.md` | Home의 Trending | D-2 |
| `ENGINEERING_STANDARDS.md` | `/apps/mobile` | D-1 |
| `ARCHITECTURE.md` | Editorial Engine 출력 `Publish` | D-7 (`approved`) |
| `DATABASE_SPEC_v1.0.md` | 테이블 정의 전반 | `db/schema.sql` |
