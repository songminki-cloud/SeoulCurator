# OPEN_QUESTIONS.md

> 문서 17종을 대조해 발견한 미결 사항. 구현 전 확정이 필요한 것부터 정렬했다.
> 이 문서는 정본이 아니라 **정본에 대한 질문 목록**이다. 답이 정해지면 해당 문서를
> 고치고 여기서 지운다.

## 문서 권위 순서 (가정)

같은 주제를 여러 문서가 다르게 말할 때 무엇을 따를지 아직 명시된 규칙이 없다.
날짜와 상태로 추정한 순서는 다음과 같으며, **확정 필요**하다.

1. `adr/` — ADR-001~005. 2026-07-31, `Status: Accepted`. 가장 최신이고 유일하게 확정 상태다.
2. `README.md` 외 v0.1 문서셋 — SSOT로 자칭하나 전부 `Draft`.
3. `PRD_v0.2.md` — 버전 번호는 높지만 v0.1 문서셋 및 ADR과 여러 지점에서 어긋난다.
   비전 문서로 보이며, 아래 B·D는 후속 문서가 이미 뒤집은 것으로 읽힌다.

---

## A. 플랫폼·기술 스택 미정 (최우선)

어떤 문서에도 언어·프레임워크·DB·호스팅·배포 방식이 없다.

- `UI_UX.md`는 "Open App", 하단 내비게이션 4탭, "Admin is a separate internal
  application"이라 하여 **모바일 앱**을 전제하는 것처럼 읽힌다. 네이티브인지 웹앱인지
  PWA인지 명시가 없다.
- Primary KPI가 Decision Rate(길찾기·공식사이트·저장 클릭률)이므로 **이벤트 트래킹이
  필수**다. 정적 사이트로는 측정이 불가능하다.
- `DATA_MODEL.md`의 전 객체 버전 관리 + `ADR-005`의 append-only 원장은 관계형 DB와
  시간 축 질의를 요구한다.

**확정 필요**: 클라이언트 형태(네이티브/웹/PWA), 백엔드 스택, DB, 호스팅.

## B. MVP에서 "진짜 좋은가?(Proof)"를 무엇으로 답하는가

- `PRD_v0.2.md` Layer 2는 Instagram·Threads·YouTube·블로그 자동 수집을 Proof DB의
  핵심으로 둔다.
- `WORKFLOW.md` Stage 1은 소셜을 `Social platforms (future)`로 미룬다.
- `EVIDENCE_MODEL.md` 신뢰 계층에서 소셜은 8단계 중 6위, `ADR-001`은
  "Review-driven recommendations"를 근거의 토대로 삼는 것을 **명시적으로 기각**했다.

후속 문서가 PRD를 뒤집은 것으로 보인다. 그렇다면 MVP의 Proof는 공식 출처·공공 API·
지도·예약 플랫폼에서 나오는 사실 근거뿐이고, `DATA_MODEL.md`가 예시로 든
"Review-derived average stay" 같은 항목의 출처가 사라진다.

**확정 필요**: MVP에서 후기 기반 근거를 쓰는가. 쓴다면 어느 소스에서 어떤 방법으로
가져오는가(구글맵 Places API는 리뷰 노출이 제한적이고, 네이버는 공개 리뷰 API가 없다).

## C. 자동 발행 허용 여부 — 문서 간 정면 충돌

| 문서 | 내용 |
|---|---|
| `EVIDENCE_MODEL.md` | confidence 95–100 → **Auto publish**, 80–94 → 편집 검토, 80 미만 → 기각 |
| `EDITORIAL_SYSTEM.md` | "Publication is earned. **Never automatic by default.**" |
| `WORKFLOW.md` | "Humans approve publication. AI prepares it." |
| `ADR-002` | "Human-only editorial workflow" **기각** — 확장되지 않는다는 이유 |

ADR-002가 최신·확정이므로 "사람은 예외 처리만"으로 읽는 것이 자연스럽다. 그러나
`EDITORIAL_SYSTEM.md`/`WORKFLOW.md`의 문구는 그대로 두면 매일 사람이 발행을 승인해야
한다는 뜻이 되어, 일일 편집 사이클의 인력 소요가 완전히 달라진다.

**확정 필요**: 95점 이상 자동 발행을 허용하는가. 허용한다면 위 두 문서의 문구를 고쳐야 한다.

## D. Experience Graph — MVP 포함 여부 충돌

- `ARCHITECTURE.md`는 Experience Graph를 **핵심 시스템 다이어그램 안**에 둔다.
- `DATA_MODEL.md`는 `Experience Graph Edge`를 **Future Objects(MVP 제외)**로 분류한다.
- 그런데 `UI_UX.md`의 Detail 화면에는 `Nearby Experiences`가, Home에는
  `Nearby Inspiration`이 있다. 둘 다 그래프의 Nearby 관계를 필요로 한다.

