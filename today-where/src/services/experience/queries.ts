import { db } from '@/lib/db'
import type { Locale } from '@/lib/locale'
import { loadTranslations, pick, pickOptional } from './translate'

export type ExperienceDetail = {
  experienceId: string
  slug: string
  title: string
  description: string | null
  category: string
  status: string
  whyToday: string | null
  whyTodayDetail: string | null
  venueName: string
  address: string
  district: string | null
  lat: number
  lng: number
  startDate: Date | null
  endDate: Date | null
  isPermanent: boolean
  priceMin: number | null
  priceMax: number | null
  isFree: boolean | null
  reservationRequired: boolean | null
  images: Array<{ url: string; alt: string | null }>
  links: Array<{ type: string; url: string }>
  tags: Array<{ axis: string; code: string; label: string }>
  evidence: Array<{ claim: string; provider: string; collectedAt: Date }>
}

const DETAIL_INCLUDE = {
  venues: true,
  experience_images: { orderBy: { sort_order: 'asc' } },
  experience_links: { where: { is_broken: false } },
  experience_tags: { include: { tags: true } },
  evidence: {
    where: { superseded_by: null, verification_state: 'verified' },
    include: { sources: true },
    orderBy: { collected_at: 'desc' },
    take: 6,
  },
  recommendations: {
    where: { editorial_proposals: { status: 'approved' } },
    orderBy: { published_at: 'desc' },
    take: 1,
  },
} as const

export async function getExperienceBySlug(
  slug: string,
  locale: Locale,
): Promise<ExperienceDetail | null> {
  const row = await db.experiences.findUnique({
    where: { slug },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    include: DETAIL_INCLUDE as any,
  })
  if (!row) return null
  return shape(row, locale)
}

/** Saved 화면용 일괄 조회 (ADR-010). 저장된 ID로 **현재 사실**을 다시 읽는다. */
export async function getExperiencesByIds(
  ids: string[],
  locale: Locale,
): Promise<ExperienceDetail[]> {
  if (ids.length === 0) return []
  const rows = await db.experiences.findMany({
    where: { experience_id: { in: ids.slice(0, 100) } },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    include: DETAIL_INCLUDE as any,
  })
  return Promise.all(rows.map((row) => shape(row, locale)))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function shape(row: any, locale: Locale): Promise<ExperienceDetail> {
  const translations = await loadTranslations(locale, [
    { entityType: 'experience', entityId: row.experience_id },
    { entityType: 'venue', entityId: row.venue_id },
    ...row.recommendations.map((r: { recommendation_id: string }) => ({
      entityType: 'recommendation',
      entityId: r.recommendation_id,
    })),
    ...row.experience_tags.map((et: { tag_id: string }) => ({
      entityType: 'tag',
      entityId: et.tag_id,
    })),
  ])

  const rec = row.recommendations[0] ?? null

  return {
    experienceId: row.experience_id,
    slug: row.slug,
    title: pick(translations, 'experience', row.experience_id, 'title', row.title_ko),
    description: pickOptional(
      translations,
      'experience',
      row.experience_id,
      'description',
      row.description_ko,
    ),
    category: row.category,
    status: row.status,
    whyToday: rec
      ? pick(translations, 'recommendation', rec.recommendation_id, 'why_today', rec.why_today_ko)
      : null,
    whyTodayDetail: rec
      ? pickOptional(
          translations,
          'recommendation',
          rec.recommendation_id,
          'why_today_detail',
          rec.why_today_detail_ko,
        )
      : null,
    venueName: pick(translations, 'venue', row.venue_id, 'name', row.venues.name_ko),
    address: pick(translations, 'venue', row.venue_id, 'address', row.venues.address_ko),
    district: row.venues.district,
    lat: row.venues.lat,
    lng: row.venues.lng,
    startDate: row.start_date,
    endDate: row.end_date,
    isPermanent: row.is_permanent,
    priceMin: row.price_min,
    priceMax: row.price_max,
    isFree: row.is_free,
    reservationRequired: row.reservation_required,
    images: row.experience_images.map((img: { url: string; alt_ko: string | null }) => ({
      url: img.url,
      alt: img.alt_ko,
    })),
    links: row.experience_links.map((l: { link_type: string; url: string }) => ({
      type: l.link_type,
      url: l.url,
    })),
    tags: row.experience_tags.map(
      (et: { tag_id: string; tags: { axis: string; code: string; label_ko: string } }) => ({
        axis: et.tags.axis,
        code: et.tags.code,
        label: pick(translations, 'tag', et.tag_id, 'label', et.tags.label_ko),
      }),
    ),
    evidence: row.evidence.map(
      (e: { claim: string; sources: { provider: string }; collected_at: Date }) => ({
        claim: e.claim,
        provider: e.sources.provider,
        collectedAt: e.collected_at,
      }),
    ),
  }
}

/** 검색. MVP는 PostgreSQL 전문검색으로 충분하다 (ADR-009). */
export async function searchExperiences(
  query: string,
  locale: Locale,
  filters: { category?: string; area?: string } = {},
): Promise<ExperienceDetail[]> {
  const rows = await db.experiences.findMany({
    where: {
      status: 'verified',
      ...(query ? { title_ko: { contains: query, mode: 'insensitive' as const } } : {}),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...(filters.category ? { category: filters.category as any } : {}),
      ...(filters.area ? { venues: { district: filters.area } } : {}),
    },
    orderBy: [{ end_date: 'asc' }, { created_at: 'desc' }],
    take: 30,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    include: DETAIL_INCLUDE as any,
  })
  return Promise.all(rows.map((row) => shape(row, locale)))
}
