'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { localizedPath, type Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { readSaved } from '@/lib/saved-store'

type SavedItem = {
  experienceId: string
  slug: string
  title: string
  venueName: string
  period: string
  ended: boolean
}

/**
 * 저장 목록은 브라우저에 있지만, 표시되는 사실은 서버에서 다시 읽는다 (ADR-010).
 * 저장해둔 항목이 종료됐으면 종료됐다고 보인다.
 */
export function SavedList({ locale }: { locale: Locale }) {
  const [items, setItems] = useState<SavedItem[] | null>(null)

  useEffect(() => {
    const ids = readSaved()
    if (ids.length === 0) {
      setItems([])
      return
    }
    const url = `/api/experiences?ids=${encodeURIComponent(ids.join(','))}&lang=${locale}`
    fetch(url)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json: { data?: SavedItem[] }) => setItems(json.data ?? []))
      .catch(() => setItems([]))
  }, [locale])

  if (items === null) return <p className="dim">…</p>
  if (items.length === 0) return <p className="empty">{t(locale, 'nothingSaved')}</p>

  return (
    <ul className="results stack">
      {items.map((item) => (
        <li key={item.experienceId} className="result">
          <Link href={localizedPath(locale, `/e/${item.slug}`)}>{item.title}</Link>
          <p className="dim">
            {item.venueName} · {item.period}
            {item.ended ? ` · ${t(locale, 'ended')}` : ''}
          </p>
        </li>
      ))}
    </ul>
  )
}
