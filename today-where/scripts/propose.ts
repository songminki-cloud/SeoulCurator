/**
 * 승인 후보 생성.
 *
 * ```bash
 * npm run propose
 * ```
 *
 * 이미 적재된 데이터에서 오늘의 후보 30건을 고른다 (`DECISIONS.md` D-15).
 * 수집을 다시 하지 않는다 — `npm run collect` 와 분리해 둔 이유다.
 *
 * 만든 후보는 `status='candidate'`다. 승인은 `/admin`에서 사람이 한다 (`D-6`).
 */
try {
  process.loadEnvFile('.env')
} catch {
  // .env가 없으면 셸 환경변수를 쓴다.
}

async function main() {
  // .env를 읽은 뒤에 불러온다. 정적 import는 호이스팅되어 PrismaClient가
  // DATABASE_URL 없이 먼저 만들어진다.
  const { buildRuleProposals, saveRuleProposals } = await import(
    '../src/services/editorial/rules'
  )

  const proposals = await buildRuleProposals()
  const withSentence = proposals.filter((proposal) => proposal.whyToday).length

  const saved = await saveRuleProposals(proposals)

  console.log(`후보 ${proposals.length}건 중 ${saved}건 신규 생성 (status=candidate)`)
  console.log(`  규칙이 문구를 만든 것: ${withSentence}건`)
  console.log(`  직접 써야 하는 것:     ${proposals.length - withSentence}건`)
  console.log('\n/admin 에서 승인하세요. 승인 전까지는 화면에 나가지 않습니다.')
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
