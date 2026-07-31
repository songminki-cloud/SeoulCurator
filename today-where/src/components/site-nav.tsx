'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LOCALES, localizedPath, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'

/** UI_UX의 하단 4탭 중 Explore는 Search에 흡수됐다 (DECISIONS.md D-2). */
export function SiteNav({ locale }: { locale: Locale }) {
  const pathname = usePathname()
  const bare = LOCALES.reduce(
    (path, l) => (path === `/${l}` ? '/' : path.replace(new RegExp(`^/${l}/`), '/')),
    pathname,
  )

  const items = [
    { href: '/', label: t(locale, 'todaysPicks') },
    { href: '/search', label: t(locale, 'search') },
    { href: '/saved', label: t(locale, 'savedTitle') },
  ]

  return (
    <nav className="sitenav" aria-label={t(locale, 'siteName')}>
      {items.map((item) => {
        const active = item.href === '/' ? bare === '/' : bare.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={localizedPath(locale, item.href)}
            aria-current={active ? 'page' : undefined}
            className="sitenav-link"
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
