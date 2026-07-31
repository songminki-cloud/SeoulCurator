import type { Locale } from './locale'
import { t } from './i18n'

const DATE_LOCALE: Record<Locale, string> = {
  ko: 'ko-KR',
  en: 'en-US',
  ja: 'ja-JP',
  zh: 'zh-CN',
}

export function formatDate(locale: Locale, date: Date): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatPeriod(
  locale: Locale,
  start: Date | null,
  end: Date | null,
  isPermanent: boolean,
): string {
  if (isPermanent) {
    return { ko: '상시', en: 'Ongoing', ja: '通年', zh: '常设' }[locale]
  }
  if (start && end) return `${formatDate(locale, start)} – ${formatDate(locale, end)}`
  if (end) return `– ${formatDate(locale, end)}`
  if (start) return `${formatDate(locale, start)} –`
  return '—'
}

export function formatPrice(
  locale: Locale,
  min: number | null,
  max: number | null,
  isFree: boolean | null,
): string {
  if (isFree) return t(locale, 'free')
  if (min == null && max == null) return '—'

  const fmt = (value: number) =>
    new Intl.NumberFormat(DATE_LOCALE[locale], {
      style: 'currency',
      currency: 'KRW',
      maximumFractionDigits: 0,
    }).format(value)

  if (min != null && max != null && min !== max) return `${fmt(min)} – ${fmt(max)}`
  const single = min ?? max
  return single == null ? '—' : fmt(single)
}

/**
 * 마감 임박 문구. 근거 없는 부풀림을 하지 않는다 —
 * end_date에서 계산된 사실만 말한다 (EDITORIAL_VOICE.md §5).
 */
export function endingLabel(locale: Locale, endsInDays: number | null): string | null {
  if (endsInDays == null || endsInDays < 0 || endsInDays > 7) return null

  if (endsInDays === 0) {
    return { ko: '오늘까지', en: 'Last day', ja: '本日まで', zh: '仅剩今天' }[locale]
  }
  if (endsInDays === 1) {
    return { ko: '내일까지', en: 'Ends tomorrow', ja: '明日まで', zh: '明天结束' }[locale]
  }
  return {
    ko: `${endsInDays}일 남았어요`,
    en: `${endsInDays} days left`,
    ja: `あと${endsInDays}日`,
    zh: `还剩 ${endsInDays} 天`,
  }[locale]
}

const WEATHER_LINE: Record<string, Record<Locale, string>> = {
  rain: {
    ko: '비가 와요. 실내가 편해요.',
    en: 'Rain today. Indoors is easier.',
    ja: '雨です。屋内が楽です。',
    zh: '今天下雨，室内更方便。',
  },
  snow: {
    ko: '눈이 와요.',
    en: 'Snow today.',
    ja: '雪です。',
    zh: '今天下雪。',
  },
  clear: {
    ko: '맑아요.',
    en: 'Clear today.',
    ja: '晴れです。',
    zh: '今天晴。',
  },
  cloudy: {
    ko: '흐려요.',
    en: 'Cloudy today.',
    ja: '曇りです。',
    zh: '今天多云。',
  },
}

export function weatherLine(
  locale: Locale,
  code: string | null,
  temperatureC: number | null,
): string | null {
  const parts: string[] = []
  if (code && WEATHER_LINE[code]) parts.push(WEATHER_LINE[code][locale])
  if (temperatureC != null) parts.push(`${Math.round(temperatureC)}°`)
  return parts.length ? parts.join(' ') : null
}
