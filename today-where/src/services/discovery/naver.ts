import { z } from 'zod'

/**
 * 네이버 검색 API로 후보를 찾는다 (`DECISIONS.md` D-17).
 *
 * 팝업 큐레이션 사이트를 긁지 않는다. 두 가지 이유인데, 순서가 중요하다.
 * 첫째로 **막혀 있다** — popply.co.kr, popga.co.kr 모두 403을 준다. 둘째로 남의
 * 큐레이션을 옮기면 이 제품이 존재할 이유가 같이 사라진다.
 *
 * 대신 공식 검색 API로 "지금 무엇이 언급되는가"를 본다. 여기서 나오는 것은
 * **발견 신호일 뿐 근거가 아니다** (`D-4`). 기간·장소·가격은 주최 공식 페이지에서
 * 다시 확정한다.
 */

const ENDPOINT = 'https://openapi.naver.com/v1/search'

const ItemSchema = z.object({
  title: z.string(),
  link: z.string(),
  description: z.string(),
  pubDate: z.string().optional(),
  postdate: z.string().optional(),
  bloggername: z.string().optional(),
})

const ResponseSchema = z.object({
  total: z.number(),
  items: z.array(ItemSchema),
})

export type DiscoveryHit = {
  title: string
  url: string
  snippet: string
  publishedAt: Date | null
  /** news | blog. 뉴스가 더 믿을 만하다 — 아래 주석 참조. */
  kind: 'news' | 'blog'
}

export class DiscoveryError extends Error {}

/** 네이버는 검색어를 <b>로 감싸 돌려준다. 표시 전에 벗긴다. */
function stripTags(value: string): string {
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .trim()
}

function parsePublished(item: z.infer<typeof ItemSchema>): Date | null {
  if (item.pubDate) {
    const date = new Date(item.pubDate)
    return Number.isNaN(date.getTime()) ? null : date
  }
  if (item.postdate && /^\d{8}$/.test(item.postdate)) {
    const [y, m, d] = [
      item.postdate.slice(0, 4),
      item.postdate.slice(4, 6),
      item.postdate.slice(6, 8),
    ]
    return new Date(`${y}-${m}-${d}T00:00:00Z`)
  }
  return null
}

export function hasNaverKeys(): boolean {
  return Boolean(process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET)
}

async function search(
  kind: 'news' | 'blog',
  query: string,
  display: number,
): Promise<DiscoveryHit[]> {
  const clientId = process.env.NAVER_CLIENT_ID
  const clientSecret = process.env.NAVER_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new DiscoveryError('NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 이 없습니다.')
  }

  const url = `${ENDPOINT}/${kind}.json?query=${encodeURIComponent(query)}&display=${display}&sort=date`
  const response = await fetch(url, {
    headers: { 'X-Naver-Client-Id': clientId, 'X-Naver-Client-Secret': clientSecret },
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) {
    throw new DiscoveryError(`네이버 ${kind} 검색이 HTTP ${response.status}를 반환했습니다.`)
  }

  const parsed = ResponseSchema.safeParse(await response.json())
  if (!parsed.success) {
    throw new DiscoveryError('네이버 검색 응답 모양이 예상과 다릅니다.')
  }

  return parsed.data.items.map((item) => ({
    title: stripTags(item.title),
    url: item.link,
    snippet: stripTags(item.description),
    publishedAt: parsePublished(item),
    kind,
  }))
}

/**
 * 무엇을 검색할 것인가.
 *
 * 팝업이 실제로 열리는 곳은 몇 군데로 좁혀진다. 넓게 던지는 것보다 이쪽이 잡음이 적다.
 * 목록은 운영하면서 고친다 — 여기 있는 것이 정답이라 가정하지 않는다.
 */
export const DISCOVERY_QUERIES = [
  '성수 팝업스토어',
  '더현대 서울 팝업',
  '잠실 롯데월드몰 팝업',
  '홍대 팝업스토어',
  '코엑스 팝업',
  '서울 팝업스토어 오픈',
  '서울 페스티벌 개최',
  '한강 축제',
  '서울 마라톤 대회',
] as const

const RECENT_DAYS = 14

/**
 * 후보를 모은다.
 *
 * **뉴스를 먼저 본다.** 블로그보다 나은 이유가 셋이다 — 협찬 오염이 덜하고, 날짜·장소·
 * 가격이 구체적으로 적혀 있으며, 대개 브랜드 공식 발표를 받아 쓴 것이라 공식 페이지를
 * 찾기 쉽다. 그래도 여전히 계층 7이고, 사실 확정에는 쓰지 않는다.
 */
export async function discover(options: { queries?: readonly string[]; perQuery?: number } = {}) {
  const queries = options.queries ?? DISCOVERY_QUERIES
  const perQuery = options.perQuery ?? 10
  const cutoff = new Date(Date.now() - RECENT_DAYS * 86_400_000)

  const hits: DiscoveryHit[] = []
  const errors: string[] = []

  for (const query of queries) {
    for (const kind of ['news', 'blog'] as const) {
      try {
        hits.push(...(await search(kind, query, perQuery)))
      } catch (error) {
        errors.push(`${query} (${kind}): ${(error as Error).message}`)
      }
    }
  }

  // 같은 기사가 매체를 옮겨 다닌다. URL로 한 번, 제목으로 한 번 거른다.
  const seenUrls = new Set<string>()
  const seenTitles = new Set<string>()
  const fresh: DiscoveryHit[] = []

  for (const hit of hits) {
    if (hit.publishedAt && hit.publishedAt < cutoff) continue
    const titleKey = hit.title.replace(/[^가-힣a-zA-Z0-9]/g, '').slice(0, 24)
    if (seenUrls.has(hit.url) || seenTitles.has(titleKey)) continue
    seenUrls.add(hit.url)
    seenTitles.add(titleKey)
    fresh.push(hit)
  }

  // 뉴스 먼저, 그다음 최신순.
  fresh.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'news' ? -1 : 1
    return (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0)
  })

  return { hits: fresh, errors }
}
