/**
 * 수집 CLI.
 *
 * 서울 열린데이터광장 문화행사 정보를 가져와 스키마에 적재한다.
 *
 * ```bash
 * npm run collect -- --dry-run --save-raw tests/fixtures/seoul-event.json
 * npm run collect -- --limit 300
 * npm run collect -- --propose            # 적재 후 후보까지 이어서 생성
 * npm run collect -- --from-file tests/fixtures/seoul-event.json --dry-run
 * ```
 *
 * ⚠️ 개발 컨테이너에서는 외부 호출이 막혀 있다. **로컬에서 실행할 것.**
 * 첫 실행은 반드시 `--dry-run --save-raw`로 해서 파서가 맞는지 눈으로 확인한다.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import {
  CollectionError,
  fetchAllSeoulEvents,
  isEffectivelyPermanent,
  isUsable,
  normalize,
  type NormalizedEvent,
  type SeoulEventRow,
} from '../src/services/collection/seoul-event'
import { selectShortlist } from '../src/services/editorial/shortlist'
import { venueGroupKey } from '../src/lib/venue'
// ingest / rules 는 Prisma를 끌어온다. --dry-run 만 하려는 사람에게 DB 준비를
// 강요하지 않으려고 필요한 순간에만 불러온다.

// Node 20.12+ / 22. tsx는 .env를 자동으로 읽지 않는다.
try {
  process.loadEnvFile('.env')
} catch {
  // .env가 없으면 셸 환경변수를 쓴다.
}

type Options = {
  limit: number
  dryRun: boolean
  propose: boolean
  inspect: boolean
  saveRaw: string | null
  fromFile: string | null
}

const HELP = `
수집 CLI — 서울 열린데이터광장 문화행사 정보

  --limit <n>        가져올 행 수 (기본 2000, 1000행씩 나눠 받는다)
  --dry-run          DB에 쓰지 않고 결과만 출력
  --propose          적재 후 이어서 후보까지 생성 (수집 없이 만들려면 npm run propose)
  --inspect          원본 필드가 실제로 무엇이 오는지 출력 (파서 검증용)
  --save-raw <path>  원본 응답을 파일로 저장
  --from-file <path> 저장해 둔 원본으로 실행 (네트워크 없이 파서 확인용)
  --help
`.trim()

function parseArgs(argv: string[]): Options | null {
  const options: Options = {
    limit: 2000,
    dryRun: false,
    propose: false,
    inspect: false,
    saveRaw: null,
    fromFile: null,
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    switch (arg) {
      case '--help':
      case '-h':
        return null
      case '--dry-run':
        options.dryRun = true
        break
      case '--propose':
        options.propose = true
        break
      case '--inspect':
        options.inspect = true
        break
      case '--limit': {
        const value = Number(argv[++i])
        if (!Number.isInteger(value) || value < 1 || value > 30_000) {
          throw new Error('--limit 은 1~30000 사이 정수여야 한다.')
        }
        options.limit = value
        break
      }
      case '--save-raw': {
        const value = argv[++i]
        if (!value) throw new Error('--save-raw 뒤에 경로가 필요하다.')
        options.saveRaw = value
        break
      }
      case '--from-file': {
        const value = argv[++i]
        if (!value) throw new Error('--from-file 뒤에 경로가 필요하다.')
        options.fromFile = value
        break
      }
      default:
        throw new Error(`모르는 옵션: ${arg}`)
    }
  }

  return options
}

/** 저장해 둔 원본에서 행을 꺼낸다. 네트워크 없이 파서를 검증하는 경로다. */
function rowsFromFile(path: string): { rows: SeoulEventRow[]; total: number } {
  const raw: unknown = JSON.parse(readFileSync(path, 'utf8'))
  const body = (raw as Record<string, { row?: unknown[]; list_total_count?: number }>)[
    'culturalEventInfo'
  ]
  if (!body || !Array.isArray(body.row)) {
    throw new CollectionError(`${path} 안에서 culturalEventInfo.row 를 찾지 못했다.`)
  }
  const rows = body.row as SeoulEventRow[]
  return { rows, total: body.list_total_count ?? rows.length }
}

