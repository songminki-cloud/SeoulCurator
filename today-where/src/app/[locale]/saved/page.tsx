import { notFound } from 'next/navigation'
import { isLocale, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { SavedList } from '@/components/saved-list'

export default async function SavedPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()
  const locale: Locale = raw

  return (
    <div className="stack-lg">
      <section className="lede">
        <h1 className="lede-title">{t(locale, 'savedTitle')}</h1>
        <p className="lede-context">{t(locale, 'savedLocalNote')}</p>
      </section>
      <SavedList locale={locale} />
    </div>
  )
}
