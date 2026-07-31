import { unstable_cache } from 'next/cache'
import { discover, type DiscoveryResult } from './google'

/**
 * 발견 결과를 캐시한다.
 *
 * 구글 Custom Search 무료 구간은 하루 100쿼리이고 한 바퀴가 9쿼리다. 캐시가 없으면
 * 어드민을 열 때마다 부르게 되고, 새로고침 열 번이면 하루치가 사라진다.
 *
 * 6시간이면 하루 최대 4바퀴(36쿼리)다. 팝업 소식이 시간 단위로 바뀌지도 않는다.
 */
const SIX_HOURS = 6 * 3600

export const cachedDiscover = unstable_cache(
  async (): Promise<DiscoveryResult> => discover(),
  ['discovery-google'],
  { revalidate: SIX_HOURS, tags: ['discovery'] },
)
