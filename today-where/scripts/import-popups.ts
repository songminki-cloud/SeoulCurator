/**
 * 큐레이션한 팝업·이벤트를 적재한다.
 *
 * ```bash
 * npm run import:popups                        # data/popups-2026-08.json
 * npm run import:popups -- data/other.json
 * ```
 *
 * 공공 API가 못 잡는 것들이다 (`DECISIONS.md` D-16). 파일의 항목은 웹 검색으로
 * 찾아 보도로 교차 확인한 것이고, **보도는 근거가 아니다**(계층 7). 적재 후
 * `/admin`에서 공식 페이지를 열어 기간을 확인하고 승인해야 발행된다.
 *
 * 주소 → 좌표 변환은 Google Geocoding을 쓴다. 항목 수가 적어(하루 몇 건) 과금이
 * 미미하지만, 그래도 **주소당 한 번만** 부른다 (`SOURCES.md` §4-3).
 */
import { readFileSync } from 'node:fs'
import { z } from 'zod'

try {
  process.loadEnvFile('.env')
} catch {
  // .env가 없으면 셸 환경변수를 쓴다.
}

const ItemSchema = z.object({
  title: z.string().min(1),
  category: z.enum([
    'popup',
    'exhibition',
    'performance',
    'festival',
    'market',
    'seasonal',
    'place',
    'workshop',
    'other',
  ]),
  venueName: z.string().min(1),
  address: z.string().min(1),
  district: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isFree: z.boolean().nullable(),
  officialUrl: z.string().url(),
  description: z.string().nullable(),
  sources: z.array(z.string().url()),
  confidence: z.string(),
  // 지오코딩이 안 될 때 손으로 넣을 수 있게 열어 둔다. 여기 값이 있으면 API를 안 부른다.
  lat: z.number().optional(),
  lng: z.number().optional(),
})

const FileSchema = z.object({
  collectedAt: z.string(),
  note: z.string().optional(),
  items: z.array(ItemSchema),
})

/** 주소 → 좌표. 못 찾으면 **지어내지 않고 건너뛴다.** */
async function geocode(address: string): Promise<{ lat: number; lng: number } | null> {
  const key = process.env.GOOGLE_MAPS_API_KEY
  if (!key) return null

  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
    address,
  )}&region=kr&language=ko&key=${key}`

  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) })
  if (!response.ok) return null

  const body = (await response.json()) as {
    status?: string
    results?: Array<{ geometry?: { location?: { lat?: number; lng?: number } } }>
  }
  if (body.status !== 'OK') return null

  const location = body.results?.[0]?.geometry?.location
  if (typeof location?.lat !== 'number' || typeof location?.lng !== 'number') return null

  // 서울 밖이 나오면 주소가 잘못된 것이다. 추측하지 않는다.
  if (location.lat < 37.4 || location.lat > 37.72) return null
  if (location.lng < 126.73 || location.lng > 127.27) return null

  return { lat: location.lat, lng: location.lng }
}

async function main() {
  const path = process.argv[2] ?? 'data/popups-2026-08.json'
  const parsed = FileSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')))
  if (!parsed.success) {
    console.error(`${path} 형식이 맞지 않습니다.`)
    console.error(JSON.stringify(parsed.error.issues.slice(0, 5), null, 2))
    process.exit(1)
  }

  const needsGeocoding = parsed.data.items.some((item) => item.lat === undefined)
  if (needsGeocoding && !process.env.GOOGLE_MAPS_API_KEY) {
    console.error('GOOGLE_MAPS_API_KEY 가 없습니다. 주소를 좌표로 바꿀 수 없습니다.')
    console.error('키 없이 넣으려면 파일의 각 항목에 lat / lng 를 직접 적으세요.')
    process.exit(1)
  }

  // .env를 읽은 뒤에 불러온다 (PrismaClient가 DATABASE_URL 없이 먼저 만들어지는 것 방지).
  const { saveManualEntry } = await import('../src/services/collection/manual-entry')

  console.log(`${parsed.data.items.length}건 적재 (수집일 ${parsed.data.collectedAt})\n`)

  const coordCache = new Map<string, { lat: number; lng: number } | null>()
  let created = 0
  let updated = 0
  const skipped: string[] = []

  for (const item of parsed.data.items) {
    let coords =
      item.lat !== undefined && item.lng !== undefined
        ? { lat: item.lat, lng: item.lng }
        : coordCache.get(item.address)

    if (coords === undefined) {
      coords = await geocode(item.address)
      coordCache.set(item.address, coords)
    }

    if (!coords) {
      skipped.push(
        `${item.title} — 좌표를 찾지 못했습니다 (${item.address}). ` +
          '파일에 lat/lng 를 직접 넣으면 적재됩니다.',
      )
      continue
    }

    const result = await saveManualEntry(
      {
        title: item.title,
        category: item.category,
        venueName: item.venueName,
        address: item.address,
        district: item.district,
        lat: coords.lat,
        lng: coords.lng,
        startDate: new Date(`${item.startDate}T00:00:00Z`),
        endDate: new Date(`${item.endDate}T00:00:00Z`),
        isFree: item.isFree,
        officialUrl: item.officialUrl,
        imageUrl: null,
        description: item.description,
        note: `${item.confidence}. 확인에 쓴 보도: ${item.sources.join(' ')}`,
      },
      'curation',
    )

    if (result.created) created += 1
    else updated += 1
    console.log(`  ${result.created ? '신규' : '갱신'}  ${item.title}`)
  }

  console.log(`\n신규 ${created}건, 갱신 ${updated}건`)
  for (const reason of skipped) console.log(`  건너뜀: ${reason}`)

  console.log('\n다음: npm run propose → /admin 에서 공식 페이지를 열어 확인하고 승인하세요.')
  console.log('보도는 근거가 아닙니다. 승인 전에 기간을 공식 채널에서 확인할 것.')
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
