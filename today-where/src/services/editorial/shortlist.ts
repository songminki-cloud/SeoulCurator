/**
 * 승인 대기 목록을 좁힌다 (DECISIONS.md D-15).
 *
 * 실수집에서 오늘 진행 중인 항목이 242건 나왔다. 1인 운영으로 매일 242건을 훑는
 * 것은 지속 불가능하다 (`D-14`). 그렇다고 규칙이 대신 골라줄 수도 없다 — 데이터에
 * 유명도 신호가 없어서 구립도서관 북큐레이션과 시립미술관 기획전이 같은 무게로
 * 올라온다 (`OPEN_QUESTIONS.md` Q8).
 *
 * 그래서 규칙은 **좋은 것을 고르지 않고, 골고루 남긴다.** 유명도는 사람이 판단한다.
 *
 * 이 파일은 DB를 모른다. 순수 함수라 테스트가 쉽고, 나중에 AI Editor가 들어와도
 * 선정 기준을 여기만 보면 된다.
 */

export type ShortlistBucket = 'ongoing' | 'ending_today' | 'ending_soon' | 'just_started'

export type ShortlistCandidate = {
  experienceId: string
  venueKey: string
  category: string
  district: string | null
  /** 종료까지 남은 날. 오늘 끝나면 0. */
  endsInDays: number
  /** 시작한 지 며칠. 오늘 시작했으면 0. */
  startedDaysAgo: number
  /** 전체 기간(일). 순위의 대리 지표로 쓴다 — 아래 주석 참조. */
  durationDays: number
}

/**
 * 어느 칸에 넣을까.
 *
 * 오늘 진행 중이면 전부 후보다. 마감이 한참 남았다고 빼지 않는다 — 처음엔 그렇게
 * 했고, 그 결과 **기간이 긴 좋은 전시가 큐에 아예 오르지 못했다.**
 */
export function classifyBucket(candidate: ShortlistCandidate): ShortlistBucket | null {
  const { endsInDays, startedDaysAgo } = candidate
  if (endsInDays < 0) return null
  if (startedDaysAgo < 0) return null
  if (endsInDays === 0) return 'ending_today'
  if (endsInDays <= 7) return 'ending_soon'
  if (startedDaysAgo <= 1) return 'just_started'
  return 'ongoing'
}

/**
 * 칸 배분.
 *
 * **마감 임박을 최우선에 두지 않는다.** 처음엔 30자리 중 20을 마감에 줬는데, 그건
 * 역선택이었다. 좋은 기획전은 대개 기간이 길고 하루짜리 프로그램은 대개 작다.
 * 마감 임박 순 정렬은 사실상 "짧은 행사 우선"이고, 그래서 도서관 월간 프로그램이
 * 목록 상단을 차지했다.
 *
 * 마감은 이유 중 하나일 뿐이다. 목록의 주력은 **오늘 볼 수 있는 것**이다.
 */
const QUOTA: Record<ShortlistBucket, number> = {
  ongoing: 14,
  ending_today: 5,
  ending_soon: 6,
  just_started: 5,
}

const BUCKET_ORDER: ShortlistBucket[] = ['ongoing', 'ending_today', 'ending_soon', 'just_started']

/**
 * 기간으로 매기는 순위 벌점. 낮을수록 위로 온다.
 *
 * 처음엔 "기간이 길수록 위로"였다. **틀렸다.** 그렇게 하니 연중 운영 프로그램과
 * 상설 설치물이 목록을 채웠다 — 서울거리공연 연간 일정, 청년문화패스 모집 공고,
 * 2099년까지 하는 상설전시.
 *
 * 실제로 찾는 것은 **명확한 시작과 끝이 있는 기획**이다. 전시·공연의 전형적인
 * 회기는 2주에서 4개월 사이고, 그보다 짧으면 소규모 단발 프로그램, 길면 상시 운영에
 * 가깝다. 그 구간을 벗어난 만큼 뒤로 민다.
 *
 * 짧은 쪽보다 긴 쪽을 약하게 미는 이유: 3주짜리 전시가 8개월짜리 상설보다 이 제품에
 * 맞지만, 5개월 대형 기획전은 여전히 좋은 후보다. 밀되 버리지는 않는다.
 */
