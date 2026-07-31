/** 지원 언어. 한국어가 원본이고 나머지는 translations 테이블에 있다 (DECISIONS.md D-13). */
export const LOCALES = ['ko', 'en', 'ja', 'zh'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'ko'

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value)
}

/** URL 세그먼트 → 로케일. 한국어는 세그먼트가 없다(`/`). */
export function localeFromSegment(segment: string | undefined): Locale {
  if (!segment) return DEFAULT_LOCALE
  return isLocale(segment) ? segment : DEFAULT_LOCALE
}

/** 로케일 → 경로 접두사. 한국어는 빈 문자열. */
export function localePrefix(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? '' : `/${locale}`
}

export function localizedPath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${localePrefix(locale)}${clean === '/' ? '' : clean}` || '/'
}

export const LOCALE_LABEL: Record<Locale, string> = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
  zh: '中文',
}

/** <html lang> 및 hreflang 값 */
export const LOCALE_TAG: Record<Locale, string> = {
  ko: 'ko-KR',
  en: 'en',
  ja: 'ja',
  zh: 'zh-Hans',
}
