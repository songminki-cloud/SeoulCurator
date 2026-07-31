import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isSignedIn } from '@/lib/admin-auth'
import { EntryForm } from './entry-form'

export const dynamic = 'force-dynamic'

export default async function NewEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>
}) {
  if (!(await isSignedIn())) redirect('/admin/login')
  const { url } = await searchParams

  return (
    <main className="admin-main">
      <header className="admin-header">
        <div>
          <h1>직접 등록</h1>
          <p className="admin-sub">
            팝업·대형 이벤트는 공공 API에 없습니다. 주최 페이지 주소를 넣어주세요.
          </p>
        </div>
        <Link href="/admin" className="admin-logout">
          승인 큐
        </Link>
      </header>

      <EntryForm initialUrl={url ?? ''} />
    </main>
  )
}
