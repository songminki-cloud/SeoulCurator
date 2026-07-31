# API_v1.md

> Version: v1.0
> `API_SPEC_v0.1.md`와 `OPENAPI_SPEC_GUIDE_v1.0.md`의 응답 형식 충돌을 해소한 확정 계약이다
> (`DECISIONS.md` D-12). 두 원본 문서는 이력으로 보존한다.

## 규약

- REST over HTTPS, JSON only
- 언어는 `lang` 파라미터로 받는다: `ko`(기본) · `en` · `ja` · `zh`.
  한국어 외에는 `translations` 테이블에서 채우고, 번역이 없는 필드는 **한국어 원문으로
  폴백**한다(빈 값을 내지 않는다). 응답에 `lang`과 폴백 여부를 표시한다.
- 웹 라우트는 `/`(한국어) · `/en` · `/ja` · `/zh`로 분리한다. 언어 버튼은 라우트를 전환한다.
  각 라우트가 독립적으로 색인되도록 `hreflang`을 상호 선언한다 (`DECISIONS.md` D-13).
- Base path `/v1`
- 식별자 UUID v4, 시각 RFC3339 (`Asia/Seoul` 기준 값도 UTC로 직렬화)
- 커서 페이지네이션
- 경로는 소문자·하이픈

## 응답 봉투

`OPENAPI_SPEC_GUIDE_v1.0.md` 형식을 채택한다.

**성공**

```json
{
  "data": { },
  "meta": { "nextCursor": "…", "hasNext": true, "count": 7 },
  "links": { "self": "/v1/recommendations" }
}
```

목록은 `data`가 배열이다. 단건은 객체다. `meta`는 목록에만 붙는다.

**실패**

```json
{
  "success": false,
  "error": { "code": "RESOURCE_NOT_FOUND", "message": "Requested resource does not exist." }
}
```

에러 코드는 대문자 스네이크. HTTP 상태는 `ENGINEERING_STANDARDS.md` 목록을 따른다
(200 / 201 / 400 / 401 / 403 / 404 / 409 / 429 / 500).

## 인증

- 공개 엔드포인트는 인증 없음. **MVP에 사용자 계정이 없다** (`ADR-010`).
- 관리 엔드포인트만 `Authorization: Bearer <token>`. 역할은 `editor`, `admin`.
- `API_SPEC_v0.1.md`의 `Public` / `User` 역할 구분은 폐기.

---

# 공개 엔드포인트

## `GET /v1/recommendations`

오늘 발행된 추천을 반환한다. **생성하지 않는다** — 배치가 발행한 행을 읽을 뿐이다
(`DECISIONS.md` D-5).

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `lang` | — | `ko`(기본) \| `en` \| `ja` \| `zh` |
| `lat`, `lng` | — | 있으면 `nearby` 섹션을 채우고 각 항목에 `distanceM`을 붙인다. **순위는 바꾸지 않는다** |
| `limit` | — | 기본 7, 최대 20 (`DECISIONS.md` D-3) |
| `cursor` | — | 커서 |

위치는 정렬 기준이 아니라 부가 정보다. 편집이 정한 순위를 위치로 뒤집으면 개인화가 되고,
개인화는 Non-Goal이다.

```json
{
  "data": {
    "date": "2026-07-31",
    "context": { "weather": "rain", "temperatureC": 27.4, "isHoliday": false },
    "picks": [
      {
        "recommendationId": "…",
        "experienceId": "…",
        "slug": "seoul-museum-summer",
        "title": "…",
        "whyToday": "이번 주말이 마지막이다.",
        "heroImage": { "url": "…", "alt": "…" },
        "keyFacts": {
          "venue": "…", "district": "종로구",
          "period": { "start": "2026-06-01", "end": "2026-08-03" },
          "price": { "min": 0, "max": 0, "isFree": true },
          "reservationRequired": false
        },
        "evidenceSummary": [
          { "claim": "8월 3일 종료", "sourceProvider": "공식 홈페이지", "collectedAt": "…" }
        ],
        "tags": [{ "axis": "mood", "code": "culture", "label": "문화" }],
        "badges": ["ending_soon"],
        "actions": { "navigation": true, "officialWebsite": true }
      }
    ],
    "endingSoon": [ ],
    "nearby": [ ]
  },
  "meta": { "nextCursor": null, "hasNext": false, "count": 7 }
}
```

