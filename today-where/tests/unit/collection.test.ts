import { describe, expect, it } from 'vitest'
import {
  isEffectivelyPermanent,
  isRealPlace,
  isUsable,
  mapCategory,
  normalize,
  parseCoords,
  parseDate,
  parseFee,
  type SeoulEventRow,
} from '@/services/collection/seoul-event'
import { toSlug } from '@/services/collection/ingest'
import { endingSentence, startingSentence } from '@/services/editorial/rules'

/**
 * 여기서 지키는 것은 파싱의 정확도가 아니라 **지어내지 않는가**이다.
 * 값을 못 읽었을 때 그럴듯한 기본값이 나오면 그게 버그다.
 */

describe('parseDate', () => {
  it('두 가지 표기를 모두 읽는다', () => {
    expect(parseDate('2026-08-03')?.toISOString()).toBe('2026-08-03T00:00:00.000Z')
    expect(parseDate('2026-08-03 00:00:00.0')?.toISOString()).toBe('2026-08-03T00:00:00.000Z')
  })

  it('못 읽으면 오늘 날짜로 때우지 않는다', () => {
    expect(parseDate(undefined)).toBeNull()
    expect(parseDate('상시')).toBeNull()
    expect(parseDate('')).toBeNull()
  })
})

describe('parseCoords', () => {
  it('정상 행을 그대로 읽는다', () => {
    expect(parseCoords('37.5665', '126.9780')).toEqual({ lat: 37.5665, lng: 126.978 })
  })

  it('위경도가 뒤바뀐 행을 되돌린다', () => {
    expect(parseCoords('126.9780', '37.5665')).toEqual({ lat: 37.5665, lng: 126.978 })
  })

  it('서울 밖 좌표는 추측하지 않고 버린다', () => {
    expect(parseCoords('35.1796', '129.0756')).toEqual({ lat: null, lng: null }) // 부산
    expect(parseCoords('', '')).toEqual({ lat: null, lng: null })
    expect(parseCoords('없음', '없음')).toEqual({ lat: null, lng: null })
  })
})

describe('parseFee', () => {
  it('무료만 확정한다', () => {
    expect(parseFee(undefined, '무료')).toEqual({ isFree: true, priceText: null })
    expect(parseFee('무료', undefined)).toEqual({ isFree: true, priceText: null })
  })

  it('금액을 파싱해 만들어내지 않고 원문을 보존한다', () => {
    expect(parseFee('전석 30,000원', '유료')).toEqual({
      isFree: false,
      priceText: '전석 30,000원',
    })
  })

  it('알 수 없으면 null로 둔다', () => {
    expect(parseFee(undefined, undefined)).toEqual({ isFree: null, priceText: null })
  })
})

describe('mapCategory', () => {
  it('실제로 오는 CODENAME을 옮긴다', () => {
    expect(mapCategory('전시/미술')).toEqual({ category: 'exhibition', matched: true })
    expect(mapCategory('축제-문화예술')).toEqual({ category: 'festival', matched: true })
    expect(mapCategory('뮤지컬/오페라')).toEqual({ category: 'performance', matched: true })
    expect(mapCategory('콘서트')).toEqual({ category: 'performance', matched: true })
    expect(mapCategory('교육/체험')).toEqual({ category: 'workshop', matched: true })
    expect(mapCategory('기타')).toEqual({ category: 'other', matched: true })
  })

  it('모르는 값을 전시로 뭉개지 않는다', () => {
    expect(mapCategory('처음 보는 분류')).toEqual({ category: 'other', matched: false })
    expect(mapCategory(undefined)).toEqual({ category: 'other', matched: false })
  })
})

function row(overrides: Partial<SeoulEventRow> = {}): SeoulEventRow {
  return {
    TITLE: '서울시립미술관 여름 기획전',
    CODENAME: '전시/미술',
    GUNAME: '중구',
    PLACE: '서울시립미술관',
    STRTDATE: '2026-06-01 00:00:00.0',
    END_DATE: '2026-08-30 00:00:00.0',
    LAT: '37.5665',
    LOT: '126.9780',
    IS_FREE: '무료',
    ORG_LINK: 'https://sema.seoul.go.kr/',
    ...overrides,
  }
}

describe('normalize', () => {
  it('읽은 값과 못 읽은 값을 함께 남긴다', () => {
    const event = normalize(row())
    expect(event.externalTitle).toBe('서울시립미술관 여름 기획전')
    expect(event.district).toBe('중구')
    expect(event.isFree).toBe(true)
    expect(event.missing).toEqual([])
  })

  it('빠진 필드를 기록한다', () => {
    const event = normalize(row({ END_DATE: undefined, DATE: undefined, LAT: undefined }))
    expect(event.endDate).toBeNull()
    expect(event.missing).toContain('end_date')
    expect(event.missing).toContain('coords')
  })

  it('http가 아닌 링크는 링크로 치지 않는다', () => {
    const event = normalize(row({ ORG_LINK: '홈페이지 참조', HMPG_ADDR: undefined }))
    expect(event.officialUrl).toBeNull()
    expect(event.missing).toContain('official_url')
  })

  it('주최 링크와 서울문화포털 링크를 구분해 담는다', () => {
    const event = normalize(
      row({
        ORG_LINK: 'https://tickets.interpark.com/goods/26010350',
        HMPG_ADDR: 'https://culture.seoul.go.kr/culture/culture/cultureEvent/view.do?cultcode=1',
      }),
    )
    expect(event.officialUrl).toBe('https://tickets.interpark.com/goods/26010350')
    expect(event.listingUrl).toContain('culture.seoul.go.kr')
  })

  it('분류를 못 짚으면 조용히 넘어가지 않고 기록한다', () => {
    const event = normalize(row({ CODENAME: '처음 보는 분류' }))
    expect(event.category).toBe('other')
    expect(event.missing).toContain('category')
  })

  it('공연 시각과 관람 대상을 원문 그대로 보존한다', () => {
    const event = normalize(row({ PRO_TIME: '19:30', USE_TRGT: '성인, 청소년' }))
    expect(event.startTime).toBe('19:30')
    expect(event.audience).toBe('성인, 청소년')
  })
})

