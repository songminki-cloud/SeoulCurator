'use client'

import { useActionState } from 'react'
import { login } from '../actions'

export default function LoginPage() {
  const [error, submit, pending] = useActionState(login, null)

  return (
    <main className="admin-login">
      <h1>승인 큐</h1>
      <form action={submit}>
        <label htmlFor="password">비밀번호</label>
        <input id="password" name="password" type="password" autoFocus autoComplete="current-password" />
        {error && <p className="queue-error">{error}</p>}
        <button type="submit" disabled={pending}>
          {pending ? '확인 중…' : '들어가기'}
        </button>
      </form>
    </main>
  )
}
