'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { checkPassword, isSignedIn, signIn, signOut } from '@/lib/admin-auth'
import { approveProposal, holdProposal, rejectProposal } from '@/services/editorial/queue'

const EDITOR = 'operator'

async function requireAuth() {
  if (!(await isSignedIn())) redirect('/admin/login')
}

export async function login(_state: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get('password') ?? '')
  if (!checkPassword(password)) return '비밀번호가 맞지 않습니다.'
  await signIn()
  redirect('/admin')
}

export async function logout(): Promise<void> {
  await signOut()
  redirect('/admin/login')
}

export async function approve(
  _state: string | null,
  formData: FormData,
): Promise<string | null> {
  await requireAuth()
  const proposalId = String(formData.get('proposalId') ?? '')
  const whyToday = String(formData.get('whyToday') ?? '')

  const result = await approveProposal(proposalId, whyToday, EDITOR)
  if (!result.ok) return result.message

  revalidatePath('/admin')
  return null
}

export async function reject(formData: FormData): Promise<void> {
  await requireAuth()
  await rejectProposal(String(formData.get('proposalId') ?? ''), EDITOR)
  revalidatePath('/admin')
}

export async function hold(formData: FormData): Promise<void> {
  await requireAuth()
  await holdProposal(String(formData.get('proposalId') ?? ''), EDITOR)
  revalidatePath('/admin')
}
