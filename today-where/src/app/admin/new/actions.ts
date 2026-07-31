'use server'

import { redirect } from 'next/navigation'
import { isSignedIn } from '@/lib/admin-auth'
import { ExtractError, fetchAndExtract, type ExtractedFacts } from '@/services/collection/page-extract'
import { saveManualEntry } from '@/services/collection/manual-entry'
import type { ExperienceCategory } from '@/services/collection/seoul-event'

const EDITOR = 'operator'

export type ExtractState = { facts: ExtractedFacts | null; error: string | null }
export type SaveState = { error: string | null; savedSlug: string | null }

export async function extract(_state: ExtractState, formData: FormData): Promise<ExtractState> {
  if (!(await isSignedIn())) redirect('/admin/login')

  const url = String(formData.get('url') ?? '')
  try {
    return { facts: await fetchAndExtract(url), error: null }
  } catch (error) {
    if (error instanceof ExtractError) return { facts: null, error: error.message }
    // 네트워크 실패는 흔하다. 그대로 손으로 채울 수 있게 빈 초안을 준다.
    return {
      facts: {
        url,
        title: null,
        description: null,
        imageUrl: null,
        siteName: null,
        startDate: null,
        endDate: null,
        venueName: null,
        address: null,
        foundVia: [],
        missing: ['title', 'start_date', 'end_date', 'venue', 'image'],
      },
      error: '페이지를 읽지 못했습니다. 아래를 직접 채워주세요.',
    }
  }
}

const CATEGORIES = new Set<ExperienceCategory>([
  'popup', 'exhibition', 'performance', 'festival', 'market', 'seasonal', 'place', 'workshop', 'other',
])

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

export async function save(_state: SaveState, formData: FormData): Promise<SaveState> {
  if (!(await isSignedIn())) redirect('/admin/login')

  const read = (key: string) => String(formData.get(key) ?? '').trim()

  const title = read('title')
  const venueName = read('venueName')
  const district = read('district')
  const officialUrl = read('officialUrl')
  const startDate = parseDate(read('startDate'))
  const endDate = parseDate(read('endDate'))
  const lat = Number(read('lat'))
  const lng = Number(read('lng'))
  const category = read('category') as ExperienceCategory

  // 하나라도 비면 저장하지 않는다. 빈 채로 들어가면 발행 단계에서 조용히 빠진다.
  const missing: string[] = []
  if (!title) missing.push('행사명')
  if (!venueName) missing.push('장소')
  if (!district) missing.push('자치구')
  if (!officialUrl) missing.push('공식 링크')
  if (!startDate) missing.push('시작일')
  if (!endDate) missing.push('종료일')
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) missing.push('좌표')
  if (missing.length > 0) return { error: `${missing.join(', ')}이(가) 필요합니다.`, savedSlug: null }
  if (!CATEGORIES.has(category)) return { error: '분류를 골라주세요.', savedSlug: null }
  if (startDate! > endDate!) return { error: '종료일이 시작일보다 빠릅니다.', savedSlug: null }

  const isFreeRaw = read('isFree')

  const result = await saveManualEntry(
    {
      title,
      category,
      venueName,
      address: read('address') || venueName,
      district,
      lat,
      lng,
      startDate: startDate!,
      endDate: endDate!,
      isFree: isFreeRaw === 'free' ? true : isFreeRaw === 'paid' ? false : null,
      officialUrl,
      imageUrl: read('imageUrl') || null,
      description: read('description') || null,
      note: read('note') || null,
    },
    EDITOR,
  )

  return { error: null, savedSlug: result.slug }
}
