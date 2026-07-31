import { cookies } from 'next/headers'
import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * 어드민 인증.
 *
 * 운영자가 한 명이므로 계정 테이블도 세션 저장소도 만들지 않는다 (`D-14`).
 * 비밀번호 하나와 서명된 쿠키뿐이다.
 *
 * 일반 사용자에게는 계정이 없다 (`ADR-010`). 여기 있는 인증은 어드민 전용이다.
 */

const COOKIE = 'tw_admin'
const MAX_AGE_SECONDS = 12 * 3600

function secret(): string {
  const value = process.env.ADMIN_PASSWORD
  if (!value) throw new Error('ADMIN_PASSWORD 가 없다. .env를 확인할 것.')
  return value
}

/** 쿠키 값은 만료시각과 그 서명이다. 서버에 세션을 저장하지 않는다. */
export function issueToken(): string {
  const expiresAt = Date.now() + MAX_AGE_SECONDS * 1000
  const signature = createHmac('sha256', secret()).update(String(expiresAt)).digest('hex')
  return `${expiresAt}.${signature}`
}

export function verifyToken(token: string | undefined): boolean {
  if (!token) return false
  const [expiresRaw, signature] = token.split('.')
  if (!expiresRaw || !signature) return false

  const expiresAt = Number(expiresRaw)
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false

  const expected = createHmac('sha256', secret()).update(expiresRaw).digest('hex')
  const a = Buffer.from(signature, 'hex')
  const b = Buffer.from(expected, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

/** 입력한 비밀번호가 맞는가. 길이 차이로 정보가 새지 않게 상수 시간 비교를 쓴다. */
export function checkPassword(input: string): boolean {
  const expected = Buffer.from(secret())
  const given = Buffer.from(input)
  if (expected.length !== given.length) return false
  return timingSafeEqual(expected, given)
}

export async function isSignedIn(): Promise<boolean> {
  const store = await cookies()
  return verifyToken(store.get(COOKIE)?.value)
}

export async function signIn(): Promise<void> {
  const store = await cookies()
  store.set(COOKIE, issueToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/admin',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function signOut(): Promise<void> {
  const store = await cookies()
  store.delete(COOKIE)
}

export const ADMIN_COOKIE = COOKIE
