import { redirect } from 'next/navigation'
import { isSignedIn } from '@/lib/admin-auth'
import { loadQueue } from '@/services/editorial/queue'
import { QueueCard } from './queue-card'
import Link from 'next/link'
import { logout } from './actions'

// 승인 결과가 바로 보여야 한다. 캐시하지 않는다.
export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  if (!(await isSignedIn())) redirect('/admin/login')

  const [queue, approved] = await Promise.all([loadQueue('candidate'), loadQueue('approved')])

  return (
    <main className="admin-main">
      <header className="admin-header">
        <div>
          <h1>승인 큐</h1>
          <p className="admin-sub">
            후보 {queue.length}건 · 오늘 승인 {approved.length}건
            {approved.length < 5 && queue.length > 0 && ' · 5~7건을 목표로 합니다'}
          </p>
        </div>
        <div className="admin-nav">
          <Link href="/admin/discover" className="admin-logout">
            발견
          </Link>
          <Link href="/admin/new" className="admin-logout">
            직접 등록
          </Link>
          <form action={logout}>
            <button type="submit" className="admin-logout">
              로그아웃
            </button>
          </form>
        </div>
      </header>

      {queue.length === 0 ? (
        <p className="admin-empty">
          후보가 없습니다. <code>npm run collect -- --propose</code> 를 먼저 돌려주세요.
        </p>
      ) : (
        <div className="queue-list">
          {queue.map((item) => (
            <QueueCard key={item.proposalId} item={item} />
          ))}
        </div>
      )}

      {approved.length > 0 && (
        <section className="admin-approved">
          <h2>승인함</h2>
          <ul>
            {approved.map((item) => (
              <li key={item.proposalId}>
                <strong>{item.whyToday}</strong> {item.title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
