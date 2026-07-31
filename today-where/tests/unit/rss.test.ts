import { describe, expect, it } from 'vitest'
import { parseRss } from '@/services/discovery/rss'

const FEED = `<?xml version="1.0"?>
<rss version="2.0"><channel>
<item>
  <title>성수동에 새 팝업스토어 문 연다</title>
  <link>https://news.google.com/rss/articles/abc123</link>
  <pubDate>Thu, 31 Jul 2026 09:00:00 GMT</pubDate>
  <description><![CDATA[<a href="x">기사 요약</a>]]></description>
  <source url="https://www.hankyung.com">한국경제</source>
</item>
<item>
  <title>제목만 있고 링크 없는 항목</title>
  <pubDate>Thu, 31 Jul 2026 09:00:00 GMT</pubDate>
</item>
<item>
  <title>매체 정보가 없는 기사</title>
  <link>https://www.example.co.kr/news/1</link>
</item>
</channel></rss>`

describe('parseRss', () => {
  it('제목·링크·매체·날짜를 읽는다', () => {
    const hits = parseRss(FEED)
    expect(hits[0]?.title).toBe('성수동에 새 팝업스토어 문 연다')
    expect(hits[0]?.source).toBe('한국경제')
    expect(hits[0]?.publishedAt?.toISOString()).toBe('2026-07-31T09:00:00.000Z')
  })

  it('CDATA와 태그를 벗긴다', () => {
    expect(parseRss(FEED)[0]?.snippet).toBe('기사 요약')
  })

  it('링크 없는 항목은 지어내지 않고 버린다', () => {
    const hits = parseRss(FEED)
    expect(hits.some((hit) => hit.title === '제목만 있고 링크 없는 항목')).toBe(false)
  })

  it('매체를 모르면 도메인에서 뽑는다', () => {
    const hits = parseRss(FEED)
    expect(hits.find((hit) => hit.title.includes('매체 정보가 없는'))?.source).toBe('example.co.kr')
  })

  it('항목이 없어도 깨지지 않는다', () => {
    expect(parseRss('<rss><channel></channel></rss>')).toEqual([])
  })
})
