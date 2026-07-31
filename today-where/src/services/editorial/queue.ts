import { db } from '@/lib/db'

/**
 * 승인 큐 조회·판정.
 *
 * 어드민이 쓰는 유일한 통로다. 화면은 여기서 나온 것만 보고, 판정도 여기로만 한다.
 */

export type QueueItem = {
  proposalId: string
  experienceId: string
  title: string
  category: string
  venue: string
  district: string | null
  startDate: Date | null
  endDate: Date | null
  endsInDays: number | null
  isFree: boolean | null
  imageUrl: string | null
  officialUrl: string | null
  listingUrl: string | null
  description: string | null
  /** 규칙이 만든 문장. 없으면 사람이 써야 승인할 수 있다. */
  whyToday: string | null
  /** 이 제안이 딛고 선 근거. 감추지 않는다 (PRINCIPLES.md 원칙 2). */
  evidence: Array<{ claim: string; provider: string; sourceUrl: string; confidence: number | null }>
}

function daysUntil(from: Date, to: Date): number {
  const a = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())
  const b = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate())
  return Math.round((b - a) / 86_400_000)
}

export async function loadQueue(status: 'candidate' | 'approved' = 'candidate'): Promise<QueueItem[]> {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const proposals = await db.editorial_proposals.findMany({
    where: { status, created_at: { gte: new Date(Date.now() - 36 * 3600 * 1000) } },
    orderBy: { created_at: 'asc' },
    include: {
      experiences: {
        include: {
          venues: { select: { name_ko: true, district: true } },
          experience_images: { where: { is_hero: true }, take: 1 },
          experience_links: true,
        },
      },
      proposal_evidence: {
        include: { evidence: { include: { sources: true } } },
      },
    },
  })

  return proposals.map((proposal) => {
    const experience = proposal.experiences
    const links = experience.experience_links

    return {
      proposalId: proposal.proposal_id,
      experienceId: experience.experience_id,
      title: experience.title_ko,
      category: experience.category,
      venue: experience.venues.name_ko,
      district: experience.venues.district,
      startDate: experience.start_date,
      endDate: experience.end_date,
      endsInDays: experience.end_date ? daysUntil(today, experience.end_date) : null,
      isFree: experience.is_free,
      imageUrl: experience.experience_images[0]?.url ?? null,
      officialUrl: links.find((link) => link.link_type === 'official')?.url ?? null,
      listingUrl: links.find((link) => link.link_type === 'listing')?.url ?? null,
      description: experience.description_ko,
      whyToday: proposal.why_today_ko,
      evidence: proposal.proposal_evidence.map((join) => ({
        claim: join.evidence.claim,
        provider: join.evidence.sources?.provider ?? '출처 미상',
        sourceUrl: join.evidence.sources?.url ?? '',
        confidence: join.evidence.confidence,
      })),
    }
  })
}

/**
 * 승인.
 *
 * 문구가 비어 있으면 승인할 수 없다. DB에도 같은 제약이 걸려 있지만
 * (`editorial_approved_needs_why`) 여기서 먼저 막아 사람이 읽을 수 있는 말로 알린다.
 */
export async function approveProposal(
  proposalId: string,
  whyToday: string,
  editor: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const text = whyToday.trim()
  if (!text) {
    return { ok: false, message: '왜 오늘인지 한 문장이 필요합니다. 비워두고 승인할 수 없습니다.' }
  }
  if (text.length > 40) {
    // EDITORIAL_VOICE.md §2. 카드 한 줄을 넘으면 화면에서 잘린다.
    return { ok: false, message: `40자 이내로 써주세요. 지금 ${text.length}자입니다.` }
  }

  await db.editorial_proposals.update({
    where: { proposal_id: proposalId },
    data: { why_today_ko: text, status: 'approved', editor, decided_at: new Date() },
  })
  return { ok: true }
}

export async function rejectProposal(proposalId: string, editor: string): Promise<void> {
  await db.editorial_proposals.update({
    where: { proposal_id: proposalId },
    data: { status: 'rejected', editor, decided_at: new Date() },
  })
}

export async function holdProposal(proposalId: string, editor: string): Promise<void> {
  await db.editorial_proposals.update({
    where: { proposal_id: proposalId },
    data: { status: 'hold', editor, decided_at: new Date() },
  })
}
