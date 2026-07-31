import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'

/** ADR-010: 인증 없음, 개인정보 없음. 행위만 기록한다. */
const EventSchema = z.object({
  anonDeviceId: z.string().min(1).max(64),
  sessionId: z.string().min(1).max(64),
  action: z.enum(['view', 'open_navigation', 'open_official', 'save', 'unsave']),
  experienceId: z.string().uuid().optional(),
  recommendationId: z.string().uuid().optional(),
  surface: z.enum(['home', 'detail', 'search', 'saved']).optional(),
})

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_BODY', message: 'Body must be JSON.' } },
      { status: 400 },
    )
  }

  const parsed = EventSchema.safeParse(payload)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_BODY', message: 'Unexpected event shape.' } },
      { status: 400 },
    )
  }

  const event = parsed.data
  try {
    await db.interaction_events.create({
      data: {
        anon_device_id: event.anonDeviceId,
        session_id: event.sessionId,
        action: event.action,
        experience_id: event.experienceId ?? null,
        recommendation_id: event.recommendationId ?? null,
        surface: event.surface ?? null,
      },
    })
  } catch {
    // 계측 실패가 사용자 경험을 막지 않는다.
    return new NextResponse(null, { status: 202 })
  }

  return new NextResponse(null, { status: 201 })
}
