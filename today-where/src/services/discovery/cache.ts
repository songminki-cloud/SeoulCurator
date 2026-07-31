import { unstable_cache } from 'next/cache'
import { discoverByRss, type RssResult } from './rss'

/**
 * 발견 결과를 캐시한다.
 *
 * RSS는 쿼터가 없으므로 캐시가 비용 방어용이 아니다. 어드민을 열 때마다 열두 개
 * 피드를 읽으면 느리기 때문이고, 뉴스가 분 단위로 바뀌지도 않는다.
 */
const ONE_HOUR = 3600

export const cachedDiscover = unstable_cache(
  async (): Promise<RssResult> => discoverByRss(),
  ['discovery-rss'],
  { revalidate: ONE_HOUR, tags: ['discovery'] },
)
