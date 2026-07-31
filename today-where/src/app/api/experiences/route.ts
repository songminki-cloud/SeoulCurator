import { NextResponse } from 'next/server'
import { getExperiencesByIds } from '@/services/experience/queries'
import { isLocale, DEFAULT_LOCALE } from '@/lib/locale'
import { formatPeriod } from '@/lib/format'

/** Saved 화면 전용 일괄 조회 (API_v1.md). 최대 100개. */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const rawIds = url.searchParams.get('ids') ?? ''
  const langParam = url.searchParams.get('lang') ?? DEFAULT_LOCALE
  const locale = isLocale(langParam) ? langParam : DEFAULT_LOCALE

  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const ids = rawIds
    .split(',')
    .map((s) => s.trim())
    .filter((s) => uuid.test(s))
    .slice(0, 100)

  const rows = await getExperiencesByIds(ids, locale)
  const now = new Date()

  return NextResponse.json({
    data: rows.map((row) => ({
      experienceId: row.experienceId,
      slug: row.slug,
      title: row.title,
      venueName: row.venueName,
      period: formatPeriod(locale, row.startDate, row.endDate, row.isPermanent),
      ended: row.endDate ? row.endDate < now : false,
    })),
    meta: { count: rows.length, lang: locale },
  })
}
