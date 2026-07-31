/**
 * 개발용 시드 데이터.
 *
 * ⚠️ 여기 있는 항목은 **검증된 실제 장소가 아니다.** 화면과 파이프라인을 확인하기 위한
 * 가상 데이터다. PRINCIPLES.md의 "No hallucinated facts"는 발행물에 적용되는 규칙이고,
 * 이 시드는 발행물이 아니다 — 그러므로 운영 환경에서는 절대 돌지 않게 막는다.
 *
 * 문구는 EDITORIAL_VOICE.md의 말투를 따라 썼다. 실제 워커가 만들 문장의 모양을
 * 눈으로 확인하기 위해서다.
 */
import { PrismaClient } from '../src/generated/prisma'

const db = new PrismaClient()

if (process.env.NODE_ENV === 'production') {
  throw new Error('시드는 운영 환경에서 실행할 수 없다. 가상 데이터다.')
}

function daysFromNow(days: number): Date {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() + days)
  return d
}

const TAGS = [
  { axis: 'category', code: 'exhibition', ko: '전시', en: 'Exhibition', ja: '展示', zh: '展览' },
  { axis: 'category', code: 'popup', ko: '팝업', en: 'Pop-up', ja: 'ポップアップ', zh: '快闪' },
  { axis: 'category', code: 'market', ko: '마켓', en: 'Market', ja: 'マーケット', zh: '市集' },
  { axis: 'mood', code: 'culture', ko: '문화', en: 'Culture', ja: '文化', zh: '文化' },
  { axis: 'mood', code: 'photo', ko: '사진', en: 'Photo spot', ja: '写真', zh: '拍照' },
  { axis: 'condition', code: 'indoor', ko: '실내', en: 'Indoor', ja: '屋内', zh: '室内' },
  { axis: 'condition', code: 'free', ko: '무료', en: 'Free', ja: '無料', zh: '免费' },
  { axis: 'companion', code: 'date', ko: '데이트', en: 'Date', ja: 'デート', zh: '约会' },
  { axis: 'duration', code: '2h', ko: '2시간', en: '2 hours', ja: '2時間', zh: '2小时' },
] as const

type SeedItem = {
  slug: string
  title: string
  venue: string
  address: string
  district: string
  lat: number
  lng: number
  category: 'exhibition' | 'popup' | 'market'
  endsInDays: number
  startsAgo: number
  free: boolean
  price?: number
  reservation: boolean
  description: string
  whyToday: string
  whyTodayDetail: string
  claim: string
  provider: string
  tags: string[]
  translations?: { en?: string; ja?: string; zh?: string }
  whyTranslations?: { en?: string; ja?: string; zh?: string }
}

