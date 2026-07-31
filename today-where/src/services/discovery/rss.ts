/**
 * RSS로 후보를 찾는다 (`DECISIONS.md` D-17).
 *
 * **키가 필요 없다. 쿼터도 없다. 승인 절차도 없다.**
 *
 * 검색 API에 발견을 의존하면 남이 가격을 매기거나 잠글 때 제품이 멈춘다. 네이버는
 * 신규 제휴를 받지 않고, 구글 Custom Search는 프로젝트 설정이 조금만 어긋나도
 * 403을 낸다. RSS는 언론사가 읽으라고 내놓은 형식이라 그런 종류의 통제가 없다.
 *
 * 여기서 나오는 것도 **발견 신호일 뿐 근거가 아니다** (`D-4`). 기간·장소·가격은
 * 주최 공식 페이지에서 다시 확정한다.
 */

export type RssHit = {
  title: string
  url: string
  snippet: string
  /** 기사를 낸 매체. 피드가 알려주면 담고, 아니면 도메인에서 뽑는다. */
  source: string
  publishedAt: Date | null
  /** 어떤 검색어에 걸렸는지. 검색어를 다듬는 데 쓴다. */
  matched: string[]
}

export class RssError extends Error {}

/**
 * 구글 뉴스 RSS.
 *
 * 검색어를 받아 한국어 뉴스를 돌려주는 공개 피드다. API 키도 쿼터도 없다.
 *
 * 한 가지 흠: 링크가 `news.google.com`을 거치는 리디렉트다. 등록 화면이 원문까지
 * 따라가긴 하지만 실패할 수 있다 — 그때는 운영자가 기사에서 원문 링크를 찾아야 한다.
 */
function googleNewsFeed(query: string): string {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`
}

/**
 * 무엇을 찾을 것인가.
 *
 * 목록은 운영하면서 고친다. RSS는 쿼터가 없으므로 **검색어를 늘리는 데 비용이 없다** —
 * 구글 Custom Search와 다른 점이고, 이 방식의 큰 장점이다.
 */
export const DISCOVERY_QUERIES = [
  '성수 팝업스토어',
  '더현대 서울 팝업',
  '잠실 팝업스토어',
  '홍대 팝업',
  '코엑스 전시',
  '서울 페스티벌',
  '한강 축제',
  '서울 마라톤',
  '올림픽공원 공연',
  '팝업스토어 오픈',
  '브랜드 팝업 서울',
  'DDP 전시',
] as const

/** 제목에 이게 없으면 우리 관심사가 아니다. 정치·사건 기사가 섞이는 것을 막는다. */
const TOPIC = /팝업|페스티벌|축제|전시|공연|마라톤|행사|오픈|개막|콘서트|마켓|박람회/

/** XML 엔티티와 CDATA를 벗긴다. */
function clean(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function tag(item: string, name: string): string | null {
  const match = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(item)
  return match?.[1] ? clean(match[1]) : null
}

/**
 * 피드 하나를 읽는다.
 *
 * 의존성을 더하지 않으려고 정규식으로 뽑는다. RSS 2.0의 `<item>`은 모양이 단순하고,
 * 우리가 쓰는 필드는 넷뿐이다. 못 읽은 항목은 만들어내지 않고 건너뛴다.
 */
export function parseRss(xml: string): RssHit[] {
  const hits: RssHit[] = []

  for (const block of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const item = block[1]
    if (!item) continue

    const title = tag(item, 'title')
    const link = tag(item, 'link')
    if (!title || !link) continue

    const pubDate = tag(item, 'pubDate')
    const parsedDate = pubDate ? new Date(pubDate) : null

    // <source url="...">매체명</source>
    const sourceMatch = /<source[^>]*>([\s\S]*?)<\/source>/i.exec(item)
    let source = sourceMatch?.[1] ? clean(sourceMatch[1]) : ''
    if (!source) {
      try {
        source = new URL(link).hostname.replace(/^www\./, '')
      } catch {
        source = ''
      }
    }

    hits.push({
      title,
      url: link,
      snippet: tag(item, 'description') ?? '',
      source,
      publishedAt: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
      matched: [],
    })
  }

  return hits
}

async function fetchFeed(url: string): Promise<RssHit[]> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(10_000),
    headers: { 'User-Agent': 'today-where/0.1 (+https://carrygoseoul.com)' },
  })
  if (!response.ok) throw new RssError(`피드가 HTTP ${response.status}를 반환했습니다.`)
  return parseRss(await response.text())
}

const RECENT_DAYS = 21

export type RssResult = {
  hits: RssHit[]
  errors: string[]
  feedsRead: number
}

export async function discoverByRss(
  options: { queries?: readonly string[] } = {},
): Promise<RssResult> {
  const queries = options.queries ?? DISCOVERY_QUERIES
  const cutoff = new Date(Date.now() - RECENT_DAYS * 86_400_000)

  const byUrl = new Map<string, RssHit>()
  const errors: string[] = []
  let feedsRead = 0

  // 피드를 동시에 읽는다. 쿼터가 없으므로 순차로 돌 이유가 없다.
  const results = await Promise.allSettled(
    queries.map(async (query) => ({ query, hits: await fetchFeed(googleNewsFeed(query)) })),
  )

  for (const result of results) {
    if (result.status === 'rejected') {
      errors.push(String((result.reason as Error).message))
      continue
    }
    feedsRead += 1

    for (const hit of result.value.hits) {
      if (hit.publishedAt && hit.publishedAt < cutoff) continue
      if (!TOPIC.test(hit.title)) continue

      // 같은 기사가 여러 검색어에 걸린다. 합쳐서 어떤 검색어에 걸렸는지 모아 둔다.
      const existing = byUrl.get(hit.url)
      if (existing) {
        existing.matched.push(result.value.query)
        continue
      }
      byUrl.set(hit.url, { ...hit, matched: [result.value.query] })
    }
  }

  // 제목이 거의 같은 기사가 매체를 옮겨 다닌다.
  const seenTitles = new Set<string>()
  const fresh: RssHit[] = []
  for (const hit of byUrl.values()) {
    const key = hit.title.replace(/[^가-힣a-zA-Z0-9]/g, '').slice(0, 20)
    if (key.length >= 8 && seenTitles.has(key)) continue
    seenTitles.add(key)
    fresh.push(hit)
  }

  // 여러 검색어에 걸린 것이 더 화제라는 뜻이다. 그다음은 최신순.
  fresh.sort((a, b) => {
    if (a.matched.length !== b.matched.length) return b.matched.length - a.matched.length
    return (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0)
  })

  return { hits: fresh, errors, feedsRead }
}
