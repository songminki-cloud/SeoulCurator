# DEVELOPMENT.md

로컬에서 띄우고 고치는 법.

## 필요한 것

- Node 20+ (개발은 22에서 했다)
- PostgreSQL 16

## 처음 한 번

```bash
cd today-where
npm install
cp .env.example .env      # DATABASE_URL 채우기

createdb todaywhere
psql "$DATABASE_URL" -f db/schema.sql   # 스키마 정본은 이 SQL이다
npx prisma db pull                       # SQL → prisma/schema.prisma
npx prisma generate                      # 타입 생성
npm run db:seed                          # 개발용 가상 데이터
```

## 매일

```bash
npm run dev        # http://localhost:3000
npm run check      # 타입 + 린트 + 단위 테스트
npx playwright test
```

## 구조

```
src/
├── app/[locale]/       화면. 한국어는 /, 나머지는 /en /ja /zh
├── app/api/            공개 API (API_v1.md)
├── components/         화면 조각
├── lib/                로케일, 포맷, 저장, 계측
├── services/           도메인 모듈 (ADR-008)
│   ├── experience/
│   └── recommendation/
└── middleware.ts       접두사 없는 경로를 /ko로 재작성

db/schema.sql           ← 스키마 정본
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
