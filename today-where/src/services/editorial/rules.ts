import { db } from '@/lib/db'
import { venueGroupKey } from '@/lib/venue'
import { selectShortlist, type ShortlistCandidate } from './shortlist'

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
  /** 규칙이 만들 수 있는 문장. 마감·시작에서 못 뽑으면 null이고, 사람이 쓴다. */
  whyToday: string | null
  whyTodayDetail: string | null
  evidenceIds: string[]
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
 * 승인 대기 후보를 만든다 (`DECISIONS.md` D-15).
 *
 * 발행 목록이 아니다. **운영자가 훑을 목록**이다. 규칙은 좋은 것을 고르지 않고
 * 골고루 남기며, 무엇을 발행할지는 사람이 정한다 — 데이터에 유명도 신호가 없기
 * 때문이다 (`OPEN_QUESTIONS.md` Q8).
 */
export async function buildRuleProposals(limit = 30): Promise<RuleProposal[]> {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const rows = await db.experiences.findMany({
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
      venues: { select: { district: true, name_ko: true } },
    },
    orderBy: { end_date: 'asc' },
  })

  // 근거 없는 항목은 후보가 아니다 (PRINCIPLES.md 원칙 1).
  const withEvidence = rows.filter((row) => row.evidence[0] && row.end_date)

  const candidates: ShortlistCandidate[] = withEvidence.map((row) => ({
    experienceId: row.experience_id,
    // venue_id가 아니라 건물 단위로 묶는다. 층·호실이 다르면 다른 venue가 되기 때문이다.
    venueKey: venueGroupKey(row.venues?.name_ko ?? row.venue_id),
    category: row.category,
    district: row.venues?.district ?? null,
    endsInDays: daysBetween(today, row.end_date!),
    startedDaysAgo: row.start_date ? daysBetween(row.start_date, today) : Number.MAX_SAFE_INTEGER,
    durationDays: row.start_date ? daysBetween(row.start_date, row.end_date!) : 0,
  }))

  const shortlist = selectShortlist(candidates, { limit })
  const byId = new Map(withEvidence.map((row) => [row.experience_id, row]))

  const proposals: RuleProposal[] = []

  for (const candidate of shortlist) {
    const row = byId.get(candidate.experienceId)
    const evidence = row?.evidence[0]
    if (!row || !evidence) continue

    // 규칙이 할 말이 없으면 비워 둔다. 억지로 이유를 붙이지 않는다.
    // 승인하려면 사람이 문구를 써야 한다 (schema의 editorial_approved_needs_why).
    const why =
      endingSentence(candidate.endsInDays, today.getUTCDay()) ??
      startingSentence(candidate.startedDaysAgo)

    proposals.push({
      experienceId: candidate.experienceId,
      whyToday: why,
      whyTodayDetail: null,
      evidenceIds: [evidence.evidence_id],
    })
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
        rationale: proposal.whyToday
          ? '규칙 기반: 검증된 종료일에서 계산했다. AI Editor 도입 전 임시 경로.'
          : '규칙이 만들 수 있는 문장이 없다. 다양성 규칙으로 큐에만 올렸다 (D-15).',
        quality_score: proposal.whyToday ? 60 : null,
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
