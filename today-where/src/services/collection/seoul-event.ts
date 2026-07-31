import { z } from 'zod'

/**
 * 서울 열린데이터광장 — 문화행사 정보 (culturalEventInfo)
 * SOURCES.md 1-1. MVP의 1차 후보 공급원이다.
 *
 * ⚠️ 이 파서의 필드 매핑은 **실제 응답으로 검증되지 않았다.**
 * 개발 컨테이너에서 외부 호출이 차단되어 있어 스펙 문서 기준으로 작성했다.
 * 첫 실행 시 `--save-raw`로 원본을 저장하고 tests/fixtures에 넣어 고정할 것.
 *
 * 그래서 이 파일은 **조용히 실패하지 않도록** 설계했다. 모르는 모양이 오면
 * 빈 값을 만들어내지 않고 던진다. 근거 없는 데이터를 만드는 것보다 멈추는 게 낫다.
 */

const ENDPOINT = 'http://openapi.seoul.go.kr:8088'
const SERVICE = 'culturalEventInfo'

/** 응답 행. 모르는 필드가 와도 깨지지 않게 통과시킨다. */
const RowSchema = z
  .object({
    TITLE: z.string().min(1),
    CODENAME: z.string().optional(),
    GUNAME: z.string().optional(),
    PLACE: z.string().optional(),
    ORG_NAME: z.string().optional(),
    USE_FEE: z.string().optional(),
    IS_FREE: z.string().optional(),
    ORG_LINK: z.string().optional(),
    HMPG_ADDR: z.string().optional(),
    MAIN_IMG: z.string().optional(),
    STRTDATE: z.string().optional(),
    END_DATE: z.string().optional(),
    DATE: z.string().optional(),
    LAT: z.string().optional(),
    LOT: z.string().optional(),
    PROGRAM: z.string().optional(),
    ETC_DESC: z.string().optional(),
    PRO_TIME: z.string().optional(),
    USE_TRGT: z.string().optional(),
  })
  .passthrough()

const ResponseSchema = z.object({
  [SERVICE]: z.object({
    list_total_count: z.number().optional(),
    RESULT: z.object({ CODE: z.string(), MESSAGE: z.string() }).optional(),
    row: z.array(RowSchema),
  }),
})

/** 서울시 오류 응답은 서비스명 대신 RESULT만 담고 200으로 온다. */
const ErrorSchema = z.object({
  RESULT: z.object({ CODE: z.string(), MESSAGE: z.string() }),
})

export type SeoulEventRow = z.infer<typeof RowSchema>

export class CollectionError extends Error {
  constructor(
    message: string,
    readonly detail?: unknown,
  ) {
    super(message)
    this.name = 'CollectionError'
  }
}

export async function fetchSeoulEvents(options: {
  apiKey: string
  start?: number
  end?: number
  signal?: AbortSignal
}): Promise<{ rows: SeoulEventRow[]; total: number; raw: unknown }> {
  const { apiKey, start = 1, end = 100, signal } = options
  const url = `${ENDPOINT}/${apiKey}/json/${SERVICE}/${start}/${end}/`

  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new CollectionError(`서울 문화행사 API가 HTTP ${response.status}를 반환했다.`)
  }

  const raw: unknown = await response.json()

  // 서울시는 오류도 200으로 준다. RESULT 코드를 먼저 본다.
  const asError = ErrorSchema.safeParse(raw)
  if (asError.success && !asError.data.RESULT.CODE.startsWith('INFO-000')) {
    throw new CollectionError(
      `서울 문화행사 API 오류: ${asError.data.RESULT.CODE} ${asError.data.RESULT.MESSAGE}`,
      raw,
    )
  }

  const parsed = ResponseSchema.safeParse(raw)
  if (!parsed.success) {
    throw new CollectionError(
      '서울 문화행사 API 응답 모양이 예상과 다르다. ' +
        '--save-raw 로 원본을 저장해 파서를 맞춰야 한다.',
      { issues: parsed.error.issues.slice(0, 5), sample: JSON.stringify(raw).slice(0, 400) },
    )
  }

  const body = parsed.data[SERVICE]
  return { rows: body.row, total: body.list_total_count ?? body.row.length, raw }
}

/** 서울시는 1회 요청에 1,000행까지만 준다. */
const PAGE_SIZE = 1000

/**
 * 여러 페이지를 이어 받는다.
 *
 * 이 데이터셋은 2만 행에 가깝고 과거 행사가 섞여 있다. 앞쪽 몇백 행만 보면
 * 오늘 진행 중인 것이 하나도 안 걸릴 수 있다 — 정렬 순서를 우리가 정하지 못하기
 * 때문이다. 그래서 넓게 받아서 우리 쪽에서 거른다.
 */
