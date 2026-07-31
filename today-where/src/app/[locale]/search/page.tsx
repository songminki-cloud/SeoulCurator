import { notFound } from 'next/navigation'
import Link from 'next/link'
import { isLocale, localizedPath, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { formatPeriod } from '@/lib/format'
import { searchExperiences } from '@/services/experience/queries'

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string; category?: string; area?: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()
  const locale: Locale = raw
  const { q = '', category, area } = await searchParams

  const results = await searchExperiences(q, locale, { category, area })

  return (
    <div className="stack-lg">
      <section className="lede">
        <h1 className="lede-title">{t(locale, 'search')}</h1>
      </section>

      <form className="searchbar" action={localizedPath(locale, '/search')} method="get">
        <label className="sr-only" htmlFor="q">
          {t(locale, 'search')}
        </label>
        <input id="q" name="q" type="search" defaultValue={q} autoComplete="off" />
        <button type="submit">{t(locale, 'search')}</button>
      </form>

      <ul className="results stack">
        {results.map((item) => (
          <li key={item.experienceId} className="result">
            <Link href={localizedPath(locale, `/e/${item.slug}`)}>{item.title}</Link>
            <p className="dim">
              {item.venueName}
              {' · '}
              {formatPeriod(locale, item.startDate, item.endDate, item.isPermanent)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
