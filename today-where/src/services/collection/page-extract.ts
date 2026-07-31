import { z } from 'zod'

/**
 * 공식 페이지에서 사실을 뽑는다 (`DECISIONS.md` D-16, `SOURCES.md` 1-3).
 *
 * 팝업·브랜드 이벤트는 API가 없다. 운영자가 URL을 넣으면 여기서 초안을 채우고,
 * 사람이 확인해 확정한다.
 *
 * **못 읽은 값은 빈칸으로 둔다.** 그럴듯하게 채우지 않는다. 초안이 틀리면 운영자가
 * 고치지만, 초안이 *그럴듯하게* 틀리면 그냥 통과한다 — 그게 더 위험하다.
 *
 * LLM을 쓰지 않는다. 구조화된 표기(JSON-LD, Open Graph)만 읽는다. 본문에서 날짜를
 * 추측하는 것은 사실 확정이 아니라 짐작이고, 그건 계층 1 근거가 될 수 없다.
 */

export type ExtractedFacts = {
  url: string
  title: string | null
  description: string | null
  imageUrl: string | null
  siteName: string | null
  startDate: string | null
  endDate: string | null
  venueName: string | null
  address: string | null
  /** 어디서 읽었는지. 운영자가 신뢰도를 판단할 근거다. */
  foundVia: string[]
  /** 못 읽은 필드. 화면에서 "직접 채워야 함"으로 표시한다. */
  missing: string[]
}

export class ExtractError extends Error {}

/** schema.org/Event. 브랜드·공연 페이지가 예매 연동 때문에 넣어두는 경우가 많다. */
const EventSchema = z
  .object({
    '@type': z.union([z.string(), z.array(z.string())]).optional(),
    name: z.string().optional(),
    description: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    image: z.union([z.string(), z.array(z.string()), z.object({ url: z.string() })]).optional(),
    location: z
      .object({
        name: z.string().optional(),
        address: z
          .union([
            z.string(),
            z.object({
              streetAddress: z.string().optional(),
              addressLocality: z.string().optional(),
              addressRegion: z.string().optional(),
            }),
          ])
          .optional(),
      })
      .optional(),
  })
  .passthrough()

function decodeEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim()
}

/** `<meta property="og:title" content="...">` — 속성 순서가 뒤바뀐 경우도 받는다. */
export function readMeta(html: string, name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]*content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${escaped}["']`, 'i'),
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(html)
    if (match?.[1]) {
      const value = decodeEntities(match[1])
      if (value) return value
    }
  }
  return null
}

/** JSON-LD 블록 전부에서 Event를 찾는다. @graph 안에 든 경우도 본다. */
export function readEventJsonLd(html: string): z.infer<typeof EventSchema> | null {
  const blocks = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )

  for (const block of blocks) {
    const body = block[1]
    if (!body) continue

    let parsed: unknown
    try {
      parsed = JSON.parse(body)
    } catch {
      continue // 깨진 JSON-LD는 흔하다. 하나 실패해도 나머지를 본다.
    }

    const queue: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed]
    while (queue.length > 0) {
      const node = queue.shift()
      if (!node || typeof node !== 'object') continue

      const record = node as Record<string, unknown>
      if (Array.isArray(record['@graph'])) queue.push(...record['@graph'])

      const rawType = record['@type']
      const types = Array.isArray(rawType) ? rawType : [rawType]
      const isEvent = types.some((type) => typeof type === 'string' && /Event/i.test(type))
      if (!isEvent) continue

      const candidate = EventSchema.safeParse(record)
      if (candidate.success) return candidate.data
    }
  }
  return null
}

/** ISO 날짜만 받는다. "8월 첫째 주" 같은 표현은 짐작하지 않는다. */
export function toDateOnly(value: string | undefined): string | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  return match ? match[0] : null
}

function firstImage(image: z.infer<typeof EventSchema>['image']): string | null {
  if (typeof image === 'string') return image
  if (Array.isArray(image)) return image[0] ?? null
  if (image && typeof image === 'object' && 'url' in image) return image.url
  return null
}

