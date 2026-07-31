import { db } from '@/lib/db'
import type { ExperienceCategory } from './seoul-event'
import { toSlug } from './ingest'

/**
 * 운영자가 손으로 등록한 항목을 적재한다 (`DECISIONS.md` D-16).
 *
 * 공공 API 경로(`ingest.ts`)와 다른 점은 **소스의 신뢰 계층**뿐이다. 주최자 공식
 * 페이지는 계층 1이고, 이는 공공 API(계층 2)보다 높다.
 *
 * 같은 규칙을 지킨다: 모든 사실은 소스를 참조하고, 근거 생성은 사유와 함께 원장에
 * 남으며(`ADR-005`), 여기서 추천 문구를 만들지 않는다.
 */

export type ManualEntry = {
  title: string
  category: ExperienceCategory
  venueName: string
  address: string
  district: string
  lat: number
  lng: number
  startDate: Date
  endDate: Date
  isFree: boolean | null
  officialUrl: string
  imageUrl: string | null
  description: string | null
  /** 운영자가 이 정보를 어디서 확인했는지. 원장에 사유로 남는다. */
  note: string | null
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function formatKoreanDate(date: Date): string {
  return `${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`
}

/**
 * 주최 페이지를 소스로 등록한다.
 *
 * 도메인 단위로 하나만 만든다. 같은 브랜드가 팝업을 여러 번 열어도 소스는 하나다.
 */
async function ensureOfficialSource(url: string) {
  const provider = hostOf(url)
  const existing = await db.sources.findFirst({ where: { provider, trust_level: 1 } })
  if (existing) return existing

  return db.sources.create({
    data: {
      provider,
      url: new URL(url).origin,
      trust_level: 1, // Official source (EVIDENCE_MODEL.md)
      collection_method: 'manual',
      refresh_interval_hours: 24,
      last_verified_at: new Date(),
    },
  })
}

export async function saveManualEntry(
  entry: ManualEntry,
  editor: string,
): Promise<{ experienceId: string; slug: string; created: boolean }> {
  const source = await ensureOfficialSource(entry.officialUrl)

  const venue =
    (await db.venues.findFirst({ where: { name_ko: entry.venueName, district: entry.district } })) ??
    (await db.venues.create({
      data: {
        name_ko: entry.venueName,
        address_ko: entry.address,
        lat: entry.lat,
        lng: entry.lng,
        district: entry.district,
      },
    }))

  const slug = toSlug(entry.title, entry.venueName)
  const existing = await db.experiences.findUnique({ where: { slug } })

  const data = {
    title_ko: entry.title,
    category: entry.category,
    venue_id: venue.venue_id,
    description_ko: entry.description,
    start_date: entry.startDate,
    end_date: entry.endDate,
    is_permanent: false,
    is_free: entry.isFree,
    price_min: entry.isFree ? 0 : null,
    price_max: entry.isFree ? 0 : null,
    // 사람이 공식 페이지에서 확인했다. 공공 API보다 높은 계층이다.
    status: 'verified' as const,
  }

  const experience = existing
    ? await db.experiences.update({
        where: { slug },
        data: { ...data, version: { increment: 1 }, updated_at: new Date() },
      })
    : await db.experiences.create({ data: { ...data, slug } })

  const experienceId = experience.experience_id

  const link = await db.experience_links.findFirst({
    where: { experience_id: experienceId, link_type: 'official' },
  })
  if (link) {
    await db.experience_links.update({
      where: { link_id: link.link_id },
      data: { url: entry.officialUrl, last_checked_at: new Date(), is_broken: false },
    })
  } else {
    await db.experience_links.create({
      data: {
        experience_id: experienceId,
        link_type: 'official',
        url: entry.officialUrl,
        last_checked_at: new Date(),
      },
    })
  }

  if (entry.imageUrl) {
    const image = await db.experience_images.findFirst({
      where: { experience_id: experienceId, is_hero: true },
    })
    if (!image) {
      await db.experience_images.create({
        data: {
          experience_id: experienceId,
          url: entry.imageUrl,
          is_hero: true,
          source_id: source.source_id,
        },
      })
    }
  }

  const claim = `${formatKoreanDate(entry.endDate)} 종료`
  const already = await db.evidence.findFirst({
    where: { experience_id: experienceId, claim_type: 'end_date', superseded_by: null },
  })

  if (!already || already.claim !== claim) {
    const evidence = await db.evidence.create({
      data: {
        experience_id: experienceId,
        claim,
        claim_type: 'end_date',
        claim_value: { end_date: entry.endDate.toISOString().slice(0, 10) },
        source_id: source.source_id,
        truth_level: 'verified_fact',
        // 계층 1을 사람이 직접 확인했다. 공공 API(95)보다 높다.
        confidence: 98,
        verification_state: 'verified',
        collected_at: new Date(),
        expires_at: new Date(Date.now() + 24 * 3600 * 1000),
      },
    })

    await db.evidence_ledger.create({
      data: {
        evidence_id: evidence.evidence_id,
        version: 1,
        previous_version: already ? already.version : null,
        change_type: already ? 'SUPERSEDED' : 'CREATED',
        actor: `editor:${editor}`,
        reason: entry.note?.trim()
          ? `주최 페이지에서 직접 확인. ${entry.note.trim()}`
          : '주최 페이지에서 직접 확인',
        confidence: 98,
        source_reference: source.source_id,
      },
    })

    if (already) {
      await db.evidence.update({
        where: { evidence_id: already.evidence_id },
        data: { superseded_by: evidence.evidence_id },
      })
    }
  }

  await db.outbox.create({
    data: {
      event_type: existing ? 'ExperienceUpdated' : 'ExperienceCreated',
      aggregate_id: experienceId,
      payload: { slug, source: 'manual' },
    },
  })

  return { experienceId, slug, created: !existing }
}
