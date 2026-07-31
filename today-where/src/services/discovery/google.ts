import { z } from 'zod'

/**
 * 구글 Programmable Search(Custom Search JSON API)로 후보를 찾는다
 * (`DECISIONS.md` D-17).
 *
 * 팝업 큐레이션 사이트를 긁지 않는다. 실제로 요청해 보면 popply·popga 모두 403이고,
 * 그 이전에 남의 큐레이션을 옮기면 이 제품이 존재할 이유가 사라진다.
 *
 * 여기서 나오는 것은 **발견 신호일 뿐 근거가 아니다** (`D-4`). 기간·장소·가격은
 * 주최 공식 페이지에서 다시 확정한다.
 *
 * **쿼터가 좁다.** 무료 구간이 하루 100쿼리이고 검색어 하나가 1쿼리다. 검색어 아홉
 * 개면 한 번 도는 데 9쿼리이므로, 캐시 없이 어드민을 열 때마다 부르면 열 번 남짓
 * 새로고침에 하루치가 사라진다. 호출부는 반드시 캐시를 거친다.
 *
 * 검색엔진은 **전체 웹이 아니라 지정한 사이트**를 훑는다 — 콘솔의 '전체 웹 검색'
 * 토글이 신규 엔진에서 비활성이기 때문이다. 결과적으로 낫다: 언론과 공식 페이지만
 * 보므로 신호가 깨끗하다. 넣을 도메인 목록은 `docs/SEARCH_SITES.md`에 있다.
 */

const ENDPOINT = 'https://www.googleapis.com/customsearch/v1'

const ItemSchema = z.object({
  title: z.string(),
  link: z.string(),
  snippet: z.string().optional(),
  displayLink: z.string().optional(),
  pagemap: z
    .object({
      metatags: z.array(z.record(z.string(), z.unknown())).optional(),
    })
    .optional(),
})

const ResponseSchema = z.object({
  items: z.array(ItemSchema).optional(),
  searchInformation: z.object({ totalResults: z.string().optional() }).optional(),
})

const ErrorSchema = z.object({
  error: z.object({
    code: z.number(),
    message: z.string(),
    status: z.string().optional(),
  }),
})

export type DiscoveryHit = {
  title: string
  url: string
  snippet: string
  /** 도메인. 뉴스인지 블로그인지 판단하는 근거이자 화면 표시값이다. */
  host: string
  publishedAt: Date | null
  kind: 'news' | 'other'
  /** 어떤 검색어에서 나왔는지. 검색어 목록을 다듬는 데 쓴다. */
  query: string
}

export class DiscoveryError extends Error {}

export function hasGoogleSearchKeys(): boolean {
  return Boolean(process.env.GOOGLE_CSE_KEY && process.env.GOOGLE_CSE_ID)
}

/**
 * 뉴스인지 본다.
 *
 * 뉴스가 블로그보다 나은 이유가 셋이다 — 협찬 오염이 덜하고, 날짜·장소·가격이
 * 구체적이며, 대개 브랜드 공식 발표를 받아 쓴 것이라 공식 페이지까지 한 다리다.
 * 그래도 계층 7이고 사실 확정에는 쓰지 않는다.
 */
const NEWS_HOST = /(?:news|press|biz|economy|game|sports)|\.(?:co\.kr|com)$/i
const KNOWN_NEWS = [
  'hankyung.com', 'mk.co.kr', 'chosun.com', 'donga.com', 'joongang.co.kr',
  'heraldcorp.com', 'zdnet.co.kr', 'etnews.com', 'edaily.co.kr', 'newsis.com',
  'yna.co.kr', 'seoul.co.kr', 'khan.co.kr', 'hani.co.kr', 'venturesquare.net',
  'insight.co.kr', 'fnnews.com', 'sedaily.com', 'dt.co.kr', 'inews24.com',
]

function classify(host: string): 'news' | 'other' {
  const bare = host.replace(/^www\./, '')
  if (KNOWN_NEWS.some((known) => bare.endsWith(known))) return 'news'
  if (/^news\./.test(bare) || /news\.[^.]+$/.test(bare)) return 'news'
  return NEWS_HOST.test(bare) && /news|press/i.test(bare) ? 'news' : 'other'
}

/** 페이지가 알려주는 발행 시각. 없으면 null — 지어내지 않는다. */
function publishedFrom(item: z.infer<typeof ItemSchema>): Date | null {
  const tags = item.pagemap?.metatags?.[0]
  if (!tags) return null
  for (const key of ['article:published_time', 'og:regdate', 'date', 'pubdate', 'article:modified_time']) {
    const raw = tags[key]
    if (typeof raw !== 'string') continue
    const date = new Date(raw)
    if (!Number.isNaN(date.getTime())) return date
  }
  return null
}

