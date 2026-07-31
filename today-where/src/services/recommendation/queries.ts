import { db } from '@/lib/db'
import type { Locale } from '@/lib/locale'
import { loadTranslations, pick, pickOptional } from '@/services/experience/translate'

/**
 * 발행된 추천을 읽는다. **생성하지 않는다** (DECISIONS.md D-5).
 * 배치가 recommendations 행을 만들고, 여기서는 조회만 한다.
 */

export type EvidenceNote = {
  claim: string
  provider: string
  collectedAt: Date
}

export type Pick = {
  recommendationId: string
  experienceId: string
  slug: string
  title: string
  whyToday: string
  whyTodayDetail: string | null
  venueName: string
  district: string | null
  startDate: Date | null
  endDate: Date | null
  isPermanent: boolean
  priceMin: number | null
  priceMax: number | null
  isFree: boolean | null
  reservationRequired: boolean | null
  heroImage: { url: string; alt: string | null } | null
  officialUrl: string | null
  lat: number
  lng: number
  evidence: EvidenceNote[]
  endsInDays: number | null
}

function daysUntil(end: Date | null, today: Date): number | null {
  if (!end) return null
  const a = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate())
  const b = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  return Math.round((a - b) / 86_400_000)
}

/**
 * 오늘 유효한 추천.
 *
 * DECISIONS.md D-14: 오늘 승인된 것이 없으면 **아직 유효한 이전 추천을 그대로 보여준다.**
 * 미승인 항목은 어떤 경우에도 나가지 않는다 — proposal.status = 'approved'가 조건이다.
 */
export async function getLivePicks(locale: Locale, limit = 7): Promise<Pick[]> {
  const now = new Date()

  const rows = await db.recommendations.findMany({
    where: {
      expires_at: { gt: now },
      editorial_proposals: { status: 'approved' },
      experiences: { status: 'verified' },
    },
    // 정렬은 아래에서 다시 한다. 여기서는 후보를 넉넉히 가져온다.
    orderBy: { published_at: 'desc' },
    take: limit * 3,
    include: {
      experiences: {
        include: {
          venues: true,
          experience_images: { where: { is_hero: true }, take: 1 },
          experience_links: { where: { link_type: 'official' }, take: 1 },
        },
      },
      recommendation_evidence: {
        include: { evidence: { include: { sources: true } } },
        take: 4,
      },
    },
  })

  // 같은 경험이 여러 날 추천되었을 수 있다. 가장 최근 것만 남긴다.
  const seen = new Set<string>()
  const deduped = rows.filter((row) => {
    if (seen.has(row.experience_id)) return false
    seen.add(row.experience_id)
    return true
  })

  // 최신 발행분을 먼저, 그 안에서는 편집이 정한 순위대로.
  // D-14의 폴백(어제 승인분이 오늘도 유효)에서 어제 것이 오늘 것보다 위로
  // 올라오지 않게 하려면 날짜 단위로 묶은 뒤 rank로 정렬해야 한다.
  const dayOf = (date: Date) => date.toISOString().slice(0, 10)
  const unique = deduped
    .sort((a, b) => {
      const dayDiff = dayOf(b.published_at).localeCompare(dayOf(a.published_at))
      return dayDiff !== 0 ? dayDiff : a.rank - b.rank
    })
    .slice(0, limit)

  const translations = await loadTranslations(locale, [
    ...unique.map((r) => ({ entityType: 'recommendation', entityId: r.recommendation_id })),
    ...unique.map((r) => ({ entityType: 'experience', entityId: r.experience_id })),
    ...unique.map((r) => ({ entityType: 'venue', entityId: r.experiences.venue_id })),
  ])

  return unique.map((row) => {
    const exp = row.experiences
    const image = exp.experience_images[0]
    const link = exp.experience_links[0]

    return {
      recommendationId: row.recommendation_id,
      experienceId: exp.experience_id,
      slug: exp.slug,
      title: pick(translations, 'experience', exp.experience_id, 'title', exp.title_ko),
      whyToday: pick(
        translations,
        'recommendation',
        row.recommendation_id,
        'why_today',
        row.why_today_ko,
      ),
      whyTodayDetail: pickOptional(
        translations,
        'recommendation',
        row.recommendation_id,
        'why_today_detail',
        row.why_today_detail_ko,
      ),
      venueName: pick(translations, 'venue', exp.venue_id, 'name', exp.venues.name_ko),
      district: exp.venues.district,
      startDate: exp.start_date,
      endDate: exp.end_date,
      isPermanent: exp.is_permanent,
      priceMin: exp.price_min,
      priceMax: exp.price_max,
      isFree: exp.is_free,
      reservationRequired: exp.reservation_required,
      heroImage: image ? { url: image.url, alt: image.alt_ko } : null,
      officialUrl: link?.url ?? null,
      lat: exp.venues.lat,
      lng: exp.venues.lng,
      evidence: row.recommendation_evidence.map((re) => ({
        claim: re.evidence.claim,
        provider: re.evidence.sources.provider,
        collectedAt: re.evidence.collected_at,
      })),
      endsInDays: daysUntil(exp.end_date, now),
    }
  })
}

