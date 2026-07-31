import { describe, it, expect } from 'vitest'
import { endingLabel, formatPrice, formatPeriod } from '@/lib/format'
import { localizedPath, localeFromSegment, isLocale } from '@/lib/locale'

describe('endingLabel', () => {
  it('오늘 끝나면 오늘까지라고 말한다', () => {
    expect(endingLabel('ko', 0)).toBe('오늘까지')
    expect(endingLabel('en', 0)).toBe('Last day')
  })

  it('8일 이상 남으면 마감 문구를 붙이지 않는다', () => {
    // 근거 없이 급하다고 말하지 않는다 (EDITORIAL_VOICE.md §4)
    expect(endingLabel('ko', 8)).toBeNull()
    expect(endingLabel('ko', 40)).toBeNull()
  })

  it('이미 끝난 것에는 마감 문구를 붙이지 않는다', () => {
    expect(endingLabel('ko', -1)).toBeNull()
  })

  it('기간이 없으면 아무 말도 하지 않는다', () => {
    expect(endingLabel('ko', null)).toBeNull()
  })
})

describe('formatPrice', () => {
  it('무료는 무료라고 쓴다', () => {
    expect(formatPrice('ko', 0, 0, true)).toBe('무료')
    expect(formatPrice('en', 0, 0, true)).toBe('Free')
  })

  it('가격을 모르면 지어내지 않는다', () => {
    expect(formatPrice('ko', null, null, null)).toBe('—')
  })
})

describe('formatPeriod', () => {
  it('상설은 상설이라고 쓴다', () => {
    expect(formatPeriod('ko', null, null, true)).toBe('상시')
  })

  it('기간을 모르면 지어내지 않는다', () => {
    expect(formatPeriod('ko', null, null, false)).toBe('—')
  })
})

describe('locale', () => {
  it('한국어는 접두사가 없다', () => {
    expect(localizedPath('ko', '/')).toBe('/')
    expect(localizedPath('ko', '/search')).toBe('/search')
  })

  it('나머지 언어는 접두사가 붙는다', () => {
    expect(localizedPath('en', '/')).toBe('/en')
    expect(localizedPath('ja', '/search')).toBe('/ja/search')
    expect(localizedPath('zh', '/e/abc')).toBe('/zh/e/abc')
  })

  it('모르는 세그먼트는 한국어로 떨어진다', () => {
    expect(localeFromSegment('fr')).toBe('ko')
    expect(localeFromSegment(undefined)).toBe('ko')
  })

  it('지원 언어만 통과시킨다', () => {
    expect(isLocale('ja')).toBe(true)
    expect(isLocale('fr')).toBe(false)
  })
})