export async function fetchAllSeoulEvents(options: {
  apiKey: string
  limit: number
  signal?: AbortSignal
  onPage?: (fetched: number, total: number) => void
}): Promise<{ rows: SeoulEventRow[]; total: number; raw: unknown }> {
  const { apiKey, limit, signal, onPage } = options
  const rows: SeoulEventRow[] = []
  let total = 0

  for (let start = 1; start <= limit; start += PAGE_SIZE) {
    const end = Math.min(start + PAGE_SIZE - 1, limit)
    const page = await fetchSeoulEvents({ apiKey, start, end, signal })
    rows.push(...page.rows)
    total = page.total
    onPage?.(rows.length, total)

    // 더 줄 게 없으면 멈춘다. 빈 페이지를 계속 부르지 않는다.
    if (page.rows.length < end - start + 1 || rows.length >= total) break
  }

  // 저장했다가 --from-file로 다시 돌릴 수 있게 원래 응답 모양으로 되싼다.
  return { rows, total, raw: { [SERVICE]: { list_total_count: total, row: rows } } }
}

// ─────────────────────────────────────────────────────────────
// 정규화
// ─────────────────────────────────────────────────────────────

export type ExperienceCategory =
  | 'exhibition'
  | 'performance'
  | 'festival'
  | 'market'
  | 'popup'
  | 'seasonal'
  | 'place'
  | 'workshop'
  | 'other'

export type NormalizedEvent = {
  externalTitle: string
  category: ExperienceCategory
  venueName: string
  district: string | null
  lat: number | null
  lng: number | null
  startDate: Date | null
  endDate: Date | null
  isFree: boolean | null
  priceText: string | null
  /** 주최 측 링크 (예매처·기관 홈페이지). */
  officialUrl: string | null
  /** 서울문화포털 목록 페이지. 실데이터에서 100% 채워져 있었다. */
  listingUrl: string | null
  /** 공연 시각 원문 (`19:30`). 파싱하지 않고 그대로 둔다. */
  startTime: string | null
  /** 관람 대상 원문 (`성인, 청소년`). */
  audience: string | null
  imageUrl: string | null
  description: string | null
  /** 원본에서 값을 못 읽은 항목. 사실을 지어내지 않았다는 기록이다. */
  missing: string[]
}

/**
 * 서울시 CODENAME을 우리 카테고리로 옮긴다.
 *
 * 실데이터에서 확인한 값: 전시/미술, 콘서트, 클래식, 무용, 국악, 뮤지컬/오페라,
 * 연극, 영화, 축제-*, 교육/체험, 기타.
 *
 * **모르는 값을 exhibition으로 떨어뜨리지 않는다.** 처음에는 그렇게 했고, 그 결과
 * 448건 중 298건이 전시로 잡혔다. 화면에 틀린 분류가 붙는 것은 지어낸 사실과 다르지
 * 않다 (PRINCIPLES.md). 모르면 'other'로 두고, 모른다는 사실을 `missing`에 남긴다.
 */
const CATEGORY_MAP: Array<[RegExp, ExperienceCategory]> = [
  [/전시|미술/, 'exhibition'],
  [/축제/, 'festival'],
  [/콘서트|클래식|무용|국악|뮤지컬|오페라|연극|영화|독주|독창/, 'performance'],
  [/교육|체험/, 'workshop'],
]

export function mapCategory(codename: string | undefined): {
  category: ExperienceCategory
  matched: boolean
} {
  if (!codename) return { category: 'other', matched: false }
  for (const [pattern, category] of CATEGORY_MAP) {
    if (pattern.test(codename)) return { category, matched: true }
  }
  // '기타'는 서울시가 실제로 쓰는 값이다. 모르는 게 아니라 분류가 없는 것이다.
  if (/기타/.test(codename)) return { category: 'other', matched: true }
  return { category: 'other', matched: false }
}

/** `2026-06-01 00:00:00.0` / `2026-06-01` 둘 다 받는다. */
export function parseDate(value: string | undefined): Date | null {
  if (!value) return null
  const match = /^(\d{4})[-.](\d{2})[-.](\d{2})/.exec(value.trim())
  if (!match) return null
  const [, y, m, d] = match
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)))
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * 좌표. 서울시 데이터는 LOT=경도, LAT=위도지만 뒤바뀐 행이 섞여 있다.
 * 서울 범위를 벗어나면 교환해 보고, 그래도 벗어나면 **버린다** — 추측하지 않는다.
 */
const SEOUL_LAT = [37.4, 37.72] as const
const SEOUL_LNG = [126.73, 127.27] as const

export function parseCoords(
  latRaw: string | undefined,
  lngRaw: string | undefined,
): { lat: number | null; lng: number | null } {
  const a = Number(latRaw)
  const b = Number(lngRaw)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return { lat: null, lng: null }

  const inSeoul = (lat: number, lng: number) =>
    lat >= SEOUL_LAT[0] && lat <= SEOUL_LAT[1] && lng >= SEOUL_LNG[0] && lng <= SEOUL_LNG[1]

  if (inSeoul(a, b)) return { lat: a, lng: b }
  if (inSeoul(b, a)) return { lat: b, lng: a } // 뒤바뀐 행
  return { lat: null, lng: null }
}