async function searchOnce(query: string, count: number): Promise<DiscoveryHit[]> {
  const key = process.env.GOOGLE_CSE_KEY
  const cx = process.env.GOOGLE_CSE_ID
  if (!key || !cx) throw new DiscoveryError('GOOGLE_CSE_KEY / GOOGLE_CSE_ID 가 없습니다.')

  const params = new URLSearchParams({
    key,
    cx,
    q: query,
    num: String(Math.min(count, 10)),
    // 최근 것만. 지난 팝업은 후보가 아니다.
    dateRestrict: 'd21',
    gl: 'kr',
    hl: 'ko',
    lr: 'lang_ko',
  })

  const response = await fetch(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(10_000) })
  const body: unknown = await response.json()

  if (!response.ok) {
    const parsed = ErrorSchema.safeParse(body)
    if (parsed.success) {
      const { code, message } = parsed.data.error
      if (code === 429 || /quota/i.test(message)) {
        throw new DiscoveryError('구글 검색 하루 쿼터를 다 썼습니다. 내일 다시 시도하세요.')
      }
      if (code === 403 && /does not have the access|has not been used|disabled/i.test(message)) {
        throw new DiscoveryError(
          'Cloud 프로젝트에서 Custom Search API가 켜져 있지 않습니다. ' +
            'console.cloud.google.com 의 API 및 서비스 → 라이브러리에서 "Custom Search API"를 사용 설정하세요.',
        )
      }
      if (code === 400 && /invalid.*cx|Request contains an invalid argument/i.test(message)) {
        throw new DiscoveryError('검색엔진 ID(GOOGLE_CSE_ID)가 맞지 않습니다.')
      }
      throw new DiscoveryError(`구글 검색 오류 ${code}: ${message}`)
    }
    throw new DiscoveryError(`구글 검색이 HTTP ${response.status}를 반환했습니다.`)
  }

  const parsed = ResponseSchema.safeParse(body)
  if (!parsed.success) throw new DiscoveryError('구글 검색 응답 모양이 예상과 다릅니다.')

  return (parsed.data.items ?? []).map((item) => {
    const host = item.displayLink ?? new URL(item.link).hostname
    return {
      title: item.title,
      url: item.link,
      snippet: item.snippet ?? '',
      host,
      publishedAt: publishedFrom(item),
      kind: classify(host),
      query,
    }
  })
}

/**
 * 무엇을 검색할 것인가.
 *
 * 팝업이 실제로 열리는 곳은 몇 군데로 좁혀진다. 넓게 던지는 것보다 잡음이 적다.
 * **검색어 하나가 쿼터 1이다.** 늘리기 전에 무료 구간(하루 100)을 생각할 것.
 * 목록은 운영하면서 고친다 — 여기 있는 것이 정답이라 가정하지 않는다.
 */
export const DISCOVERY_QUERIES = [
  '성수 팝업스토어',
  '더현대 서울 팝업',
  '잠실 롯데월드몰 팝업',
  '팝업스토어 오픈 서울',
  '코엑스 전시 개막',
  '서울 페스티벌 개최',
  '한강 축제',
  '서울 마라톤 대회',
  '올림픽공원 공연',
] as const

export type DiscoveryResult = {
  hits: DiscoveryHit[]
  errors: string[]
  /** 실제로 쓴 쿼터. 화면에 보여줘서 운영자가 남은 양을 가늠하게 한다. */
  queriesUsed: number
}

export async function discover(
  options: { queries?: readonly string[]; perQuery?: number } = {},
): Promise<DiscoveryResult> {
  const queries = options.queries ?? DISCOVERY_QUERIES
  const perQuery = options.perQuery ?? 10

  const hits: DiscoveryHit[] = []
  const errors: string[] = []
  let queriesUsed = 0

  for (const query of queries) {
    try {
      hits.push(...(await searchOnce(query, perQuery)))
      queriesUsed += 1
    } catch (error) {
      const message = (error as Error).message
      errors.push(message)
      // 설정 문제나 쿼터 소진이면 나머지 검색어도 똑같이 실패한다. 아홉 번 반복하지 않는다.
      if (/쿼터|Custom Search API|검색엔진 ID/.test(message)) break
    }
  }

  // 같은 소식이 매체를 옮겨 다닌다. URL로 한 번, 제목으로 한 번 거른다.
  const seenUrls = new Set<string>()
  const seenTitles = new Set<string>()
  const fresh: DiscoveryHit[] = []

  for (const hit of hits) {
    const titleKey = hit.title.replace(/[^가-힣a-zA-Z0-9]/g, '').slice(0, 24)
    if (seenUrls.has(hit.url) || (titleKey.length >= 8 && seenTitles.has(titleKey))) continue
    seenUrls.add(hit.url)
    seenTitles.add(titleKey)
    fresh.push(hit)
  }

  // 뉴스 먼저, 그다음 발행일 최신순.
  fresh.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'news' ? -1 : 1
    return (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0)
  })

  return { hits: fresh, errors, queriesUsed }
}