describe('isUsable', () => {
  const today = new Date('2026-07-01T00:00:00Z')

  it('기간·장소·좌표가 다 있어야 후보다', () => {
    expect(isUsable(normalize(row()), today)).toBe(true)
  })

  it('종료일이 없으면 "왜 오늘인가"를 만들 수 없으므로 제외한다', () => {
    expect(isUsable(normalize(row({ END_DATE: undefined, DATE: undefined })), today)).toBe(false)
  })

  it('좌표가 없으면 길찾기를 걸 수 없으므로 제외한다', () => {
    expect(isUsable(normalize(row({ LAT: undefined, LOT: undefined })), today)).toBe(false)
  })

  it('이미 끝난 것은 제외한다', () => {
    expect(isUsable(normalize(row({ END_DATE: '2026-06-30' })), today)).toBe(false)
  })

  it('서울 밖은 제외한다', () => {
    // 주최는 서울시립미술관인데 장소가 워싱턴 D.C.인 행이 있었다.
    // 좌표가 주최 기관 것이라 좌표 검사로는 걸리지 않는다.
    const abroad = normalize(row({ GUNAME: undefined, PLACE: '주워싱턴한국문화원' }))
    expect(abroad.missing).toContain('district')
    expect(isUsable(abroad, today)).toBe(false)
  })
})

describe('isRealPlace', () => {
  it('갈 수 없는 곳은 장소가 아니다', () => {
    expect(isRealPlace('온라인 접수')).toBe(false)
    expect(isRealPlace('온라인 ZOOM 또는 자기사랑 세미나실')).toBe(false)
    expect(isRealPlace('공연별 상이')).toBe(false)
    expect(isRealPlace('장소 미정')).toBe(false)
  })

  it('실제 장소는 통과시킨다', () => {
    expect(isRealPlace('세종체임버홀')).toBe(true)
    expect(isRealPlace('서울시립 북서울미술관')).toBe(true)
  })
})

describe('isEffectivelyPermanent', () => {
  const today = new Date('2026-07-31T00:00:00Z')

  it('2년 넘게 남은 것은 상설로 본다', () => {
    expect(isEffectivelyPermanent(normalize(row({ END_DATE: '2099-12-31' })), today)).toBe(true)
    expect(isEffectivelyPermanent(normalize(row({ END_DATE: '2029-12-30' })), today)).toBe(true)
  })

  it('연도 오타도 여기서 걸린다', () => {
    // 실데이터에 2626-08-08 이 있었다.
    expect(isEffectivelyPermanent(normalize(row({ END_DATE: '2626-08-08' })), today)).toBe(true)
  })

  it('정상 회기는 상설이 아니다', () => {
    expect(isEffectivelyPermanent(normalize(row({ END_DATE: '2026-09-05' })), today)).toBe(false)
  })
})

describe('toSlug', () => {
  it('같은 행사는 같은 slug를 받는다', () => {
    expect(toSlug('여름 기획전', '서울시립미술관')).toBe(toSlug('여름 기획전', '서울시립미술관'))
  })

  it('구두점을 털어낸다', () => {
    expect(toSlug('여름 기획전!', '서울시립미술관 (서소문본관)')).toBe(
      '여름-기획전-서울시립미술관-서소문본관',
    )
  })
})

describe('endingSentence', () => {
  it('남은 날짜에 따라 말이 달라진다', () => {
    expect(endingSentence(0, 3)).toBe('오늘이 마지막 날이에요.')
    expect(endingSentence(1, 3)).toBe('내일이면 끝나요.')
    expect(endingSentence(3, 3)).toBe('이번 주 토요일이면 끝나요.') // 수요일 + 3일
    expect(endingSentence(10, 3)).toBe('10일 뒤에 끝나요.')
  })

  it('멀거나 지난 것에는 급한 말을 붙이지 않는다', () => {
    expect(endingSentence(30, 3)).toBeNull()
    expect(endingSentence(-1, 3)).toBeNull()
  })

  it('40자를 넘지 않는다 (EDITORIAL_VOICE.md §2)', () => {
    for (let d = 0; d <= 14; d += 1) {
      const sentence = endingSentence(d, 0)
      if (sentence) expect(sentence.length).toBeLessThanOrEqual(40)
    }
  })
})

describe('startingSentence', () => {
  it('오늘·어제 시작한 것만 말한다', () => {
    expect(startingSentence(0)).toBe('오늘 시작했어요.')
    expect(startingSentence(2)).toBeNull()
  })
})
