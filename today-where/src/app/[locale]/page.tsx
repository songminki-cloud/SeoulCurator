import { notFound } from 'next/navigation'
import { isLocale, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { weatherLine } from '@/lib/format'
import {
  getLivePicks,
  getEndingSoon,
  getTodayContext,
} from '@/services/recommendation/queries'
import { PickCard } from '@/components/pick-card'

export const revalidate = 300

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()
  const locale: Locale = raw

  const [picks, context] = await Promise.all([getLivePicks(locale), getTodayContext()])
  const endingSoon = await getEndingSoon(
    locale,
    picks.map((p) => p.experienceId),
  )

  const weather = context
    ? weatherLine(locale, context.weather_code, context.temperature_c?.toNumber() ?? null)
    : null

  return (
    <div className="stack-lg">
      <section className="lede">
        <h1 className="lede-title">{t(locale, 'todaysPicks')}</h1>
        {weather ? <p className="lede-context">{weather}</p> : null}
      </section>

      {picks.length === 0 ? (
        <p className="empty">{t(locale, 'nothingToday')}</p>
      ) : (
        <ul className="feed stack-lg">
          {picks.map((pick) => (
            <li key={pick.recommendationId}>
              <PickCard pick={pick} locale={locale} />
            </li>
          ))}
        </ul>
      )}

      {endingSoon.length > 0 ? (
        <section className="stack">
          <h2 className="section-title">{t(locale, 'endingSoon')}</h2>
          <ul className="feed stack">
            {endingSoon.map((pick) => (
              <li key={pick.recommendationId}>
                <PickCard pick={pick} locale={locale} showEvidence={false} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
