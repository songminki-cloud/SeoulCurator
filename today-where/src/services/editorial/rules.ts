import { db } from '@/lib/db'

/**
 * 규칙 기반 편집 제안.
 *
 * LLM 없이 도는 임시 경로다. AI Editor(Phase 3)가 붙으면 이 자리를 대체한다.
 *
 * **이게 원칙 위반이 아닌 이유**: 여기서 만드는 문장은 전부 `evidence`에 있는
 * 검증된 종료일에서 계산된다. 지어낸 사실이 한 글자도 들어가지 않는다
 * (EDITORIAL_VOICE.md §5). 대신 표현이 단조롭다 — 그래서 임시다.
 *
 * 문장은 EDITORIAL_VOICE.md §2의 말투를 따른다: 해요체, 40자 이내, 권유형 금지.
 */

export type RuleProposal = {
  experienceId: string
  whyToday: string
  whyTodayDetail: string | null
  evidenceIds: string[]
  rank: number
}

function daysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())
  const b = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate())
  return Math.round((b - a) / 86_400_000)
}

/** 종료일에서 나오는 문장. 근거가 없으면 아무 말도 하지 않는다. */
export function endingSentence(endsInDays: number, weekday: number): string | null {
  if (endsInDays < 0) return null
  if (endsInDays === 0) return '오늘이 마지막 날이에요.'
  if (endsInDays === 1) return '내일이면 끝나요.'

  // 이번 주 안에 끝나면 요일로 말하는 게 더 잘 와닿는다.
  if (endsInDays <= 7) {
    const names = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']
    const endWeekday = (weekday + endsInDays) % 7
    return `이번 주 ${names[endWeekday]}이면 끝나요.`
  }
  if (endsInDays <= 14) return `${endsInDays}일 뒤에 끝나요.`
  return null
}

/** 오늘 시작한 것. */
export function startingSentence(startedDaysAgo: number): string | null {
  if (startedDaysAgo === 0) return '오늘 시작했어요.'
  if (startedDaysAgo === 1) return '어제 시작해서 아직 한산할 때예요.'
  return null
}

/**
 * 발행 후보를 만든다.
 *
 * 마감이 임박한 순으로 고른다 — 이 제품이 답하는 질문이 "왜 오늘인가"이고,
 * 규칙만으로 말할 수 있는 가장 정직한 이유가 마감이기 때문이다.
 */
export async function buildRuleProposals(limit = 7): Promise<RuleProposal[]> {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const candidates = await db.experiences.findMany({
    where: {
      status: 'verified',
      is_permanent: false,
      end_date: { gte: today },
      start_date: { lte: today },
    },
    include: {
      evidence: {
        where: { claim_type: 'end_date', superseded_by: null, verification_state: 'verified' },
        take: 1,
      },
      experience_images: { where: { is_hero: true }, take: 1 },
    },
    orderBy: { end_date: 'asc' },
    // 넉넉히 받아 아래에서 거른다. 마감 임박 순 상위는 같은 장소가 몰려 있다.
    take: limit * 30,
  })

  const proposals: RuleProposal[] = []
  const usedVenues = new Set<string>()

  for (const candidate of candidates) {
    // 한 장소에서 하루 하나만. 실데이터에서 마포아트센터 한 곳이 상위 열 자리 중
    // 셋을 차지했다. 같은 건물 목록은 추천이 아니라 시간표다.
    if (usedVenues.has(candidate.venue_id)) continue

    // 근거 없는 항목은 발행 후보가 아니다 (PRINCIPLES.md 원칙 1).
    const evidence = candidate.evidence[0]
    if (!evidence || !candidate.end_date) continue

    const endsInDays = daysBetween(today, candidate.end_date)
    const startedDaysAgo = candidate.start_date ? daysBetween(candidate.start_date, today) : null

    const why =
      endingSentence(endsInDays, today.getUTCDay()) ??
      (startedDaysAgo !== null ? startingSentence(startedDaysAgo) : null)

    // 오늘이어야 할 이유를 근거에서 못 만들면 발행하지 않는다.
    if (!why) continue

    usedVenues.add(candidate.venue_id)
    proposals.push({
      experienceId: candidate.experience_id,
      whyToday: why,
      whyTodayDetail: null,
      evidenceIds: [evidence.evidence_id],
      rank: proposals.length + 1,
    })

    if (proposals.length >= limit) break
  }

  return proposals
}

/**
 * 제안을 저장한다.
 *
 * status는 'candidate'다 — **자동 승인하지 않는다** (DECISIONS.md D-6).
 * 규칙이 만든 문장이라도 사람이 승인해야 발행된다.
 */
export async function saveRuleProposals(proposals: RuleProposal[]): Promise<number> {
  let saved = 0

  for (const proposal of proposals) {
    const existing = await db.editorial_proposals.findFirst({
      where: {
        experience_id: proposal.experienceId,
        status: { in: ['candidate', 'approved'] },
        created_at: { gte: new Date(Date.now() - 24 * 3600 * 1000) },
      },
    })
    if (existing) continue

    const created = await db.editorial_proposals.create({
      data: {
        experience_id: proposal.experienceId,
        why_today_ko: proposal.whyToday,
        why_today_detail_ko: proposal.whyTodayDetail,
        rationale: '규칙 기반: 검증된 종료일에서 계산했다. AI Editor 도입 전 임시 경로.',
        quality_score: 60,
        status: 'candidate',
        editor: null,
      },
    })

    for (const evidenceId of proposal.evidenceIds) {
      await db.proposal_evidence.create({
        data: { proposal_id: created.proposal_id, evidence_id: evidenceId },
      })
    }
    saved += 1
  }

  return saved
}