function summarize(events: NormalizedEvent[]): string {
  const counts = new Map<string, number>()
  for (const event of events) {
    for (const field of event.missing) counts.set(field, (counts.get(field) ?? 0) + 1)
  }
  if (counts.size === 0) return '빠진 필드 없음'
  return [...counts.entries()].map(([field, n]) => `${field} ${n}건`).join(', ')
}

/**
 * 원본 필드가 실제로 무엇이 오는지 본다.
 *
 * 정규화가 성공했다고 파서가 다 맞은 건 아니다. 못 읽은 필드는 조용히 기본값으로
 * 떨어진다 — CODENAME을 잘못 짚으면 모든 항목이 '전시'가 되고, 그건 에러 없이
 * 지나간다. 그래서 원본 키를 직접 센다.
 */
function inspect(rows: SeoulEventRow[]): void {
  const filled = new Map<string, number>()
  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      const isEmpty = value === null || value === undefined || String(value).trim() === ''
      if (!isEmpty) filled.set(key, (filled.get(key) ?? 0) + 1)
      else if (!filled.has(key)) filled.set(key, 0)
    }
  }

  console.log(`\n원본 필드 (${rows.length}행 기준, 값이 있는 비율)\n`)
  const sorted = [...filled.entries()].sort((a, b) => b[1] - a[1])
  for (const [key, count] of sorted) {
    const pct = Math.round((count / rows.length) * 100)
    console.log(`  ${key.padEnd(18)} ${String(pct).padStart(3)}%`)
  }

  const sample = rows[0]
  if (sample) {
    console.log('\n첫 행 원본\n')
    for (const [key, value] of Object.entries(sample)) {
      console.log(`  ${key.padEnd(18)} ${String(value).slice(0, 80)}`)
    }
  }
}

/**
 * 매핑에 걸리지 않은 CODENAME을 세어 보여준다.
 *
 * 'category N건'이라는 숫자만으로는 무엇을 채워야 할지 알 수 없다. 실제 값이 필요하다.
 */
function unmatchedCategories(rows: SeoulEventRow[], events: NormalizedEvent[]): void {
  const counts = new Map<string, number>()
  events.forEach((event, index) => {
    if (!event.missing.includes('category')) return
    const codename = rows[index]?.CODENAME?.trim() || '(빈 값)'
    counts.set(codename, (counts.get(codename) ?? 0) + 1)
  })
  if (counts.size === 0) return

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
  console.log('\n매핑 안 된 CODENAME:')
  for (const [codename, count] of sorted.slice(0, 20)) {
    console.log(`  ${codename} — ${count}건`)
  }
}

/** 오늘 진행 중인가. "왜 오늘인가"를 만들 수 있는 것은 이것뿐이다. */
function runningToday(event: NormalizedEvent, today: Date): boolean {
  if (!event.startDate || !event.endDate) return false
  return event.startDate <= today && event.endDate >= today
}

