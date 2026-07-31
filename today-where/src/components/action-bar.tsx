'use client'

import { useEffect, useState } from 'react'
import type { Locale } from '@/lib/locale'
import { t } from '@/lib/i18n'
import { isSaved, toggleSaved } from '@/lib/saved-store'
import { track } from '@/lib/track'

/**
 * UI_UX.md: 1차 CTA는 길찾기. 2차는 공식사이트와 저장.
 * 이 셋이 Decision Rate의 분자 전부다 (DECISIONS.md D-10).
 */
export function ActionBar({
  locale,
  experienceId,
  title,
  lat,
  lng,
  officialUrl,
}: {
  locale: Locale
  experienceId: string
  title: string
  lat: number
  lng: number
  officialUrl: string | null
}) {
  const [saved, setSaved] = useState(false)

  // localStorage는 서버에 없으므로 마운트 후에 읽는다.
  useEffect(() => {
    setSaved(isSaved(experienceId))
    track('view', { experienceId, surface: 'detail' })
  }, [experienceId])

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=`

  return (
    <div className="actions">
      <a
        className="action action-primary"
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('open_navigation', { experienceId, surface: 'detail' })}
      >
        {t(locale, 'openNavigation')}
        <span className="sr-only"> — {title}</span>
      </a>

      {officialUrl ? (
        <a
          className="action"
          href={officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('open_official', { experienceId, surface: 'detail' })}
        >
          {t(locale, 'officialSite')}
        </a>
      ) : null}

      <button
        type="button"
        className="action"
        aria-pressed={saved}
        onClick={() => {
          const next = toggleSaved(experienceId)
          setSaved(next)
          track(next ? 'save' : 'unsave', { experienceId, surface: 'detail' })
        }}
      >
        {saved ? t(locale, 'saved') : t(locale, 'save')}
      </button>
    </div>
  )
}
