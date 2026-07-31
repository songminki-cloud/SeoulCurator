import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isSignedIn } from '@/lib/admin-auth'
import { DISCOVERY_QUERIES } from '@/services/discovery/rss'
import { cachedDiscover } from '@/services/discovery/cache'
import { refresh } from './actions'

export const dynamic = 'force-dynamic'

function relative(date: Date | null): string {
  if (!date) return ''
  const hours = Math.floor((Date.now() - date.getTime()) / 3_600_000)
  if (hours < 1) return '방금'
  if (hours < 24) return `${hours}시간 전`
  return `${Math.floor(hours / 24)}일 전`
}

export default async function DiscoverPage() {
  if (!(await isSignedIn())) redirect('/admin/login')

  const result = await cachedDiscover()

  return (
    <main className="admin-main">
      <header className="admin-header">
        <div>
          <h1>발견</h1>
          <p className="admin-sub">
            지금 언급되는 것들입니다. <strong>사실이 아니라 신호입니다</strong> — 등록 전에
            공식 페이지에서 확인하세요.
          </p>
        </div>
        <div className="admin-nav">
          <Link href="/admin" className="admin-logout">
            승인 큐
          </Link>
          <Link href="/admin/new" className="admin-logout">
            직접 등록
          </Link>
        </div>
      </header>

      <div className="discover-status">
        <span>
          피드 {result.feedsRead}/{DISCOVERY_QUERIES.length} · 최근 3주 · {result.hits.length}건
        </span>
        <form action={refresh}>
          <button type="submit" className="admin-logout">
            다시 찾기
          </button>
        </form>
      </div>
      <p className="entry-hint">
        RSS라 API 키도 쿼터도 없습니다. 결과는 1시간 캐시합니다.
      </p>

      {result.errors.length > 0 && (
        <p className="queue-error">{result.errors.slice(0, 2).join(' / ')}</p>
      )}
      {result.hits.length === 0 && result.errors.length === 0 && (
        <p className="admin-empty">최근 언급이 없습니다.</p>
      )}

      <ul className="discover-list">
        {result.hits.map((hit) => (
          <li key={hit.url}>
            <p className="discover-meta">
              <span className="discover-news">{hit.source}</span>
              <span>{relative(hit.publishedAt)}</span>
              {hit.alsoIn.length > 0 && (
                <span className="discover-hot" title={hit.alsoIn.join(', ')}>
                  매체 {hit.alsoIn.length + 1}곳
                </span>
              )}
              <span className="discover-query">{hit.matched[0]}</span>
            </p>
            <a href={hit.url} target="_blank" rel="noreferrer noopener" className="discover-title">
              {hit.title}
            </a>
            {hit.snippet && <p className="discover-snippet">{hit.snippet}</p>}
            <p className="discover-actions">
              <Link href={`/admin/new?url=${encodeURIComponent(hit.url)}`} className="discover-add">
                등록 시작
              </Link>
              {hit.url.includes('news.google.com') && (
                <span className="discover-warn">
                  기사를 열어 원문 주소를 복사해야 합니다
                </span>
              )}
            </p>
          </li>
        ))}
      </ul>
    </main>
  )
}
