'use client'

import { usePathname, useRouter } from 'next/navigation'
import { LOCALES, LOCALE_LABEL, DEFAULT_LOCALE, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'

/**
 * 언어 버튼. 라우트를 전환한다 (DECISIONS.md D-13).
 * 방문 시점 번역이 아니라 이미 번역되어 저장된 페이지로 이동하는 것이다.
 */
export function LanguageSwitch({ locale }: { locale: Locale }) {
  const pathname = usePathname()
  const router = useRouter()

  // 미들웨어가 /ko를 붙여 재작성하므로 usePathname은 접두사 없는 경로를 준다.
  const bare = LOCALES.reduce(
    (path, l) => (path === `/${l}` ? '/' : path.replace(new RegExp(`^/${l}/`), '/')),
    pathname,
  )

  function switchTo(next: Locale) {
    const prefix = next === DEFAULT_LOCALE ? '' : `/${next}`
    router.push(`${prefix}${bare === '/' ? '' : bare}` || '/')
  }

  return (
    <nav className="lang" aria-label={t(locale, 'language')}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => switchTo(l)}
          aria-current={l === locale ? 'true' : undefined}
          className="lang-btn"
          lang={l}
        >
          {LOCALE_LABEL[l]}
        </button>
      ))}
    </nav>
  )
}
