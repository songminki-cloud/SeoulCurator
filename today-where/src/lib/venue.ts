/**
 * 같은 건물인지 묶어보는 열쇠.
 *
 * 서울시 데이터의 `PLACE`에는 층과 호실이 섞여 온다:
 *
 *   마포구립서강도서관 4층 어린이자료실 내 해봄
 *   마포구립서강도서관
 *   서울시립 북서울미술관 스튜디오 1
 *
 * 이걸 그대로 두면 한 건물이 목록을 여러 자리 차지한다. 같은 건물 목록은 추천이
 * 아니라 시간표다.
 *
 * **이 값은 화면에 나가지 않는다.** 다양성 계산에만 쓴다. 장소 이름은 원문 그대로
 * 저장하고 표시한다 — 여기서 자른 이름을 사실로 쓰면 그건 지어낸 주소가 된다.
 *
 * 어림짐작이므로 틀릴 수 있다. 틀렸을 때의 대가는 "같은 건물 둘이 목록에 남는다"
 * 정도이고, 반대로 과하게 자르면 다른 건물이 하나로 뭉쳐 후보가 사라진다. 그래서
 * **자를지 말지 애매하면 자르지 않는 쪽**으로 만들었다.
 */

/** 층·호실을 가리키는 토큰. 공백으로 시작해야 하므로 '세종체임버홀'은 잘리지 않는다. */
const ROOM_MARKER =
  /\s(?:지하\s*\d*층|[Bb]\d+|\d+층|\d+관|별관|본관|신관|라운지|로비|워크숍룸|워크샵룸|교육실|자료실|열람실|세미나실|다목적실|강의실|공연장|전시실|기획전시실|전시장|대극장|소극장|중극장|야외무대|어울림광장|스튜디오|갤러리)/

/**
 * 복합시설 별칭.
 *
 * DDP는 실데이터에서 어울림광장·팔거리·라운지·이간수문 전시장으로 흩어져 30자리 중
 * 네 자리를 차지했다. 표기가 다를 뿐 같은 곳이다.
 *
 * 목록을 길게 만들지 않는다. 한 곳이 목록을 여러 자리 먹는 게 눈에 보일 때만 추가한다.
 */
const ALIASES: Array<[RegExp, string]> = [[/^(?:DDP|동대문디자인플라자)(?:\s|$)/i, "DDP"]]

/** 그 자체로 건물이 특정되는 이름의 끝말. */
const BUILDING_SUFFIX =
  /(?:아트센터|문화센터|문화회관|시민회관|아트홀|회관|도서관|미술관|박물관|과학관|기념관|예술의전당|아트스페이스)$/

export function venueGroupKey(name: string): string {
  // 괄호 안은 주소나 부연이다. 묶는 데 방해만 된다.
  // 쉼표 뒤는 같은 시설의 다른 공간 나열이다 ("DDP 어울림광장, 팔거리").
  const withoutParens = name
    .replace(/[([（【][^)\]）】]*[)\]）】]?/g, ' ')
    .split(',')[0]!
    .replace(/\s+/g, ' ')
    .trim()

  const match = ROOM_MARKER.exec(withoutParens)
  let cut = match ? withoutParens.slice(0, match.index).trim() : withoutParens

  // 층·호실 목록에 없는 고유 공연장 이름이 붙는 경우가 있다 ("마포아트센터 플레이맥").
  // 첫 토큰만으로 건물이 특정되면 거기서 끊는다.
  const head = cut.split(' ')[0]
  if (head && head !== cut && BUILDING_SUFFIX.test(head)) cut = head

  for (const [pattern, canonical] of ALIASES) {
    if (pattern.test(cut)) return canonical
  }

  // 너무 짧게 잘렸으면 자르지 않은 것으로 본다. 서로 다른 건물이 뭉치는 게 더 나쁘다.
  if (cut.length < 3) return withoutParens || name
  return cut
}
