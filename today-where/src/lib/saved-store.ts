'use client'

/**
 * 저장 목록은 이 브라우저에만 있다 (ADR-010). 계정이 없다.
 * ID만 저장하고 사실은 매번 API에서 다시 읽는다 — 저장해둔 항목이
 * 오래된 정보로 남지 않게 하기 위해서다.
 */
const KEY = 'tw.saved.v1'
const DEVICE_KEY = 'tw.device.v1'

export function readSaved(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function writeSaved(ids: string[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids.slice(0, 500)))
  } catch {
    // 저장 공간이 없거나 차단된 경우. 조용히 넘어간다.
  }
}

export function isSaved(id: string): boolean {
  return readSaved().includes(id)
}

export function toggleSaved(id: string): boolean {
  const ids = readSaved()
  const next = ids.includes(id) ? ids.filter((v) => v !== id) : [id, ...ids]
  writeSaved(next)
  return next.includes(id)
}

/** 익명 기기 식별자. 개인정보가 아니다 — 난수이고 서버가 부여하지 않는다. */
export function deviceId(): string {
  if (typeof window === 'undefined') return 'server'
  try {
    let id = window.localStorage.getItem(DEVICE_KEY)
    if (!id) {
      id = crypto.randomUUID()
      window.localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    return 'anonymous'
  }
}

export function sessionId(): string {
  if (typeof window === 'undefined') return 'server'
  try {
    let id = window.sessionStorage.getItem('tw.session.v1')
    if (!id) {
      id = crypto.randomUUID()
      window.sessionStorage.setItem('tw.session.v1', id)
    }
    return id
  } catch {
    return 'anonymous'
  }
}
