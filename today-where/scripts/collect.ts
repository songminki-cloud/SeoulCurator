/**
 * 수집 CLI.
 *
 * 서울 열린데이터광장 문화행사 정보를 가져와 스키마에 적재한다.
 *
 * ```bash
 * npm run collect -- --dry-run --save-raw tests/fixtures/seoul-event.json
 * npm run collect -- --limit 300
 * npm run collect -- --propose            # 적재 후 규칙 기반 후보까지 생성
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
  fetchSeoulEvents,
  isUsable,
  normalize,
  type NormalizedEvent,
  type SeoulEventRow,
} from '../src/services/collection/seoul-event'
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
  saveRaw: string | null
  fromFile: string | null
}

const HELP = `
수집 CLI — 서울 열린데이터광장 문화행사 정보

  --limit <n>        가져올 행 수 (기본 300)
  --dry-run          DB에 쓰지 않고 결과만 출력
  --propose          적재 후 규칙 기반 편집 후보 생성 (승인은 사람이 한다)
  --save-raw <path>  원본 응답을 파일로 저장
  --from-file <path> 저장해 둔 원본으로 실행 (네트워크 없이 파서 확인용)
  --help
`.trim()

function parseArgs(argv: string[]): Options | null {
  const options: Options = { limit: 300, dryRun: false, propose: false, saveRaw: null, fromFile: null }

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
      case '--limit': {
        const value = Number(argv[++i])
        if (!Number.isInteger(value) || value < 1 || value > 1000) {
          throw new Error('--limit 은 1~1000 사이 정수여야 한다 (서울시 API 1회 상한 1000).')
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

    const result = await fetchSeoulEvents({ apiKey, start: 1, end: options.limit })
    rows = result.rows
    total = result.total

    if (options.saveRaw) {
      mkdirSync(dirname(options.saveRaw), { recursive: true })
      writeFileSync(options.saveRaw, JSON.stringify(result.raw, null, 2))
      console.log(`원본 저장: ${options.saveRaw}`)
    }
    console.log(`가져옴 ${rows.length}행 (전체 ${total}행)`)
  }

  const normalized = rows.map(normalize)
  const usable = normalized.filter((event) => isUsable(event, today))

  console.log(`발행 후보 가능 ${usable.length}건 / 제외 ${normalized.length - usable.length}건`)
  console.log(`누락 필드: ${summarize(normalized)}`)

  if (options.dryRun) {
    console.log('\n--dry-run: DB에 쓰지 않는다. 상위 10건만 미리 본다.\n')
    for (const event of usable.slice(0, 10)) {
      const period = `${event.startDate?.toISOString().slice(0, 10)} ~ ${event.endDate?.toISOString().slice(0, 10)}`
      console.log(`  ${event.externalTitle}`)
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
