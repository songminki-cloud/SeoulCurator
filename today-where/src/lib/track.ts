'use client'

import { deviceId, sessionId } from './saved-store'

/** ADR-007의 Decision Rate 분자. 행위만 보내고 내용은 보내지 않는다. */
export type Action = 'view' | 'open_navigation' | 'open_official' | 'save' | 'unsave'

export function track(
  action: Action,
  target: { experienceId?: string; recommendationId?: string; surface?: string },
): void {
  const body = JSON.stringify({
    anonDeviceId: deviceId(),
    sessionId: sessionId(),
    action,
    ...target,
  })

  // 페이지를 떠나면서 발생하는 이벤트(길찾기 열기)도 유실되지 않게 한다.
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/events', new Blob([body], { type: 'application/json' }))
    return
  }
  void fetch('/api/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined)
}
