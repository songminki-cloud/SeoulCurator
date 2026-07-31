'use client'

import { useActionState } from 'react'
import { approve, hold, reject } from './actions'
import type { QueueItem } from '@/services/editorial/queue'

const CATEGORY_LABEL: Record<string, string> = {
  exhibition: '전시',
  performance: '공연',
  festival: '축제',
  workshop: '교육·체험',
  market: '마켓',
  popup: '팝업',
  seasonal: '시즌',
  place: '장소',
  other: '기타',
}

function period(item: QueueItem): string {
  const format = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : '?')
  return `${format(item.startDate)} ~ ${format(item.endDate)}`
}

export function QueueCard({ item }: { item: QueueItem }) {
  const [error, submit, pending] = useActionState(approve, null)

  return (
    <article className="queue-card">
      {item.imageUrl ? (
        // 외부 이미지라 next/image 최적화를 걸지 않는다. 도메인이 매일 달라진다.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="queue-thumb" src={item.imageUrl} alt="" loading="lazy" />
      ) : (
        <div className="queue-thumb queue-thumb-empty">이미지 없음</div>
      )}

      <div className="queue-body">
        <p className="queue-meta">
          <span className="queue-tag">{CATEGORY_LABEL[item.category] ?? item.category}</span>
          {item.endsInDays !== null && (
            <span className={item.endsInDays <= 1 ? 'queue-urgent' : undefined}>
              D-{item.endsInDays}
            </span>
          )}
          <span>{item.district ?? '구 미상'}</span>
          {item.isFree === true && <span>무료</span>}
        </p>

        <h2 className="queue-title">{item.title}</h2>
        <p className="queue-venue">
          {item.venue} · {period(item)}
        </p>

        {item.description && <p className="queue-desc">{item.description}</p>}

        <details className="queue-evidence">
          <summary>근거 {item.evidence.length}건</summary>
          <ul>
            {item.evidence.map((evidence, index) => (
              <li key={index}>
                {evidence.claim} — {evidence.provider}
                {evidence.confidence !== null && ` (${evidence.confidence})`}
              </li>
            ))}
          </ul>
        </details>

        <p className="queue-links">
          {item.officialUrl && (
            <a href={item.officialUrl} target="_blank" rel="noreferrer noopener">
              주최 페이지
            </a>
          )}
          {item.listingUrl && (
            <a href={item.listingUrl} target="_blank" rel="noreferrer noopener">
              서울문화포털
            </a>
          )}
        </p>

        <form action={submit} className="queue-form">
          <input type="hidden" name="proposalId" value={item.proposalId} />
          <label className="queue-label" htmlFor={`why-${item.proposalId}`}>
            왜 오늘인가 <span>40자 이내 · 해요체</span>
          </label>
          <input
            id={`why-${item.proposalId}`}
            name="whyToday"
            defaultValue={item.whyToday ?? ''}
            placeholder={item.whyToday ? undefined : '규칙이 만든 문장이 없습니다. 직접 써주세요.'}
            maxLength={40}
            className="queue-input"
          />
          {error && <p className="queue-error">{error}</p>}

          <div className="queue-actions">
            <button type="submit" disabled={pending} className="queue-approve">
              {pending ? '승인 중…' : '승인'}
            </button>
            <button type="submit" formAction={hold} className="queue-hold">
              보류
            </button>
            <button type="submit" formAction={reject} className="queue-reject">
              제외
            </button>
          </div>
        </form>
      </div>
    </article>
  )
}
