import type { Metadata } from 'next'
import './admin.css'

export const metadata: Metadata = {
  title: '승인 큐 — 오늘 어디 가지?',
  // 어드민은 색인되지 않는다.
  robots: { index: false, follow: false },
}

/**
 * 어드민의 **루트** 레이아웃.
 *
 * 최상위 `app/layout.tsx`가 없다. 공개 화면은 `app/[locale]/layout.tsx`가 루트를
 * 맡고, 로케일 세그먼트 밖에 있는 `/admin`은 여기서 직접 `<html>`/`<body>`를 낸다.
 * 빼먹으면 Next가 "Missing <html> and <body> tags in the root layout"으로 멈춘다.
 *
 * 어드민은 다국어 대상이 아니므로 한국어로 고정한다 (`D-14`).
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="admin-root">{children}</body>
    </html>
  )
}