/** 곧 끝나는 것. 오늘의 추천에 이미 있는 항목은 뺀다. */
export async function getEndingSoon(
  locale: Locale,
  excludeIds: string[],
  withinDays = 7,
): Promise<Pick[]> {
  const now = new Date()
  const cutoff = new Date(now)
  cutoff.setUTCDate(cutoff.getUTCDate() + withinDays)

  const rows = await db.recommendations.findMany({
    where: {
      expires_at: { gt: now },
      editorial_proposals: { status: 'approved' },
      experiences: {
        status: 'verified',
        is_permanent: false,
        end_date: { gte: now, lte: cutoff },
        experience_id: { notIn: excludeIds.length ? excludeIds : undefined },
      },
    },
    orderBy: { experiences: { end_date: 'asc' } },
    take: 5,
    include: {
      experiences: {
        include: {
          venues: true,
          experience_images: { where: { is_hero: true }, take: 1 },
          experience_links: { where: { link_type: 'official' }, take: 1 },
        },
      },
      recommendation_evidence: {
        include: { evidence: { include: { sources: true } } },
        take: 2,
      },
    },
  })

  const seen = new Set<string>()
  const unique = rows.filter((r) => {
    if (seen.has(r.experience_id)) return false
    seen.add(r.experience_id)
    return true
  })

  const translations = await loadTranslations(locale, [
    ...unique.map((r) => ({ entityType: 'recommendation', entityId: r.recommendation_id })),
    ...unique.map((r) => ({ entityType: 'experience', entityId: r.experience_id })),
    ...unique.map((r) => ({ entityType: 'venue', entityId: r.experiences.venue_id })),
  ])

  return unique.map((row) => {
    const exp = row.experiences
    const image = exp.experience_images[0]
    const link = exp.experience_links[0]
    return {
      recommendationId: row.recommendation_id,
      experienceId: exp.experience_id,
      slug: exp.slug,
      title: pick(translations, 'experience', exp.experience_id, 'title', exp.title_ko),
      whyToday: pick(
        translations,
        'recommendation',
        row.recommendation_id,
        'why_today',
        row.why_today_ko,
      ),
      whyTodayDetail: null,
      venueName: pick(translations, 'venue', exp.venue_id, 'name', exp.venues.name_ko),
      district: exp.venues.district,
      startDate: exp.start_date,
      endDate: exp.end_date,
      isPermanent: exp.is_permanent,
      priceMin: exp.price_min,
      priceMax: exp.price_max,
      isFree: exp.is_free,
      reservationRequired: exp.reservation_required,
      heroImage: image ? { url: image.url, alt: image.alt_ko } : null,
      officialUrl: link?.url ?? null,
      lat: exp.venues.lat,
      lng: exp.venues.lng,
      evidence: row.recommendation_evidence.map((re) => ({
        claim: re.evidence.claim,
        provider: re.evidence.sources.provider,
        collectedAt: re.evidence.collected_at,
      })),
      endsInDays: daysUntil(exp.end_date, now),
    }
  })
}

/** 오늘의 컨텍스트. 화면 상단의 한 줄에 쓴다. */
export async function getTodayContext() {
  return db.context_snapshots.findFirst({
    orderBy: { generated_at: 'desc' },
  })
}
