import Link from 'next/link'
import type { Pick } from '@/services/recommendation/queries'
import { localizedPath, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { formatPeriod, formatPrice, endingLabel } from '@/lib/format'

/**
 * 카드에 노출하지 않는 것 (API_v1.md / UI_UX.md):
 * confidence 수치, 내부 랭킹 신호, "AI generated" 표기.
 * evidence는 예외 — 근거는 감추지 않는다.
 */
export function PickCard({
  pick,
  locale,
  showEvidence = true,
}: {
  pick: Pick
  locale: Locale
  showEvidence?: boolean
}) {
  const ending = endingLabel(locale, pick.endsInDays)

  return (
    <article className="card">
      <Link href={localizedPath(locale, `/e/${pick.slug}`)} className="card-link">
        <h3 className="card-title">{pick.title}</h3>
      </Link>

      <p className="card-why">{pick.whyToday}</p>

      <dl className="card-facts">
        <div>
          <dt>{t(locale, 'place')}</dt>
          <dd>
            {pick.venueName}
            {pick.district ? <span className="dim"> · {pick.district}</span> : null}
          </dd>
        </div>
        <div>
          <dt>{t(locale, 'period')}</dt>
          <dd>{formatPeriod(locale, pick.startDate, pick.endDate, pick.isPermanent)}</dd>
        </div>
        <div>
          <dt>{t(locale, 'price')}</dt>
          <dd>{formatPrice(locale, pick.priceMin, pick.priceMax, pick.isFree)}</dd>
        </div>
      </dl>

      {ending ? <p className="urgent">{ending}</p> : null}

      {showEvidence && pick.evidence.length > 0 ? (
        <ul className="evidence">
          {pick.evidence.slice(0, 2).map((note, i) => (
            <li key={i}>
              <span className="evidence-claim">{note.claim}</span>
              <span className="evidence-source">{note.provider}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}