function flattenAddress(address: NonNullable<z.infer<typeof EventSchema>['location']>['address']) {
  if (!address) return null
  if (typeof address === 'string') return address
  return (
    [address.addressRegion, address.addressLocality, address.streetAddress]
      .filter(Boolean)
      .join(' ')
      .trim() || null
  )
}

export function extractFromHtml(html: string, url: string): ExtractedFacts {
  const foundVia: string[] = []
  const event = readEventJsonLd(html)
  if (event) foundVia.push('JSON-LD Event')

  const ogTitle = readMeta(html, 'og:title')
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]
  const title = event?.name ?? ogTitle ?? (titleTag ? decodeEntities(titleTag) : null)
  if (!event?.name && ogTitle) foundVia.push('Open Graph')

  const description = event?.description ?? readMeta(html, 'og:description') ?? null
  const imageUrl = firstImage(event?.image) ?? readMeta(html, 'og:image')
  const siteName = readMeta(html, 'og:site_name')

  const startDate = toDateOnly(event?.startDate)
  const endDate = toDateOnly(event?.endDate)
  const venueName = event?.location?.name ?? null
  const address = flattenAddress(event?.location?.address)

  const missing: string[] = []
  if (!title) missing.push('title')
  if (!startDate) missing.push('start_date')
  if (!endDate) missing.push('end_date')
  if (!venueName && !address) missing.push('venue')
  if (!imageUrl) missing.push('image')

  return {
    url,
    title,
    description,
    imageUrl: imageUrl ? absoluteUrl(imageUrl, url) : null,
    siteName,
    startDate,
    endDate,
    venueName,
    address,
    foundVia,
    missing,
  }
}

function absoluteUrl(value: string, base: string): string {
  try {
    return new URL(value, base).toString()
  } catch {
    return value
  }
}

const MAX_BYTES = 2_000_000
const TIMEOUT_MS = 12_000

/**
 * 원문이 아니라 껍데기인 주소.
 *
 * 구글 뉴스 링크는 자바스크립트로 원문에 넘긴다. 서버에서 받으면 구글 뉴스
 * 페이지가 오고, 그걸 그대로 읽으면 제목이 "Google News"인 항목이 만들어진다.
 * 실제로 그렇게 됐다. **읽히는 것과 읽어야 할 것이 다르면 멈춘다.**
 */
const WRAPPER_HOSTS = [/(^|\.)news\.google\.com$/i, /(^|\.)t\.co$/i, /(^|\.)bit\.ly$/i]

export async function fetchAndExtract(rawUrl: string): Promise<ExtractedFacts> {
  let url: URL
  try {
    url = new URL(rawUrl.trim())
  } catch {
    throw new ExtractError('주소 형식이 아닙니다. https:// 로 시작하는 주소를 넣어주세요.')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new ExtractError('http 또는 https 주소만 읽을 수 있습니다.')
  }
  if (WRAPPER_HOSTS.some((pattern) => pattern.test(url.hostname))) {
    throw new ExtractError(
      '구글 뉴스를 거치는 링크라 원문을 읽을 수 없습니다. ' +
        '기사를 열어 주소창의 실제 주소를 복사해 넣어주세요. ' +
        '더 좋은 것은 기사 안에 있는 주최 측 공식 페이지 주소입니다.',
    )
  }

  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      // 정직하게 밝힌다. 차단하고 싶은 쪽이 차단할 수 있어야 한다.
      'User-Agent': 'today-where/0.1 (+https://carrygoseoul.com)',
      Accept: 'text/html,application/xhtml+xml',
    },
    redirect: 'follow',
  })

  if (!response.ok) {
    throw new ExtractError(`페이지가 ${response.status}를 반환했습니다. 주소를 확인해주세요.`)
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('html')) {
    throw new ExtractError(`HTML이 아닙니다 (${contentType || '형식 불명'}).`)
  }

  const buffer = await response.arrayBuffer()
  if (buffer.byteLength > MAX_BYTES) {
    throw new ExtractError('페이지가 너무 큽니다.')
  }

  const html = new TextDecoder('utf-8').decode(buffer)
  return extractFromHtml(html, response.url || url.toString())
}
