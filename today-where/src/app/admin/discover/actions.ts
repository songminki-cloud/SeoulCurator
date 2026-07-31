'use server'

import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { isSignedIn } from '@/lib/admin-auth'

/** 캐시를 버리고 다시 찾는다. 쿼터를 쓰는 행동이라 버튼으로만 노출한다. */
export async function refresh(): Promise<void> {
  if (!(await isSignedIn())) redirect('/admin/login')
  revalidateTag('discovery')
}
