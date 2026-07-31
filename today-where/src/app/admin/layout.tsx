import type { Metadata } from 'next'
import './admin.css'

export const metadata: Metadata = {
  title: '승인 큐 — 오늘 어디 가지?',
  // 어드민은 색인되지 않는다.
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-root">{children}</div>
}
