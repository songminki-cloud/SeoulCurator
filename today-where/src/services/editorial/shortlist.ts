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

export type ShortlistBucket = 'ending_today' | 'ending_soon' | 'ending_later' | 'just_started'

export type ShortlistCandidate = {
  experienceId: string
  venueKey: string
  category: string
  district: string | null
  /** 종료까지 남은 날. 오늘 끝나면 0. */
  endsInDays: number
  /** 시작한 지 며칠. 오늘 시작했으면 0. */
  startedDaysAgo: number
}

/**
 * 왜 오늘인가의 종류.
 *
 * 어디에도 들지 않으면 규칙이 할 말이 없다는 뜻이다. null을 돌려주고 후보에서 뺀다.
 * 억지로 이유를 붙이는 것보다 아무 말도 안 하는 게 낫다 (EDITORIAL_VOICE.md §5).
 */
export function classifyBucket(candidate: ShortlistCandidate): ShortlistBucket | null {
  const { endsInDays, startedDaysAgo } = candidate
  if (endsInDays < 0) return null
  if (endsInDays === 0) return 'ending_today'
  if (endsInDays <= 7) return 'ending_soon'
  if (startedDaysAgo <= 1) return 'just_started'
  if (endsInDays <= 14) return 'ending_later'
  return null
}

/**
 * 칸 배분.
 *
 * 마감 임박에 무게를 두되 전부를 주지는 않는다. 마감만 모아 놓으면 매일 같은 문장이
 * 반복되고("오늘이 마지막 날이에요"), 그러면 이유가 아니라 배경음이 된다.
 */
const QUOTA: Record<ShortlistBucket, number> = {
  ending_today: 10,
  ending_soon: 10,
  just_started: 5,
  ending_later: 5,
}

const BUCKET_ORDER: ShortlistBucket[] = [
  'ending_today',
  'ending_soon',
  'just_started',
  'ending_later',
]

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

  // 각 칸 안에서는 마감이 급한 것부터.
  for (const list of buckets.values()) {
    list.sort((a, b) => a.endsInDays - b.endsInDays)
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
