import Link from 'next/link'
import { DEFAULT_LOCALE } from '@/lib/locale'
import { t } from '@/lib/i18n'

export default function NotFound() {
  const locale = DEFAULT_LOCALE
  return (
    <div className="stack">
      <h1 className="lede-title">{t(locale, 'notFound')}</h1>
      <p>
        <Link href="/">{t(locale, 'backHome')}</Link>
      </p>
    </div>
  )
}
