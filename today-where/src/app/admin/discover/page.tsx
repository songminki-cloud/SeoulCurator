import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isSignedIn } from '@/lib/admin-auth'
import { DISCOVERY_QUERIES, discover, hasNaverKeys } from '@/services/discovery/naver'

export const dynamic = 'force-dynamic'

function relative(date: Date | null): string {
  if (!date) return ''
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000)
  if (days <= 0) return '오늘'
  if (days === 1) return '어제'
  return `${days}일 전`
}

export default async function DiscoverPage() {
  if (!(await isSignedIn())) redirect('/admin/login')

  const ready = hasNaverKeys()
  const result = ready ? await discover() : { hits: [], errors: [] }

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

      {!ready ? (
        <p className="admin-empty">
          네이버 검색 API 키가 없습니다. <code>.env</code>에 <code>NAVER_CLIENT_ID</code>와{' '}
          <code>NAVER_CLIENT_SECRET</code>을 넣어주세요. developers.naver.com에서 앱 등록 후
          검색 API를 고르면 바로 나옵니다.
        </p>
      ) : (
        <>
          <p className="entry-found">검색어 {DISCOVERY_QUERIES.length}개 · 최근 2주</p>
          {result.errors.length > 0 && (
            <p className="queue-error">{result.errors.slice(0, 3).join(' / ')}</p>
          )}
          {result.hits.length === 0 && <p className="admin-empty">최근 언급이 없습니다.</p>}

          <ul className="discover-list">
            {result.hits.map((hit) => (
              <li key={hit.url}>
                <p className="discover-meta">
                  <span className={hit.kind === 'news' ? 'discover-news' : undefined}>
                    {hit.kind === 'news' ? '뉴스' : '블로그'}
                  </span>
                  <span>{relative(hit.publishedAt)}</span>
                </p>
                <a href={hit.url} target="_blank" rel="noreferrer noopener" className="discover-title">
                  {hit.title}
                </a>
                <p className="discover-snippet">{hit.snippet}</p>
                <Link href={`/admin/new?url=${encodeURIComponent(hit.url)}`} className="discover-add">
                  이걸로 등록 시작
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