const ITEMS: SeedItem[] = [
  {
    slug: 'glass-tools-2026',
    title: '유리와 도구 — 열두 작업실',
    venue: '삼청 아트홀',
    address: '서울 종로구 삼청로 42',
    district: '종로구',
    lat: 37.5836,
    lng: 126.9812,
    category: 'exhibition',
    endsInDays: 3,
    startsAgo: 40,
    free: false,
    price: 8000,
    reservation: false,
    description:
      '유리공예 작가 열두 명이 완성작과 함께 작업실에서 실제로 쓰던 도구를 내놓은 전시다.',
    whyToday: '이번 주 일요일이면 끝나요.',
    whyTodayDetail:
      '유리공예 작가 열두 명이 각자 작업실에서 쓰던 도구까지 같이 내놓은 전시예요. 오후 세 시쯤 가면 서쪽 창으로 빛이 들어와서 그때가 제일 예뻐요.',
    claim: '8월 3일 종료',
    provider: '공식 홈페이지',
    tags: ['exhibition', 'culture', 'indoor', '2h'],
    translations: {
      en: 'Glass and Tools — Twelve Studios',
      ja: 'ガラスと道具 — 十二の工房',
      zh: '玻璃与工具 — 十二间工作室',
    },
    whyTranslations: {
      en: 'It closes this Sunday.',
      ja: '今週の日曜日で終わります。',
      zh: '本周日就结束了。',
    },
  },
  {
    slug: 'seongsu-paper-popup',
    title: '종이 만드는 방',
    venue: '성수 연무장길 창고',
    address: '서울 성동구 연무장길 18',
    district: '성동구',
    lat: 37.5445,
    lng: 127.0557,
    category: 'popup',
    endsInDays: 12,
    startsAgo: 5,
    free: true,
    reservation: true,
    description: '한지 제작 과정을 직접 해보는 소규모 워크숍형 팝업.',
    whyToday: '평일 낮에는 예약 없이 들어갈 수 있어요.',
    whyTodayDetail:
      '한지를 직접 떠보는 팝업이에요. 주말은 예약이 꽉 차는데 평일 오전은 그냥 가도 자리가 있어요.',
    claim: '평일 현장 입장 가능',
    provider: '공식 인스타그램 공지',
    tags: ['popup', 'photo', 'indoor', 'date'],
    translations: {
      en: 'The Paper Room',
      ja: '紙をつくる部屋',
      zh: '造纸的房间',
    },
    whyTranslations: {
      en: 'On weekdays you can walk in without a reservation.',
      ja: '平日の昼は予約なしで入れます。',
      zh: '工作日白天不用预约也能进。',
    },
  },
  {
    slug: 'mullae-night-market',
    title: '문래 밤마켓',
    venue: '문래예술공단 공터',
    address: '서울 영등포구 도림로128가길 7',
    district: '영등포구',
    lat: 37.5169,
    lng: 126.8946,
    category: 'market',
    endsInDays: 1,
    startsAgo: 2,
    free: true,
    reservation: false,
    description: '철공소 골목에서 저녁에만 여는 소규모 마켓.',
    whyToday: '내일이 마지막 날이에요.',
    whyTodayDetail:
      '철공소들이 문 닫는 저녁 여섯 시부터 골목에 자리가 깔려요. 사흘만 열고, 내일이 마지막이에요.',
    claim: '8월 1일 종료',
    provider: '서울 열린데이터광장',
    tags: ['market', 'photo', 'free'],
    translations: {
      en: 'Mullae Night Market',
      ja: 'ムンレ・ナイトマーケット',
      zh: '文来夜市',
    },
    whyTranslations: {
      en: 'Tomorrow is the last day.',
      ja: '明日が最終日です。',
      zh: '明天是最后一天。',
    },
  },
  {
    slug: 'seoripul-lotus',
    title: '서리풀 연못 연꽃',
    venue: '서리풀공원 연못',
    address: '서울 서초구 서초대로 74길',
    district: '서초구',
    lat: 37.4923,
    lng: 127.0113,
    category: 'exhibition',
    endsInDays: 20,
    startsAgo: 14,
    free: true,
    reservation: false,
    description: '공원 안쪽 연못에 연꽃이 피는 시기.',
    whyToday: '연꽃이 지금 제일 많이 피었어요.',
    whyTodayDetail:
      '연못 안쪽까지 데크가 놓여 있어서 가까이서 볼 수 있어요. 아침에 가면 꽃이 열려 있고, 낮이 지나면 오므라들어요.',
    claim: '개화 최성기 8월 중순까지',
    provider: '서울 열린데이터광장',
    tags: ['photo', 'free', 'date'],
  },
  {
    slug: 'euljiro-record-shop',
    title: '을지로 레코드 상설전',
    venue: '을지로3가 4층',
    address: '서울 중구 을지로 105',
    district: '중구',
    lat: 37.5663,
    lng: 126.9915,
    category: 'exhibition',
    endsInDays: 60,
    startsAgo: 90,
    free: false,
    price: 5000,
    reservation: false,
    description: '1970-80년대 국내 음반과 자켓 디자인을 모은 상설 전시.',
    whyToday: '비 오는 날 실내에서 두 시간 보내기 좋아요.',
    whyTodayDetail:
      '음반을 직접 턴테이블에 올려볼 수 있어요. 좌석이 여섯 개뿐이라 늘 조용하고, 비 오는 평일에는 거의 비어 있어요.',
    claim: '상설 운영, 화–일 12시–20시',
    provider: '공식 홈페이지',
    tags: ['exhibition', 'culture', 'indoor', '2h'],
  },
]

