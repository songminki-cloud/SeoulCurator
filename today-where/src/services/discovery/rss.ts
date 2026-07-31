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
  /** 같은 사건을 다룬 다른 매체들. 몇 곳이 썼는가가 화제성의 지표다. */
  alsoIn: string[]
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

/**
 * XML 엔티티와 태그를 벗긴다.
 *
 * **순서가 중요하다.** 태그를 먼저 지우고 엔티티를 풀면, `&lt;a href=...&gt;`가
 * 텍스트로 살아남았다가 마지막에 `<a href=...>`로 되살아난다. 실제로 그랬다.
 * 풀고 → 지우고 → 한 번 더 지운다.
 */
function unescape(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}

function clean(value: string): string {
  const withoutCdata = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  return unescape(withoutCdata.replace(/<[^>]+>/g, ' '))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 제목 끝의 " - 매체명"을 뗀다. 같은 사건인지 견주려면 방해가 된다. */
function withoutOutlet(title: string): string {
  return title.replace(/\s*[-–—|]\s*[^-–—|]{1,24}$/, '').trim()
}

/**
 * 같은 사건을 다룬 기사인가.
 *
 * 제목이 글자 그대로 같은 경우는 거의 없다. 매체마다 앞에 붙이는 말이 달라서
 * "디 애퍼처, 더현대 서울 팝업스토어"와 "삼성물산·이랜드월드, 디 애퍼처 팝업 스토어
 * 오픈"이 따로 잡혔다. 낱말이 얼마나 겹치는지로 본다.
 */
function tokens(title: string): Set<string> {
  return new Set(
    withoutOutlet(title)
      .split(/[\s,·…[\]()'"“”‘’]+/)
      .map((token) => token.replace(/[^가-힣a-zA-Z0-9]/g, ''))
      .filter((token) => token.length >= 2),
  )
}

function sameStory(a: Set<string>, b: Set<string>): boolean {
  const smaller = Math.min(a.size, b.size)
  if (smaller < 2) return false
  let overlap = 0
  for (const token of a) if (b.has(token)) overlap += 1
  return overlap / smaller >= 0.5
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

    // 구글 뉴스의 description은 제목과 매체명을 되풀이할 뿐이다. 그럴 땐 버린다.
    const description = tag(item, 'description') ?? ''
    const redundant = description.includes(withoutOutlet(title).slice(0, 12))

    hits.push({
      title,
      url: link,
      snippet: redundant ? '' : description,
      source,
      publishedAt: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
      matched: [],
      alsoIn: [],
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
      errors.push(`피드 읽기 실패: ${String((result.reason as Error).message)}`)
      continue
    }
    feedsRead += 1

    for (const hit of result.value.hits) {
      if (hit.publishedAt && hit.publishedAt < cutoff) continue
      if (!TOPIC.test(hit.title)) continue

      // 같은 기사가 여러 검색어에 걸린다. 합쳐서 어떤 검색어에 걸렸는지 모아 둔다.
      const existing = byUrl.get(hit.url)
      if (existing) {
        if (!existing.matched.includes(result.value.query)) existing.matched.push(result.value.query)
        continue
      }
      byUrl.set(hit.url, { ...hit, matched: [result.value.query], alsoIn: [] })
    }
  }

  // 같은 사건을 여러 매체가 쓴다. 버리지 않고 **묶는다** — 몇 곳이 썼는지가
  // 지금 가진 것 중 화제성에 가장 가까운 지표다.
  const groups: Array<{ hit: RssHit; tokens: Set<string> }> = []

  for (const hit of byUrl.values()) {
    const hitTokens = tokens(hit.title)
    const group = groups.find((candidate) => sameStory(candidate.tokens, hitTokens))

    if (!group) {
      groups.push({ hit, tokens: hitTokens })
      continue
    }
    if (hit.source && !group.hit.alsoIn.includes(hit.source) && hit.source !== group.hit.source) {
      group.hit.alsoIn.push(hit.source)
    }
    for (const query of hit.matched) {
      if (!group.hit.matched.includes(query)) group.hit.matched.push(query)
    }
    // 대표 기사는 더 이른 보도로 둔다. 원 발표에 가깝다.
    if (hit.publishedAt && group.hit.publishedAt && hit.publishedAt < group.hit.publishedAt) {
      const { alsoIn, matched } = group.hit
      group.hit = { ...hit, alsoIn, matched }
    }
  }

  const fresh = groups.map((group) => group.hit)

  // 많은 매체가 쓴 것 먼저, 그다음 여러 검색어에 걸린 것, 그다음 최신순.
  fresh.sort((a, b) => {
    if (a.alsoIn.length !== b.alsoIn.length) return b.alsoIn.length - a.alsoIn.length
    if (a.matched.length !== b.matched.length) return b.matched.length - a.matched.length
    return (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0)
  })

  return { hits: fresh, errors, feedsRead }
}