const IDEAL_RUN = { min: 14, max: 120 } as const

export function runPenalty(durationDays: number): number {
  if (durationDays < IDEAL_RUN.min) return (IDEAL_RUN.min - durationDays) * 4
  if (durationDays > IDEAL_RUN.max) return (durationDays - IDEAL_RUN.max) * 0.5
  return 0
}

export type ShortlistOptions = {
  limit?: number
  /** 한 분류가 목록을 먹지 않게 한다. 실데이터에서 workshop이 39%였다. */
  maxPerCategory?: number
  /** 한 자치구에 몰리면 "오늘 어디 가지"의 답이 되지 못한다. */
  maxPerDistrict?: number
}

export function selectShortlist(
  candidates: ShortlistCandidate[],
  options: ShortlistOptions = {},
): ShortlistCandidate[] {
  const limit = options.limit ?? 30
  const maxPerCategory = options.maxPerCategory ?? Math.ceil(limit / 3)
  const maxPerDistrict = options.maxPerDistrict ?? Math.ceil(limit / 5)

  const buckets = new Map<ShortlistBucket, ShortlistCandidate[]>()
  for (const bucket of BUCKET_ORDER) buckets.set(bucket, [])

  for (const candidate of candidates) {
    const bucket = classifyBucket(candidate)
    if (bucket) buckets.get(bucket)?.push(candidate)
  }

  // 각 칸 안에서는 **기획전다운 기간**을 위로 둔다.
  for (const list of buckets.values()) {
    list.sort((a, b) => runPenalty(a.durationDays) - runPenalty(b.durationDays) || a.endsInDays - b.endsInDays)
  }

  const selected: ShortlistCandidate[] = []
  const usedVenues = new Set<string>()
  const perCategory = new Map<string, number>()
  const perDistrict = new Map<string, number>()
  const taken = new Map<ShortlistBucket, number>()
  const cursor = new Map<ShortlistBucket, number>()

  function canTake(candidate: ShortlistCandidate): boolean {
    if (usedVenues.has(candidate.venueKey)) return false
    if ((perCategory.get(candidate.category) ?? 0) >= maxPerCategory) return false
    if (candidate.district && (perDistrict.get(candidate.district) ?? 0) >= maxPerDistrict) {
      return false
    }
    return true
  }

  function take(candidate: ShortlistCandidate, bucket: ShortlistBucket): void {
    selected.push(candidate)
    usedVenues.add(candidate.venueKey)
    perCategory.set(candidate.category, (perCategory.get(candidate.category) ?? 0) + 1)
    if (candidate.district) {
      perDistrict.set(candidate.district, (perDistrict.get(candidate.district) ?? 0) + 1)
    }
    taken.set(bucket, (taken.get(bucket) ?? 0) + 1)
  }

  // 칸을 돌아가며 하나씩. 한 칸을 다 채우고 넘어가면 앞 칸이 목록을 독점한다.
  let progressed = true
  while (selected.length < limit && progressed) {
    progressed = false

    for (const bucket of BUCKET_ORDER) {
      if (selected.length >= limit) break
      if ((taken.get(bucket) ?? 0) >= QUOTA[bucket]) continue

      const list = buckets.get(bucket) ?? []
      let index = cursor.get(bucket) ?? 0

      while (index < list.length) {
        const candidate = list[index]
        index += 1
        if (candidate && canTake(candidate)) {
          take(candidate, bucket)
          progressed = true
          break
        }
      }
      cursor.set(bucket, index)
    }
  }

  // 칸 배분을 다 쓰고도 자리가 남으면 남은 후보로 채운다. 제약은 그대로 지킨다.
  if (selected.length < limit) {
    for (const bucket of BUCKET_ORDER) {
      const list = buckets.get(bucket) ?? []
      for (const candidate of list) {
        if (selected.length >= limit) break
        if (selected.includes(candidate)) continue
        if (canTake(candidate)) take(candidate, bucket)
      }
    }
  }

  return selected
}