**노출하지 않는 것** (`API_SPEC_v0.1.md` Non-Goals + `UI_UX.md` 카드 규격): confidence 수치,
내부 랭킹 신호, 편집 초안, 원장 이력, AI 프롬프트, "AI generated" 표기.

`evidenceSummary`는 예외다. 근거는 감춰지지 않는다 — `EVIDENCE_MODEL.md`가 "Internal
algorithms remain hidden. Evidence does not."라고 못박았다. 다만 confidence 점수는 내부값이다.

## `GET /v1/experiences/{id}`

`id`는 UUID 또는 slug. 정본 사실을 반환한다. 편집 메타데이터는 포함하지 않는다.

## `GET /v1/experiences?ids=a,b,c`

Saved 화면 전용 일괄 조회 (`ADR-010`). 클라이언트가 로컬에 보관한 ID를 넘기면 **현재 사실**을
돌려준다. 종료된 항목은 `status: "ended"`로 표시되어 오래된 저장 항목이 그대로 보이는 일이 없다.

최대 100개.

## `GET /v1/search`

경험을 검색한다. 추천이 아니라 경험이 대상이다.

| 파라미터 | 설명 |
|---|---|
| `q` | 텍스트 질의 |
| `category` | `experience_category` |
| `area` | 자치구 |
| `tags` | 축:코드 쉼표 구분 (`mood:healing,condition:indoor`) |
| `date` | 해당 날짜에 진행 중인 항목만 |
| `cursor`, `limit` | 페이지네이션 |

`UI_UX.md`의 Explore 축(테마·지역·분위기·시간·가족·데이트)은 `tags` 파라미터로 흡수했다
(`DECISIONS.md` D-2).

## `POST /v1/events`

계측 수집. 인증 없음, 개인정보 없음 (`ADR-010`).

```json
{
  "anonDeviceId": "클라이언트 생성 난수",
  "sessionId": "…",
  "action": "open_navigation",
  "recommendationId": "…",
  "surface": "detail"
}
```

`action`은 `view` \| `open_navigation` \| `open_official` \| `save` \| `unsave`.
201을 반환하고 본문은 비운다. 레이트 리밋 적용.

## MVP에서 제거된 엔드포인트

| 엔드포인트 | 사유 |
|---|---|
| `POST /v1/saved` | 계정 없음. 저장은 기기 로컬 (`ADR-010`) |
| `DELETE /v1/saved/{id}` | 동일 |
| `GET /v1/saved` | 동일. `GET /v1/experiences?ids=` 로 대체 |

---

# 관리 엔드포인트 (`editor` / `admin`)

| 메서드 | 경로 | 용도 |
|---|---|---|
| `GET` | `/v1/admin/proposals?status=hold` | 사람 승인이 필요한 큐 (`DECISIONS.md` D-6) |
| `POST` | `/v1/admin/proposals/{id}/decide` | `approved` \| `hold` \| `rejected` + 사유 필수 |
| `GET` | `/v1/admin/experiences/{id}/evidence` | 근거·원장 이력 조회 |
| `POST` | `/v1/admin/experiences` | 편집자 수동 등록 (`SOURCES.md` 1-3) |
| `PATCH` | `/v1/admin/experiences/{id}` | 사실 수정. 원장에 사유와 함께 기록 |
| `DELETE` | `/v1/admin/experiences/{id}` | soft delete (`status: archived`) |
| `GET` | `/v1/admin/qa?state=FAIL` | QA 실패 목록 |
| `POST` | `/v1/admin/jobs/{name}/run` | 배치 수동 실행 |

판정에는 **사유가 필수**다. 사유 없는 판정은 400. `EDITORIAL_SYSTEM.md`와 `ADR-005`가
요구하는 감사 가능성의 최소 조건이다.

---

# 버전 관리

호환성을 깨는 변경은 `/v2`를 만든다. 선택 필드 추가는 깨는 변경이 아니다.
`JSON_SCHEMA_PACK_SPEC_v1.0.md`의 호환성 정책을 그대로 따른다.