async function main() {
  console.log('시드 시작 — 가상 데이터입니다.')

  await db.$transaction([
    db.recommendation_evidence.deleteMany(),
    db.recommendations.deleteMany(),
    db.proposal_evidence.deleteMany(),
    db.editorial_proposals.deleteMany(),
    db.evidence_ledger.deleteMany(),
    db.evidence.deleteMany(),
    db.experience_tags.deleteMany(),
    db.experience_links.deleteMany(),
    db.experience_images.deleteMany(),
    db.translations.deleteMany(),
    db.experiences.deleteMany(),
    db.venues.deleteMany(),
    db.tags.deleteMany(),
    db.sources.deleteMany(),
    db.context_snapshots.deleteMany(),
    db.interaction_events.deleteMany(),
    db.qa_reports.deleteMany(),
    db.outbox.deleteMany(),
  ])

  const tagRows = new Map<string, string>()
  for (const tag of TAGS) {
    const row = await db.tags.create({
      data: { axis: tag.axis, code: tag.code, label_ko: tag.ko },
    })
    tagRows.set(tag.code, row.tag_id)
    for (const [locale, value] of [
      ['en', tag.en],
      ['ja', tag.ja],
      ['zh', tag.zh],
    ] as const) {
      await db.translations.create({
        data: {
          entity_type: 'tag',
          entity_id: row.tag_id,
          field: 'label',
          locale,
          value,
          source: 'machine',
        },
      })
    }
  }

  const context = await db.context_snapshots.create({
    data: {
      snapshot_date: daysFromNow(0),
      day_of_week: new Date().getUTCDay(),
      season: 'summer',
      is_holiday: false,
      weather_code: 'rain',
      temperature_c: 27.4,
      precipitation_prob: 70,
    },
  })

  for (const [index, item] of ITEMS.entries()) {
    const source = await db.sources.create({
      data: {
        provider: item.provider,
        url: 'https://example.org/seed',
        trust_level: item.provider.includes('열린데이터') ? 2 : 1,
        collection_method: 'manual',
        refresh_interval_hours: 24,
        last_verified_at: new Date(),
      },
    })

    const venue = await db.venues.create({
      data: {
        name_ko: item.venue,
        address_ko: item.address,
        lat: item.lat,
        lng: item.lng,
        district: item.district,
      },
    })

    const experience = await db.experiences.create({
      data: {
        slug: item.slug,
        title_ko: item.title,
        category: item.category,
        venue_id: venue.venue_id,
        description_ko: item.description,
        start_date: daysFromNow(-item.startsAgo),
        end_date: daysFromNow(item.endsInDays),
        is_permanent: false,
        price_min: item.free ? 0 : (item.price ?? null),
        price_max: item.free ? 0 : (item.price ?? null),
        is_free: item.free,
        reservation_required: item.reservation,
        status: 'verified',
      },
    })

    for (const code of item.tags) {
      const tagId = tagRows.get(code)
      if (!tagId) continue
      await db.experience_tags.create({
        data: {
          experience_id: experience.experience_id,
          tag_id: tagId,
          assigned_by: 'seed',
          confidence: 80,
        },
      })
    }

    await db.experience_links.create({
      data: {
        experience_id: experience.experience_id,
        link_type: 'official',
        url: 'https://example.org/seed',
        label_ko: '공식 안내',
        last_checked_at: new Date(),
      },
    })

    const evidence = await db.evidence.create({
      data: {
        experience_id: experience.experience_id,
        claim: item.claim,
        claim_type: 'end_date',
        source_id: source.source_id,
        truth_level: 'verified_fact',
        confidence: 96,
        verification_state: 'verified',
        collected_at: new Date(),
        expires_at: daysFromNow(1),
      },
    })

    await db.evidence_ledger.create({
      data: {
        evidence_id: evidence.evidence_id,
        version: 1,
        change_type: 'CREATED',
        actor: 'seed',
        reason: '개발용 시드 데이터 생성',
        confidence: 96,
        source_reference: source.source_id,
      },
    })

    const proposal = await db.editorial_proposals.create({
      data: {
        experience_id: experience.experience_id,
        why_today_ko: item.whyToday,
        why_today_detail_ko: item.whyTodayDetail,
        audience: 'general',
        rationale: '시드 데이터. 실제 편집 판정이 아니다.',
        quality_score: 85,
        status: 'approved',
        editor: 'seed',
        decided_at: new Date(),
      },
    })

    await db.proposal_evidence.create({
      data: { proposal_id: proposal.proposal_id, evidence_id: evidence.evidence_id },
    })

    const recommendation = await db.recommendations.create({
      data: {
        experience_id: experience.experience_id,
        proposal_id: proposal.proposal_id,
        context_snapshot_id: context.snapshot_id,
        why_today_ko: item.whyToday,
        why_today_detail_ko: item.whyTodayDetail,
        rank: index + 1,
        expires_at: daysFromNow(1),
      },
    })

    await db.recommendation_evidence.create({
      data: {
        recommendation_id: recommendation.recommendation_id,
        evidence_id: evidence.evidence_id,
      },
    })

    for (const [locale, value] of Object.entries(item.translations ?? {})) {
      await db.translations.create({
        data: {
          entity_type: 'experience',
          entity_id: experience.experience_id,
          field: 'title',
          locale: locale as 'en' | 'ja' | 'zh',
          value,
          source: 'machine',
        },
      })
    }
    for (const [locale, value] of Object.entries(item.whyTranslations ?? {})) {
      await db.translations.create({
        data: {
          entity_type: 'recommendation',
          entity_id: recommendation.recommendation_id,
          field: 'why_today',
          locale: locale as 'en' | 'ja' | 'zh',
          value,
          source: 'machine',
        },
      })
    }
  }

  console.log(`시드 완료 — 경험 ${ITEMS.length}건, 태그 ${TAGS.length}종`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