/** 요금. "무료"만 확실하고 나머지는 텍스트로 보존한다 — 금액을 파싱해 지어내지 않는다. */
export function parseFee(
  useFee: string | undefined,
  isFree: string | undefined,
): { isFree: boolean | null; priceText: string | null } {
  const free = isFree?.trim()
  if (free === '무료') return { isFree: true, priceText: null }
  const fee = useFee?.trim()
  if (!fee) return { isFree: free === '유료' ? false : null, priceText: null }
  if (/^무료$/.test(fee)) return { isFree: true, priceText: null }
  return { isFree: false, priceText: fee }
}

function firstUrl(...candidates: Array<string | undefined>): string | null {
  for (const value of candidates) {
    const trimmed = value?.trim()
    if (trimmed && /^https?:\/\//i.test(trimmed)) return trimmed
  }
  return null
}

export function normalize(row: SeoulEventRow): NormalizedEvent {
  const missing: string[] = []

  const startDate = parseDate(row.STRTDATE) ?? parseDate(row.DATE?.split('~')[0])
  const endDate = parseDate(row.END_DATE) ?? parseDate(row.DATE?.split('~')[1])
  if (!startDate) missing.push('start_date')
  if (!endDate) missing.push('end_date')

  const { lat, lng } = parseCoords(row.LAT, row.LOT)
  if (lat === null) missing.push('coords')

  const venueName = row.PLACE?.trim() || row.ORG_NAME?.trim() || ''
  if (!venueName) missing.push('venue')

  const district = row.GUNAME?.trim() || null
  if (!district) missing.push('district')

  // 두 링크는 성격이 다르다. ORG_LINK는 주최 측(예매처·미술관 홈페이지),
  // HMPG_ADDR은 서울문화포털의 공개 목록 페이지다. 둘 다 남긴다.
  const officialUrl = firstUrl(row.ORG_LINK)
  const listingUrl = firstUrl(row.HMPG_ADDR)
  if (!officialUrl && !listingUrl) missing.push('official_url')

  const { category, matched } = mapCategory(row.CODENAME)
  if (!matched) missing.push('category')

  const { isFree, priceText } = parseFee(row.USE_FEE, row.IS_FREE)

  const description = [row.PROGRAM?.trim(), row.ETC_DESC?.trim()]
    .filter((v): v is string => Boolean(v))
    .join('\n\n')

  return {
    externalTitle: row.TITLE.trim(),
    category,
    venueName,
    district,
    lat,
    lng,
    startDate,
    endDate,
    isFree,
    priceText,
    officialUrl,
    listingUrl,
    startTime: row.PRO_TIME?.trim() || null,
    audience: row.USE_TRGT?.trim() || null,
    imageUrl: firstUrl(row.MAIN_IMG),
    description: description || null,
    missing,
  }
}

/**
 * 갈 수 있는 장소인가.
 *
 * 실데이터에 "온라인 접수", "온라인 ZOOM 또는 자기사랑 세미나실", "공연별 상이"가
 * 장소로 들어온다. 좌표까지 붙어 있어서 좌표 검사로는 걸러지지 않는다.
 * 길찾기를 걸 수 없는 곳은 이 제품의 답이 아니다.
 */
const NOT_A_PLACE = /^온라인|온라인\s*접수|줌|ZOOM|공연별\s*상이|장소\s*미정|추후\s*공지|별도\s*안내/i

export function isRealPlace(venueName: string): boolean {
  return venueName.length > 0 && !NOT_A_PLACE.test(venueName)
}

/**
 * 사실상 상설인가.
 *
 * 서울시 데이터에는 종료일이 `2099-12-31`, `2029-12-30`인 항목이 섞여 있다.
 * 상설 설치물이거나 연중 운영 프로그램이다. 오타도 있다 — `2626-08-08`을 봤다.
 *
 * 둘 다 "왜 오늘인가"의 답이 될 수 없다. 버리지는 않고 **상설로 표시**해서 오늘의
 * 추천 후보에서만 빠지게 한다. 데이터를 지우는 것과 분류하는 것은 다르다.
 */
const PERMANENT_THRESHOLD_DAYS = 730

export function isEffectivelyPermanent(event: NormalizedEvent, today: Date): boolean {
  if (!event.endDate) return false
  return (event.endDate.getTime() - today.getTime()) / 86_400_000 > PERMANENT_THRESHOLD_DAYS
}

/**
 * 발행 후보가 될 수 있는가.
 *
 * 기간 없는 항목은 "왜 오늘인가"를 계산할 수 없으므로 후보가 아니다.
 * 좌표가 없으면 길찾기를 걸 수 없다 — Decision Rate의 분자가 사라진다.
 * 이미 끝난 것도 뺀다.
 */
export function isUsable(event: NormalizedEvent, today: Date): boolean {
  if (!event.endDate || !event.startDate) return false
  if (!isRealPlace(event.venueName)) return false
  // 자치구가 없으면 서울이 아니다. 실데이터에 워싱턴 D.C.의 한국문화원 전시가
  // 섞여 있었고, 좌표는 주최 기관(서울시립미술관) 것이라 좌표 검사로는 안 걸렸다.
  if (!event.district) return false
  if (event.lat === null || event.lng === null) return false
  if (!event.officialUrl && !event.listingUrl) return false
  return event.endDate >= today
}
