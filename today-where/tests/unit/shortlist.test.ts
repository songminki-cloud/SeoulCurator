import { describe, expect, it } from 'vitest'
import { classifyBucket, selectShortlist, type ShortlistCandidate } from '@/services/editorial/shortlist'
import { venueGroupKey } from '@/lib/venue'

function candidate(overrides: Partial<ShortlistCandidate> & { experienceId: string }): ShortlistCandidate {
  return {
    venueKey: `venue-${overrides.experienceId}`,
    category: 'exhibition',
    district: '중구',
    endsInDays: 3,
    startedDaysAgo: 10,
    ...overrides,
  }
}

describe('classifyBucket', () => {
  it('오늘이어야 할 이유가 없으면 후보가 아니다', () => {
    expect(classifyBucket(candidate({ experienceId: 'a', endsInDays: 90, startedDaysAgo: 30 }))).toBeNull()
    expect(classifyBucket(candidate({ experienceId: 'b', endsInDays: -1 }))).toBeNull()
  })

  it('마감과 시작을 구분한다', () => {
    expect(classifyBucket(candidate({ experienceId: 'c', endsInDays: 0 }))).toBe('ending_today')
    expect(classifyBucket(candidate({ experienceId: 'd', endsInDays: 5 }))).toBe('ending_soon')
    expect(classifyBucket(candidate({ experienceId: 'e', endsInDays: 60, startedDaysAgo: 0 }))).toBe(
      'just_started',
    )
    expect(classifyBucket(candidate({ experienceId: 'f', endsInDays: 12, startedDaysAgo: 30 }))).toBe(
      'ending_later',
    )
  })
})

describe('selectShortlist', () => {
  it('같은 건물을 두 번 올리지 않는다', () => {
    const items = Array.from({ length: 10 }, (_, i) =>
      candidate({ experienceId: `e${i}`, venueKey: '마포아트센터', endsInDays: 0 }),
    )
    expect(selectShortlist(items)).toHaveLength(1)
  })

  it('한 분류가 목록을 독점하지 않는다', () => {
    const items = Array.from({ length: 50 }, (_, i) =>
      candidate({
        experienceId: `e${i}`,
        venueKey: `v${i}`,
        district: `구${i}`,
        category: 'workshop',
        endsInDays: 0,
      }),
    )
    const picked = selectShortlist(items, { limit: 30 })
    expect(picked.length).toBeLessThanOrEqual(10)
  })

  it('한 자치구에 몰리지 않는다', () => {
    const items = Array.from({ length: 50 }, (_, i) =>
      candidate({
        experienceId: `e${i}`,
        venueKey: `v${i}`,
        district: '강남구',
        category: i % 2 === 0 ? 'exhibition' : 'performance',
        endsInDays: 0,
      }),
    )
    const picked = selectShortlist(items, { limit: 30 })
    expect(picked.length).toBeLessThanOrEqual(6)
  })

  it('마감 임박만 모아 놓지 않는다', () => {
    const ending = Array.from({ length: 40 }, (_, i) =>
      candidate({
        experienceId: `end${i}`,
        venueKey: `ve${i}`,
        district: `구${i}`,
        category: ['exhibition', 'performance', 'festival', 'workshop'][i % 4] ?? 'other',
        endsInDays: 0,
      }),
    )
    const starting = Array.from({ length: 10 }, (_, i) =>
      candidate({
        experienceId: `new${i}`,
        venueKey: `vn${i}`,
        district: `신구${i}`,
        category: ['exhibition', 'performance', 'festival', 'workshop'][i % 4] ?? 'other',
        endsInDays: 60,
        startedDaysAgo: 0,
      }),
    )

    const picked = selectShortlist([...ending, ...starting], { limit: 30 })
    const newlyStarted = picked.filter((item) => item.experienceId.startsWith('new'))
    expect(newlyStarted.length).toBeGreaterThan(0)
  })

  it('후보가 적으면 있는 만큼만 낸다', () => {
    const picked = selectShortlist([candidate({ experienceId: 'only', endsInDays: 0 })], { limit: 30 })
    expect(picked).toHaveLength(1)
  })

  it('이유를 만들 수 없는 항목은 아예 빠진다', () => {
    const items = [candidate({ experienceId: 'far', endsInDays: 200, startedDaysAgo: 50 })]
    expect(selectShortlist(items)).toHaveLength(0)
  })
})

describe('venueGroupKey', () => {
  it('층·호실을 떼고 같은 건물로 묶는다', () => {
    expect(venueGroupKey('마포구립서강도서관 4층 어린이자료실 내 해봄')).toBe('마포구립서강도서관')
    expect(venueGroupKey('마포구립서강도서관')).toBe('마포구립서강도서관')
    expect(venueGroupKey('구립증산도서관 3층 가족열람실')).toBe('구립증산도서관')
    expect(venueGroupKey('서울시립 북서울미술관 스튜디오 1')).toBe('서울시립 북서울미술관')
  })

  it('공연장 이름이 붙어도 건물로 묶는다', () => {
    expect(venueGroupKey('마포아트센터 플레이맥')).toBe('마포아트센터')
    expect(venueGroupKey('마포아트센터 아트홀맥')).toBe('마포아트센터')
    expect(venueGroupKey('강동아트센터 대극장 한강')).toBe('강동아트센터')
  })

  it('건물 이름 자체는 자르지 않는다', () => {
    expect(venueGroupKey('세종체임버홀')).toBe('세종체임버홀')
    expect(venueGroupKey('영등포아트홀')).toBe('영등포아트홀')
    expect(venueGroupKey('예술공간 혜화')).toBe('예술공간 혜화')
  })

  it('괄호 안 주소를 떼어낸다', () => {
    expect(venueGroupKey('동대문디자인플라자(DDP) 쇼룸 1층 (서울 중구 을지로 281)')).toBe(
      '동대문디자인플라자 쇼룸',
    )
  })
})