async function main() {
  let options: Options | null
  try {
    options = parseArgs(process.argv.slice(2))
  } catch (error) {
    console.error(`${(error as Error).message}\n\n${HELP}`)
    process.exitCode = 1
    return
  }
  if (!options) {
    console.log(HELP)
    return
  }

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  let rows: SeoulEventRow[]
  let total: number

  if (options.fromFile) {
    ;({ rows, total } = rowsFromFile(options.fromFile))
    console.log(`파일에서 ${rows.length}행 읽음 (${options.fromFile})`)
  } else {
    const apiKey = process.env.SEOUL_CULTURAL_EVENT_KEY
    if (!apiKey) {
      console.error('SEOUL_CULTURAL_EVENT_KEY 가 없다. .env를 확인할 것.')
      process.exitCode = 1
      return
    }

    const result = await fetchAllSeoulEvents({
      apiKey,
      limit: options.limit,
      onPage: (fetched, all) => console.log(`  ${fetched} / ${all}행`),
    })
    rows = result.rows
    total = result.total

    if (options.saveRaw) {
      mkdirSync(dirname(options.saveRaw), { recursive: true })
      writeFileSync(options.saveRaw, JSON.stringify(result.raw, null, 2))
      console.log(`원본 저장: ${options.saveRaw}`)
    }
    console.log(`가져옴 ${rows.length}행 (전체 ${total}행)`)
  }

  if (options.inspect) inspect(rows)

  const normalized = rows.map(normalize)
  const usable = normalized.filter((event) => isUsable(event, today))
  // 상설·연중 운영은 "왜 오늘인가"의 답이 아니다. 적재는 하되 후보에서는 뺀다.
  const live = usable.filter(
    (event) => runningToday(event, today) && !isEffectivelyPermanent(event, today),
  )

  console.log(`발행 후보 가능 ${usable.length}건 / 제외 ${normalized.length - usable.length}건`)
  console.log(`누락 필드: ${summarize(normalized)}`)

  // 이게 진짜 숫자다. 아직 시작 안 한 것은 오늘의 추천이 될 수 없다.
  console.log(`그중 오늘 진행 중: ${live.length}건`)

  const byCategory = new Map<string, number>()
  for (const event of usable) byCategory.set(event.category, (byCategory.get(event.category) ?? 0) + 1)
  console.log(
    `분류: ${[...byCategory.entries()].map(([category, n]) => `${category} ${n}`).join(', ')}`,
  )

  unmatchedCategories(rows, normalized)

  if (options.dryRun) {
    // 승인 큐가 실제로 어떤 모양이 되는지 보여준다. 선정 규칙은 shortlist.ts 하나뿐이고
    // 여기서도 같은 함수를 쓴다 — 미리보기와 배치가 다른 목록을 내면 미리보기가 쓸모없다.
    const byId = new Map(live.map((event, index) => [`${index}`, event]))
    const shortlist = selectShortlist(
      live.map((event, index) => ({
        experienceId: `${index}`,
        venueKey: venueGroupKey(event.venueName),
        category: event.category,
        district: event.district,
        endsInDays: Math.round(((event.endDate?.getTime() ?? 0) - today.getTime()) / 86_400_000),
        startedDaysAgo: Math.round(
          (today.getTime() - (event.startDate?.getTime() ?? 0)) / 86_400_000,
        ),
        durationDays: Math.round(
          ((event.endDate?.getTime() ?? 0) - (event.startDate?.getTime() ?? 0)) / 86_400_000,
        ),
      })),
      { limit: 30 },
    )

    console.log(`\n--dry-run: 승인 큐에 올라갈 후보 ${shortlist.length}건 (D-15 선정 규칙 적용)\n`)
    if (shortlist.length === 0) {
      console.log('  후보가 없다. --limit 을 늘려 더 넓게 받아볼 것.')
    }
    for (const item of shortlist) {
      const event = byId.get(item.experienceId)
      if (!event) continue
      const period = `${event.startDate?.toISOString().slice(0, 10)} ~ ${event.endDate?.toISOString().slice(0, 10)}`
      console.log(`  [D-${item.endsInDays}] [${event.category}] ${event.externalTitle}`)
      console.log(`    ${event.venueName} · ${event.district ?? '구 미상'} · ${period}`)
    }
    return
  }

  const { ingestSeoulEvents } = await import('../src/services/collection/ingest')
  const report = await ingestSeoulEvents(usable, { fetched: rows.length })
  console.log(`\n적재 완료 — 신규 ${report.created}건, 갱신 ${report.updated}건`)
  for (const skipped of report.skipped) {
    console.log(`  건너뜀: ${skipped.title} (${skipped.reason})`)
  }

  if (options.propose) {
    const { buildRuleProposals, saveRuleProposals } = await import('../src/services/editorial/rules')
    const proposals = await buildRuleProposals()
    const saved = await saveRuleProposals(proposals)
    console.log(`편집 후보 ${saved}건 생성 (status=candidate).`)
    console.log('승인 전까지는 화면에 나가지 않는다 (DECISIONS.md D-6).')
  }
}

main()
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((error: unknown) => {
    if (error instanceof CollectionError) {
      console.error(`\n수집 실패: ${error.message}`)
      if (error.detail) console.error(JSON.stringify(error.detail, null, 2))
    } else {
      console.error(error)
    }
    process.exit(1)
  })
