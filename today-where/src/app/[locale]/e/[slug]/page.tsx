import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { isLocale, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { formatPeriod, formatPrice } from '@/lib/format'
import { getExperienceBySlug } from '@/services/experience/queries'
import { ActionBar } from '@/components/action-bar'

export const revalidate = 300

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) return {}
  const detail = await getExperienceBySlug(slug, raw)
  if (!detail) return {}
  return {
    title: detail.title,
    description: detail.whyToday ?? detail.description ?? undefined,
  }
}

export default async function DetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale: raw, slug } = await params
  if (!isLocale(raw)) notFound()
  const locale: Locale = raw

  const detail = await getExperienceBySlug(slug, locale)
  if (!detail) notFound()

  const official = detail.links.find((l) => l.type === 'official')
  const hero = detail.images[0]

  return (
    <article className="stack-lg detail">
      {/* UI_UX.md 정보 순서: Why Today가 먼저다. 사진보다 앞선다. */}
      {detail.whyToday ? (
        <section className="whytoday">
          <h2 className="eyebrow">{t(locale, 'whyToday')}</h2>
          <p className="whytoday-lead">{detail.whyToday}</p>
          {detail.whyTodayDetail ? (
            <p className="whytoday-detail">{detail.whyTodayDetail}</p>
          ) : null}
        </section>
      ) : null}

      <h1 className="detail-title">{detail.title}</h1>

      {hero ? (
        // 외부 이미지 도메인이 발행마다 달라지므로 next/image 최적화를 쓰지 않는다.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="hero" src={hero.url} alt={hero.alt ?? ''} loading="lazy" />
      ) : null}

      {detail.description ? <p className="detail-body">{detail.description}</p> : null}

      <section className="stack">
        <h2 className="section-title">{t(locale, 'keyFacts')}</h2>
        <dl className="facts">
          <div>
            <dt>{t(locale, 'place')}</dt>
            <dd>
              {detail.venueName}
              <span className="dim"> · {detail.address}</span>
            </dd>
          </div>
          <div>
            <dt>{t(locale, 'period')}</dt>
            <dd>
              {formatPeriod(locale, detail.startDate, detail.endDate, detail.isPermanent)}
            </dd>
          </div>
          <div>
            <dt>{t(locale, 'price')}</dt>
            <dd>
              {formatPrice(locale, detail.priceMin, detail.priceMax, detail.isFree)}
              {detail.reservationRequired ? (
                <span className="dim"> · {t(locale, 'reservationRequired')}</span>
              ) : null}
            </dd>
          </div>
        </dl>
      </section>

      {detail.tags.length > 0 ? (
        <ul className="tags">
          {detail.tags.map((tag) => (
            <li key={`${tag.axis}:${tag.code}`} className="tag">
              {tag.label}
            </li>
          ))}
        </ul>
      ) : null}

      {/* 근거는 감추지 않는다 (EVIDENCE_MODEL.md). confidence 수치는 내부값이라 뺀다. */}
      {detail.evidence.length > 0 ? (
        <section className="stack">
          <h2 className="section-title">{t(locale, 'evidence')}</h2>
          <ul className="evidence evidence-full">
            {detail.evidence.map((note, i) => (
              <li key={i}>
                <span className="evidence-claim">{note.claim}</span>
                <span className="evidence-source">{note.provider}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ActionBar
        locale={locale}
        experienceId={detail.experienceId}
        title={detail.title}
        lat={detail.lat}
        lng={detail.lng}
        officialUrl={official?.url ?? null}
      />
    </article>
  )
}
