import { describe, expect, it } from 'vitest'
import {
  classifyBucket,
  runPenalty,
  selectShortlist,
  type ShortlistCandidate,
} from '@/services/editorial/shortlist'
import { venueGroupKey } from '@/lib/venue'

function candidate(overrides: Partial<ShortlistCandidate> & { experienceId: string }): ShortlistCandidate {
  return {
    venueKey: `venue-${overrides.experienceId}`,
    category: 'exhibition',
    district: '중구',
    endsInDays: 3,
    startedDaysAgo: 10,
    durationDays: 13,
    ...overrides,
  }
}

describe('classifyBucket', () => {
  it('오늘 하지 않는 것만 뺀다', () => {
    expect(classifyBucket(candidate({ experienceId: 'b', endsInDays: -1 }))).toBeNull()
    expect(classifyBucket(candidate({ experienceId: 'c', startedDaysAgo: -3 }))).toBeNull()
  })

  it('마감이 멀어도 오늘 하고 있으면 후보다', () => {
    expect(classifyBucket(candidate({ experienceId: 'a', endsInDays: 90, startedDaysAgo: 30 }))).toBe(
      'ongoing',
    )
  })

  it('마감과 시작을 구분한다', () => {
    expect(classifyBucket(candidate({ experienceId: 'c', endsInDays: 0 }))).toBe('ending_today')
    expect(classifyBucket(candidate({ experienceId: 'd', endsInDays: 5 }))).toBe('ending_soon')
    expect(classifyBucket(candidate({ experienceId: 'e', endsInDays: 60, startedDaysAgo: 0 }))).toBe(
      'just_started',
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

  it('마감이 멀어도 오늘 하고 있으면 후보다', () => {
    // 처음엔 여기서 빼고 있었다. 그 결과 기간이 긴 좋은 전시가 큐에 오르지 못했다.
    const items = [candidate({ experienceId: 'long', endsInDays: 200, startedDaysAgo: 50 })]
    expect(selectShortlist(items)).toHaveLength(1)
  })

  it('마감 임박이 목록의 절반을 넘지 않는다', () => {
    const make = (prefix: string, ends: number, duration: number) =>
      Array.from({ length: 30 }, (_, i) =>
        candidate({
          experienceId: `${prefix}${i}`,
          venueKey: `${prefix}v${i}`,
          district: `${prefix}구${i}`,
          category: ['exhibition', 'performance', 'festival', 'workshop'][i % 4] ?? 'other',
          endsInDays: ends,
          startedDaysAgo: 20,
          durationDays: duration,
        }),
      )

    const picked = selectShortlist([...make('end', 0, 1), ...make('on', 60, 90)], { limit: 30 })
    const ending = picked.filter((item) => item.experienceId.startsWith('end'))
    expect(ending.length).toBeLessThanOrEqual(15)
  })

  it('하루짜리 프로그램보다 기획전 회기를 위로 둔다', () => {
    const picked = selectShortlist(
      [
        candidate({ experienceId: 'oneday', venueKey: 'a', endsInDays: 0, durationDays: 1 }),
        candidate({ experienceId: 'run', venueKey: 'b', endsInDays: 0, durationDays: 44 }),
      ],
      { limit: 30 },
    )
    expect(picked[0]?.experienceId).toBe('run')
  })

  it('연중 운영 프로그램이 기획전을 밀어내지 않는다', () => {
    const picked = selectShortlist(
      [
        candidate({ experienceId: 'yearlong', venueKey: 'a', endsInDays: 150, durationDays: 360 }),
        candidate({ experienceId: 'run', venueKey: 'b', endsInDays: 30, durationDays: 60 }),
      ],
      { limit: 30 },
    )
    expect(picked[0]?.experienceId).toBe('run')
  })
})

describe('runPenalty', () => {
  it('기획전다운 회기에는 벌점이 없다', () => {
    expect(runPenalty(14)).toBe(0)
    expect(runPenalty(44)).toBe(0)
    expect(runPenalty(120)).toBe(0)
  })

  it('하루짜리와 연중 운영을 모두 뒤로 민다', () => {
    expect(runPenalty(1)).toBeGreaterThan(0)
    expect(runPenalty(365)).toBeGreaterThan(0)
  })

  it('짧은 쪽을 더 강하게 민다', () => {
    // 5개월 대형 기획전은 여전히 좋은 후보다. 하루짜리 프로그램은 아니다.
    expect(runPenalty(1)).toBeGreaterThan(runPenalty(150))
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

  it('한 시설이 표기만 다르게 여러 자리를 먹지 않게 한다', () => {
    const ddp = [
      'DDP 어울림광장',
      'DDP 어울림광장, 팔거리',
      'DDP 라운지 투어데스크 (아트홀 1층 A3, A4 출입문)',
      '동대문디자인플라자(DDP) 이간수문 전시장',
    ].map(venueGroupKey)
    expect(new Set(ddp).size).toBe(1)
  })

  it('쉼표 뒤 나열은 같은 시설의 다른 공간으로 본다', () => {
    expect(venueGroupKey('아르코예술극장, 아르코꿈밭극장, 종로아이들극장')).toBe('아르코예술극장')
  })

  it('괄호 안 주소를 떼어낸다', () => {
    expect(venueGroupKey('예술의전당 한가람미술관 3층 (서울 서초구)')).toBe('예술의전당')
  })
})
