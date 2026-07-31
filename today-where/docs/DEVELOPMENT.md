# DEVELOPMENT.md

로컬에서 띄우고 고치는 법.

## 필요한 것

- Node 20+ (개발은 22에서 했다)
- PostgreSQL 16

## 처음 한 번

```bash
git clone <repo> && cd SeoulCurator/today-where   # ← 실행 위치가 여기다
npm install
cp .env.example .env      # DATABASE_URL 채우기

createdb todaywhere
psql "$DATABASE_URL" -f db/schema.sql   # 스키마 정본은 이 SQL이다
npx prisma db pull                       # SQL → prisma/schema.prisma
npx prisma generate                      # 타입 생성
```

**시드와 실제 수집은 같이 쓰지 않는다.** `npm run db:seed`는 화면을 확인하려고 만든
가상 데이터다. 실제 데이터를 넣을 거라면 시드를 돌리지 말 것 — 승인 큐에서 진짜와
가짜가 섞이고, 화면상 구분이 안 된다.

이미 섞였다면 **`DELETE`로는 못 지운다.** `evidence_ledger`가 append-only라 트리거가
거절한다 (`ADR-005`). 원장은 실수로도 지워지지 않아야 하므로 이건 의도된 동작이다.
DB를 통째로 다시 만든다.

```bash
dropdb todaywhere && createdb todaywhere
psql "$DATABASE_URL" -f db/schema.sql
```

## 매일

```bash
npm run dev        # http://localhost:3000
npm run check      # 타입 + 린트 + 단위 테스트
npx playwright test
```

## 실제 데이터 수집

시드는 가상 데이터다. 진짜 데이터는 수집 CLI로 넣는다.

**`--dry-run`은 DB가 없어도 돈다.** Postgres도 `prisma generate`도 필요 없다.
필요한 건 `npm install`과 `.env`의 `SEOUL_CULTURAL_EVENT_KEY` 둘뿐이다. DB를 건드리는
모듈은 실제로 적재할 때만 불러오게 해 뒀다.

```bash
# 1) 첫 실행은 반드시 DB에 쓰지 않고, 원본을 저장하면서 확인한다
npm run collect -- --dry-run --save-raw tests/fixtures/seoul-event.json

# 파서가 원본 필드를 제대로 짚었는지 볼 때
npm run collect -- --dry-run --inspect

# 2) 미리보기가 말이 되면 적재한다
npm run collect -- --limit 2000

# 3) 적재된 것에서 규칙 기반 편집 후보를 만든다 (승인은 사람이 한다)
npm run collect -- --propose

# 네트워크 없이 파서만 확인할 때
npm run collect -- --from-file tests/fixtures/seoul-event.json --dry-run
```

**이 컨테이너에서는 돌지 않는다.** 개발 환경의 게이트웨이가 `openapi.seoul.go.kr`,
`apis.data.go.kr` 로의 외부 호출을 막는다. 수집은 로컬 머신에서 실행할 것.

**파서는 실제 응답 300행으로 확인했다** (2026-07-31). 기간·장소·좌표·공식 링크가
300행 전부에서 읽혔다. 다만 `--inspect`가 알려주듯 정규화 성공이 매핑 정확을
뜻하지는 않는다 — 분류(`CODENAME`)를 잘못 짚으면 전부 '전시'로 떨어지고 그건
에러 없이 지나간다.

**이 데이터셋은 2만 행에 가깝고 과거 행사가 섞여 있다.** 정렬 순서를 우리가 지정할
수 없어서, 앞쪽 몇백 행만 받으면 오늘 진행 중인 것이 하나도 안 걸릴 수 있다.
1,000행씩 나눠 넓게 받아 우리 쪽에서 거른다.

수집기가 지키는 것:

- 금액을 파싱해 만들어내지 않는다. "무료"만 0으로 두고 나머지는 비운다.
- 서울 범위를 벗어난 좌표는 한 번 뒤집어 보고, 그래도 벗어나면 버린다.
- 기간·장소·좌표 중 하나라도 없으면 발행 후보로 올리지 않는다.
- 모든 근거 생성은 사유와 함께 원장에 남는다 (`ADR-005`).
- 만든 편집 후보는 `status='candidate'`다. **자동 승인하지 않는다** (`D-6`).

## 승인 화면

수집한 후보는 승인해야 화면에 나간다 (`D-6`, `D-15`).

```bash
npm run collect -- --propose     # 후보 생성 (status=candidate)
npm run dev                      # http://localhost:3000/admin
```

