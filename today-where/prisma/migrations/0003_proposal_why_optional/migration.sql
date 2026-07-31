-- 승인 대기 후보는 문구가 없을 수 있다.
--
-- 규칙이 만들 수 있는 문장은 마감·시작에서 나오는 것뿐이다. 오늘 진행 중이지만
-- 마감이 한참 남은 기획전은 규칙이 할 말이 없다. 그렇다고 후보에서 빼면
-- **좋은 전시가 큐에 아예 오르지 못한다** — 실제로 그러고 있었다.
--
-- 그래서 문구 없는 후보를 허용하되, 승인된 것은 반드시 문구를 갖도록 강제한다.
-- 근거 없이 이유를 지어내는 대신 사람이 쓴다.

ALTER TABLE editorial_proposals ALTER COLUMN why_today_ko DROP NOT NULL;

ALTER TABLE editorial_proposals
  ADD CONSTRAINT editorial_approved_needs_why
  CHECK (status <> 'approved' OR (why_today_ko IS NOT NULL AND btrim(why_today_ko) <> ''));
