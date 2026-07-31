import { describe, expect, it } from 'vitest'
import { parseRss } from '@/services/discovery/rss'

const FEED = `<?xml version="1.0"?>
<rss version="2.0"><channel>
<item>
  <title>성수동에 새 팝업스토어 문 연다</title>
  <link>https://news.google.com/rss/articles/abc123</link>
  <pubDate>Thu, 31 Jul 2026 09:00:00 GMT</pubDate>
  <description><![CDATA[<a href="x">성수동에 새 팝업스토어 문 연다</a>&nbsp;<font>한국경제</font>]]></description>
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

  it('제목을 되풀이하는 설명은 버린다', () => {
    // 구글 뉴스의 description은 제목 + 매체명을 다시 담을 뿐이다.
    expect(parseRss(FEED)[0]?.snippet).toBe('')
  })

  it('엔티티로 감싼 태그가 텍스트로 되살아나지 않는다', () => {
    const feed = `<rss><channel><item>
      <title>전시 소식</title>
      <link>https://example.com/1</link>
      <description>&lt;a href="x"&gt;다른 내용&lt;/a&gt;&amp;nbsp;요약</description>
    </item></channel></rss>`
    const snippet = parseRss(feed)[0]?.snippet ?? ''
    expect(snippet).not.toContain('<a')
    expect(snippet).not.toContain('href')
    expect(snippet).toContain('다른 내용')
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

describe('fetchAndExtract 가드', () => {
  it('구글 뉴스 링크는 읽지 않고 멈춘다', async () => {
    const { fetchAndExtract, ExtractError } = await import('@/services/collection/page-extract')
    // 읽으면 제목이 "Google News"인 항목이 만들어진다. 실제로 그랬다.
    await expect(
      fetchAndExtract('https://news.google.com/rss/articles/CBMiZEFV'),
    ).rejects.toBeInstanceOf(ExtractError)
  })
})
