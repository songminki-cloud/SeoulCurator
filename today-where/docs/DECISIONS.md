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

## D-4. MVP에서 근거는 사실 중심 — 소셜 수집 없음

`PRD_v0.2.md` Layer 2(Instagram·Threads·YouTube 자동 수집)는 **MVP에서 채택하지 않는다.**
`WORKFLOW.md`가 소셜을 `(future)`로 미뤘고, `ADR-001`이 review-driven recommendation을
근거의 토대로 삼는 것을 명시적으로 기각했다. 플랫폼 ToS 리스크도 크다.

**MVP의 "진짜 좋은가?"는 다음으로 답한다:**

- 공식 채널이 확정한 사실(기간·시간·가격·예약)의 **완전성** 자체가 신뢰 신호다.
- 지도 플랫폼의 **집계 지표**(평점, 리뷰 수 — 리뷰 본문이 아니라 숫자). API 허용 범위 내에서만.
- 편집자의 **명시적 판단**과 그 근거.

`DATA_MODEL.md`가 예시로 든 "Review-derived average stay"는 MVP에서 제외한다. 출처가 없다.

소셜·후기 기반 Proof는 Phase 2 이후 과제로 남긴다. 이 축소는 제품의 절반을 미루는 결정이므로
**명시적으로 기록해둔다** — MVP는 "진짜 하나?(Fact)"에 강하고 "진짜 좋은가?(Proof)"에 약하다.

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
| `PRD_v0.2.md` | Layer 2 소셜 자동 수집 | D-4 |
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
