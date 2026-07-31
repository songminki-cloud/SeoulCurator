import { db } from '@/lib/db'
import { isEffectivelyPermanent, type NormalizedEvent } from './seoul-event'

/**
 * 수집 결과를 스키마에 적재한다.
 *
 * 규칙 (SOURCES.md §5, EVIDENCE_MODEL.md):
 * - 모든 사실은 정확히 하나의 소스를 참조한다. 소스 없는 근거는 저장하지 않는다.
 * - 모든 근거 생성은 원장에 사유와 함께 남긴다 (ADR-005).
 * - 여기서는 **사실만** 만든다. 추천 문구는 만들지 않는다 (ARCHITECTURE.md).
 */

const SEOUL_EVENT_PROVIDER = '서울 열린데이터광장'
const SEOUL_EVENT_URL = 'https://data.seoul.go.kr/dataList/OA-15486/A/1/datasetView.do'

export type IngestReport = {
  fetched: number
  usable: number
  created: number
  updated: number
  skipped: Array<{ title: string; reason: string }>
}

/** 제목+장소로 안정적인 slug를 만든다. 같은 행사가 매일 새로 생기지 않게 한다. */
export function toSlug(title: string, venue: string): string {
  const base = `${title} ${venue}`
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 70)
  return base || 'event'
}

async function ensureSource() {
  const existing = await db.sources.findFirst({
    where: { provider: SEOUL_EVENT_PROVIDER, url: SEOUL_EVENT_URL },
  })
  if (existing) return existing

  return db.sources.create({
    data: {
      provider: SEOUL_EVENT_PROVIDER,
      url: SEOUL_EVENT_URL,
      trust_level: 2, // Government / Public API (EVIDENCE_MODEL.md)
      collection_method: 'api',
      refresh_interval_hours: 24,
      last_verified_at: new Date(),
    },
  })
}

async function ensureVenue(event: NormalizedEvent, lat: number, lng: number) {
  const existing = await db.venues.findFirst({
    where: { name_ko: event.venueName, district: event.district },
  })
  if (existing) return existing

  return db.venues.create({
    data: {
      name_ko: event.venueName,
      // 주소를 모르면 지어내지 않는다. 장소명을 그대로 둔다.
      address_ko: event.venueName,
      lat,
      lng,
      district: event.district,
    },
  })
}

function formatKoreanDate(date: Date): string {
  return `${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`
}

export async function ingestSeoulEvents(
  events: NormalizedEvent[],
  options: { fetched: number } = { fetched: 0 },
): Promise<IngestReport> {
  const report: IngestReport = {
    fetched: options.fetched,
    usable: events.length,
    created: 0,
    updated: 0,
    skipped: [],
  }

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const source = await ensureSource()

  for (const event of events) {
    // isUsable을 통과한 것만 오는 게 정상이지만, 여기서도 다시 막는다.
    // 좌표 없는 장소를 만들면 길찾기가 아무 데나 열린다.
    if (event.lat === null || event.lng === null || !event.venueName) {
      report.skipped.push({ title: event.externalTitle, reason: '장소 또는 좌표 없음' })
      continue
    }

    const venue = await ensureVenue(event, event.lat, event.lng)
    const slug = toSlug(event.externalTitle, event.venueName)

    const existing = await db.experiences.findUnique({ where: { slug } })

    const data = {
      title_ko: event.externalTitle,
      category: event.category,
      venue_id: venue.venue_id,
      description_ko: event.description,
      // 원문을 그대로 보관한다. 파싱해서 구조를 만들어내지 않는다.
      opening_hours:
        event.startTime || event.audience
          ? { start_time: event.startTime, audience: event.audience, source: 'seoul-event' }
          : undefined,
      start_date: event.startDate,
      end_date: event.endDate,
      // 종료일이 2년 넘게 남았으면 사실상 상설이다. 지우지 않고 분류만 바꾼다.
      is_permanent: isEffectivelyPermanent(event, today),
      is_free: event.isFree,
      // 금액을 파싱해 지어내지 않는다. 무료만 0으로 두고 나머지는 비운다.
      price_min: event.isFree ? 0 : null,
      price_max: event.isFree ? 0 : null,
      // 공공 API가 확정한 사실이므로 검증됨으로 둔다 (신뢰 계층 2).
      status: 'verified' as const,
    }

    let experienceId: string
    if (existing) {
      const updated = await db.experiences.update({
        where: { slug },
        data: { ...data, version: { increment: 1 }, updated_at: new Date() },
      })
      experienceId = updated.experience_id
      report.updated += 1
    } else {
      const created = await db.experiences.create({ data: { ...data, slug } })
      experienceId = created.experience_id
      report.created += 1
    }

    // 두 링크를 구분해 남긴다. Decision Rate의 open_official이 여기 걸린다.
    const links: Array<{ type: string; url: string }> = []
    if (event.officialUrl) links.push({ type: 'official', url: event.officialUrl })
    if (event.listingUrl) links.push({ type: 'listing', url: event.listingUrl })

    for (const link of links) {
      const existingLink = await db.experience_links.findFirst({
        where: { experience_id: experienceId, link_type: link.type },
      })
      if (!existingLink) {
        await db.experience_links.create({
          data: {
            experience_id: experienceId,
            link_type: link.type,
            url: link.url,
            last_checked_at: new Date(),
          },
        })
      }
    }

    if (event.imageUrl) {
      const image = await db.experience_images.findFirst({
        where: { experience_id: experienceId, is_hero: true },
      })
      if (!image) {
        await db.experience_images.create({
          data: {
            experience_id: experienceId,
            url: event.imageUrl,
            is_hero: true,
            source_id: source.source_id,
          },
        })
      }
    }

    // 종료일 근거. "왜 오늘인가"가 여기에 의존한다.
    if (event.endDate) {
      const claim = `${formatKoreanDate(event.endDate)} 종료`
      const already = await db.evidence.findFirst({
        where: { experience_id: experienceId, claim_type: 'end_date', superseded_by: null },
      })

      if (!already || already.claim !== claim) {
        const evidence = await db.evidence.create({
          data: {
            experience_id: experienceId,
            claim,
            claim_type: 'end_date',
            claim_value: { end_date: event.endDate.toISOString().slice(0, 10) },
            source_id: source.source_id,
            truth_level: 'verified_fact',
            confidence: 95,
            verification_state: 'verified',
            collected_at: new Date(),
            expires_at: new Date(Date.now() + 24 * 3600 * 1000),
          },
        })

        // ADR-005: 모든 변경은 사유와 함께 원장에 남는다.
        await db.evidence_ledger.create({
          data: {
            evidence_id: evidence.evidence_id,
            version: 1,
            previous_version: already ? already.version : null,
            change_type: already ? 'SUPERSEDED' : 'CREATED',
            actor: 'collector:seoul-event',
            reason: already
              ? '서울 열린데이터광장 재수집 결과 종료일이 달라졌다'
              : '서울 열린데이터광장에서 최초 수집',
            confidence: 95,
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
    }

    // EVENT_SPEC의 Outbox. 브로커는 없지만 이벤트 기록은 지금부터 남긴다 (ADR-008).
    await db.outbox.create({
      data: {
        event_type: existing ? 'ExperienceUpdated' : 'ExperienceCreated',
        aggregate_id: experienceId,
        payload: { slug, source: SEOUL_EVENT_PROVIDER },
      },
    })
  }

  return report
}
