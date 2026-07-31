import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import '../globals.css'
import { LOCALES, LOCALE_TAG, isLocale, localizedPath, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { LanguageSwitch } from '@/components/language-switch'
import { SiteNav } from '@/components/site-nav'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  if (!isLocale(raw)) return {}
  const locale: Locale = raw

  const title = `${t(locale, 'siteName')} — ${t(locale, 'siteRegion')}`

  // 각 언어 라우트가 독립적으로 색인되도록 상호 선언한다 (DECISIONS.md D-13).
  const languages = Object.fromEntries(
    LOCALES.map((l) => [LOCALE_TAG[l], `${SITE_URL}${localizedPath(l, '/')}`]),
  )

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s — ${t(locale, 'siteName')}` },
    description: t(locale, 'tagline'),
    alternates: {
      canonical: `${SITE_URL}${localizedPath(locale, '/')}`,
      languages,
    },
    openGraph: {
      title,
      description: t(locale, 'tagline'),
      locale: LOCALE_TAG[locale],
      type: 'website',
    },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()
  const locale: Locale = raw

  return (
    <html lang={LOCALE_TAG[locale]}>
      <body>
        <a className="skip-link" href="#main">
          {t(locale, 'skipToContent')}
        </a>

        <header className="masthead">
          <div className="masthead-inner">
            <Link href={localizedPath(locale, '/')} className="wordmark">
              <span className="wordmark-name">{t(locale, 'siteName')}</span>
              <span className="wordmark-region">{t(locale, 'siteRegion')}</span>
            </Link>
            <LanguageSwitch locale={locale} />
          </div>
          <SiteNav locale={locale} />
        </header>

        <main id="main" className="shell">
          {children}
        </main>

        <footer className="footer">
          <p>
            {t(locale, 'siteName')} — {t(locale, 'siteRegion')}
          </p>
        </footer>
      </body>
    </html>
  )
}