`.env`에 `ADMIN_PASSWORD`가 있어야 들어갈 수 있다. 계정 테이블도 세션 저장소도 없다 —
운영자가 한 명이기 때문이다 (`D-14`). 쿠키는 만료시각과 그 HMAC 서명뿐이고 서버에
아무것도 저장하지 않는다.

**문구가 비면 승인할 수 없다.** 규칙이 만들 수 있는 문장은 마감·시작에서 나오는
것뿐이라, 진행 중인 기획전은 문구 칸이 비어 있다. 직접 써야 승인 버튼이 통과한다.
서비스 계층과 DB 제약 두 곳에서 막는다 — 코드를 우회해도 DB가 거절한다.

어드민은 다국어 대상이 아니고 색인되지 않는다 (`noindex`). 미들웨어의 로케일
재작성에서도 제외된다.

## 구조

```
src/
├── app/[locale]/       화면. 한국어는 /, 나머지는 /en /ja /zh
├── app/api/            공개 API (API_v1.md)
├── components/         화면 조각
├── lib/                로케일, 포맷, 저장, 계측
├── app/admin/          승인 큐 (한국어 전용, noindex)
├── services/           도메인 모듈 (ADR-008)
│   ├── collection/     외부 소스 수집 · 정규화 · 적재
│   ├── editorial/      후보 선정(shortlist) · 문구 생성(rules) · 승인(queue)
│   ├── experience/
│   └── recommendation/
└── middleware.ts       접두사 없는 경로를 /ko로 재작성

db/schema.sql           ← 스키마 정본
scripts/collect.ts      수집 CLI
prisma/seed.ts          개발용 가상 데이터
tests/unit/             vitest
tests/e2e/              playwright
```

## 지켜야 할 규칙

**스키마는 `db/schema.sql`이 정본이다.** `prisma/schema.prisma`는 여기서 생성된
파일이므로 손으로 고치지 않는다. 스키마를 바꾸려면 SQL을 고치고 `db pull`을 다시 돈다.
마이그레이션은 forward-only이며 병합된 뒤에는 수정하지 않는다
(`ENGINEERING_STANDARDS.md`).

**모듈은 다른 모듈의 테이블을 직접 읽지 않는다** (`ADR-008`). `services/` 아래 각 모듈은
자기 테이블만 다루고, 밖으로는 타입이 붙은 함수만 노출한다.

**추천은 조회만 한다** (`DECISIONS.md` D-5). 화면과 API는 발행된 `recommendations` 행을
읽을 뿐이고, 만드는 것은 배치의 일이다. 요청 처리 중에 추천을 생성하는 코드를 넣지 않는다.

**미승인 항목은 나가지 않는다** (`DECISIONS.md` D-6, D-14). 추천 질의에는 항상
`editorial_proposals.status = 'approved'` 조건이 붙는다. 이 조건을 빼는 변경은
제품 원칙을 깨는 변경이다.

**내부값을 노출하지 않는다** (`API_v1.md`). confidence, 랭킹 신호, 편집 초안, 원장 이력,
"AI generated" 표기는 화면에 나가지 않는다. 근거(evidence)는 예외 — 감추지 않는다.

## 시드 데이터

`prisma/seed.ts`의 항목은 **검증된 실제 장소가 아니다.** 화면과 파이프라인을 확인하기
위한 가상 데이터이며, `NODE_ENV=production`에서는 실행이 막혀 있다.

문구는 `EDITORIAL_VOICE.md`의 말투로 썼다. 실제 워커가 만들 문장이 어떤 모양이어야
하는지 눈으로 확인하기 위해서다.

## 테스트가 지키는 것

E2E는 화면이 예쁜지가 아니라 **원칙이 지켜지는지**를 본다:

- 미승인 항목이 노출되지 않는가
- 근거가 보이는가, 내부값이 감춰지는가
- 번역이 없을 때 빈 값이 아니라 한국어로 떨어지는가
- 상세에서 "왜 오늘인가"가 제목보다 먼저 오는가
- 저장이 서버를 거치지 않는가

## 알려진 환경 이슈

**스크린샷으로 레이아웃을 판단하지 말 것.** 이 컨테이너의 headless Chromium은
`--window-size`를 무시하고 500px로 렌더한다. `chrome --screenshot`으로 좁은 화면을
확인하면 실제로는 멀쩡한 레이아웃이 잘려 보인다. 폭 관련 확인은 Playwright의
기기 프로필(`--project=mobile`)로 한다.

**빌드 후에는 서버를 반드시 재시작한다.** `next build`가 `.next`를 덮어쓰므로
기존 서버가 참조하던 CSS 해시가 사라져 스타일이 통째로 빠진 화면이 나온다.
