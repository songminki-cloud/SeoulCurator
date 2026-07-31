import type { Locale } from './locale'

/**
 * UI 고정 문구. 콘텐츠 번역(translations 테이블)과 구분한다.
 * 이쪽은 배포 시 고정이고, 저쪽은 발행 시 생성된다.
 */
const STRINGS = {
  siteName: {
    ko: '오늘 어디 가지?',
    en: 'Where to Today?',
    ja: '今日どこ行く？',
    zh: '今天去哪儿？',
  },
  siteRegion: { ko: '서울', en: 'Seoul', ja: 'ソウル', zh: '首尔' },
  tagline: {
    ko: '오늘 갈 만한 곳을, 근거와 함께.',
    en: 'Places worth going today — with the evidence.',
    ja: '今日行く価値のある場所を、根拠とともに。',
    zh: '今天值得去的地方，附上依据。',
  },
  todaysPicks: {
    ko: '오늘의 추천',
    en: "Today's Picks",
    ja: '今日のおすすめ',
    zh: '今日推荐',
  },
  endingSoon: { ko: '곧 끝나요', en: 'Ending Soon', ja: 'まもなく終了', zh: '即将结束' },
  whyToday: { ko: '왜 오늘인가', en: 'Why Today', ja: 'なぜ今日か', zh: '为什么是今天' },
  keyFacts: { ko: '기본 정보', en: 'Key Facts', ja: '基本情報', zh: '基本信息' },
  evidence: { ko: '근거', en: 'Evidence', ja: '根拠', zh: '依据' },
  openNavigation: { ko: '길찾기', en: 'Directions', ja: '経路', zh: '导航' },
  officialSite: { ko: '공식 사이트', en: 'Official site', ja: '公式サイト', zh: '官方网站' },
  save: { ko: '저장', en: 'Save', ja: '保存', zh: '保存' },
  saved: { ko: '저장됨', en: 'Saved', ja: '保存済み', zh: '已保存' },
  savedTitle: { ko: '저장한 곳', en: 'Saved', ja: '保存した場所', zh: '收藏' },
  search: { ko: '찾아보기', en: 'Search', ja: 'さがす', zh: '查找' },
  free: { ko: '무료', en: 'Free', ja: '無料', zh: '免费' },
  reservationRequired: {
    ko: '예약 필요',
    en: 'Reservation required',
    ja: '予約が必要',
    zh: '需要预约',
  },
  period: { ko: '기간', en: 'Dates', ja: '期間', zh: '日期' },
  place: { ko: '장소', en: 'Where', ja: '場所', zh: '地点' },
  price: { ko: '가격', en: 'Price', ja: '料金', zh: '价格' },
  ended: { ko: '종료됨', en: 'Ended', ja: '終了', zh: '已结束' },
  nothingToday: {
    ko: '오늘은 아직 추천이 없어요.',
    en: 'Nothing published yet today.',
    ja: '今日はまだおすすめがありません。',
    zh: '今天还没有推荐。',
  },
  nothingSaved: {
    ko: '아직 저장한 곳이 없어요.',
    en: 'Nothing saved yet.',
    ja: 'まだ保存した場所がありません。',
    zh: '还没有收藏。',
  },
  savedLocalNote: {
    ko: '저장은 이 브라우저에만 남아요. 계정은 없어요.',
    en: 'Saved items live in this browser only. No account needed.',
    ja: '保存はこのブラウザだけに残ります。アカウントは不要です。',
    zh: '收藏只保存在此浏览器中，无需账号。',
  },
  notFound: {
    ko: '찾는 페이지가 없어요.',
    en: 'That page does not exist.',
    ja: 'お探しのページはありません。',
    zh: '找不到该页面。',
  },
  backHome: { ko: '처음으로', en: 'Back home', ja: 'ホームへ', zh: '返回首页' },
  language: { ko: '언어', en: 'Language', ja: '言語', zh: '语言' },
  skipToContent: {
    ko: '본문으로 건너뛰기',
    en: 'Skip to content',
    ja: '本文へスキップ',
    zh: '跳到正文',
  },
} as const

export type StringKey = keyof typeof STRINGS

export function t(locale: Locale, key: StringKey): string {
  return STRINGS[key][locale]
}
