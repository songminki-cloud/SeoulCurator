import { NextResponse, type NextRequest } from 'next/server'
import { LOCALES, DEFAULT_LOCALE } from '@/lib/locale'

/**
 * 한국어는 `/`, 나머지는 `/en` `/ja` `/zh`로 노출한다 (DECISIONS.md D-13).
 * 내부적으로는 전부 `/[locale]` 세그먼트를 쓰므로, 접두사가 없는 경로를
 * `/ko`로 재작성한다. URL은 그대로 유지된다.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const hasLocale = LOCALES.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  )
  if (hasLocale) return NextResponse.next()

  const url = request.nextUrl.clone()
  url.pathname = `/${DEFAULT_LOCALE}${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  // 어드민은 다국어 대상이 아니다. 운영자 한 명이 한국어로 쓴다 (D-14).
  matcher: ['/((?!api|admin|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)'],
}