**확정 필요**: MVP에 그래프를 넣는가, 아니면 Nearby를 단순 거리 계산으로 대체하는가.

## E. 편집 상태 용어가 문서마다 다름

| 문서 | 상태 값 |
|---|---|
| `DATA_MODEL.md` | Candidate / **Approved** / Hold / Rejected / Archived |
| `WORKFLOW.md` | Candidate / Hold / Reject |
| `ARCHITECTURE.md` | **Publish** / Hold / Reject |

`Approved`와 `Publish`가 같은 상태인지 다른 상태인지 불명확하다. 스키마를 짜기 전에
하나로 통일해야 한다.

## F. Explore 화면 — 내비게이션에는 있고 MVP 범위에는 없음

`UI_UX.md` 하단 내비게이션은 Home / **Explore** / Search / Saved 4탭인데,
`PRODUCT.md`와 `README.md`의 MVP Included에는 Explore가 없다(Home / Search / Detail /
Saved / Admin).

**확정 필요**: Explore를 MVP에 넣는가.

## G. AI 태그 체계가 데이터 모델에 없음

`PRD_v0.2.md`는 6개 축(카테고리·상황·분위기·조건·소요시간·날씨)의 태그 체계를 정의하고,
`AI_SYSTEM.md`의 Classification Worker는 Tags를 생성한다고 되어 있다. 그러나
`DATA_MODEL.md`의 Experience 객체에는 `tags` 필드가 없고 `metadata`만 있다.
`UI_UX.md` Explore의 분류 축(Theme/Area/Mood/Time/Family/Date)도 PRD 태그 축과 다르다.

**확정 필요**: 태그 정본 축과 `Experience` 스키마 반영.

## H. Context 입력 소스 미지정

Context Engine은 날씨·계절·공휴일·시간을 소비하지만, 어느 문서의 수집 소스 목록에도
기상·공휴일 데이터 제공자가 없다. `ADR-006`의 Context Snapshot은 여기에
`Crowd levels`, `Operating status`, `Temporary advisories`까지 추가하는데, 이 셋은
실시간 소스가 필요하고 국내에서 공개 API로 구하기 어려운 항목이다.

**확정 필요**: 기상청·공휴일 API 등 구체 제공자, 그리고 혼잡도·임시공지를 MVP에
넣을지 여부.

## I. 미확보 문서

`README.md`가 목록에 올렸으나 아직 받지 못한 문서: `API_SPEC.md`, `ROADMAP.md`.

(`EVIDENCE_MODEL.md`, `EDITORIAL_SYSTEM.md`는 README 목록에 없으나 실제로 존재한다.
README의 문서 목록을 갱신해야 한다.)

## J. 운영 규모 현실성 (확인용)

`PRD_v0.2.md`는 매일 **TOP 20** 발행을 MVP로 잡는다. 여기에 걸린 요구사항은:
전 항목 근거 추적, confidence 산출, 편집 다양성 규칙, QA 통과, 만료 아카이빙,
그리고 `EDITORIAL_SYSTEM.md`의 Surprise Rule(90% 신뢰 + 10% 의외성).

`UI_UX.md`는 동시에 "이상적인 여정은 1분 이내", "endless feeds 지양", "generic
rankings 지양"을 요구한다. 매일 20개를 채우는 것과 결정 마찰을 줄이는 것이 서로를
밀어낼 수 있다.

**확인 필요**: 초기 발행 수를 20개보다 적게(예: 5–7개) 시작하는 것을 검토할 만하다.
이건 충돌이 아니라 제안이다.

## K. Decision Rate에서 측정 가능한 행동 (MVP 한정)

`ADR-007`은 성공 행동의 예로 길찾기·공식사이트·저장과 함께
`Starting a booking flow`를 든다. 그러나 예약은 MVP 제외 항목이다. 따라서 MVP에서
실제로 계측 가능한 분자는 **길찾기 열기 / 공식사이트 열기 / 저장** 셋뿐이다.

또한 `PRD_v0.2.md`는 사업 목표로 DAU 5만·MAU 100만을 잡는데, `ADR-007`은 DAU를
"주의(attention)를 재는 지표"로 분류하고 직접 최적화 대상에서 뺀다. 사업 목표와
제품 최적화 지표를 분리해 읽으면 충돌은 아니나, 문서에 그 구분을 적어두는 편이 낫다.

## L. Surprise Rule과 근거 기준의 관계

`EDITORIAL_SYSTEM.md`의 10% "unexpected discoveries"가 근거 기준을 낮춘다는 뜻은
아닐 것이나, 명시가 없다. 의외성은 **인지도가 낮다**는 뜻이지 **근거가 약하다**는
뜻이 아님을 문서에 박아두는 편이 안전하다.
