-- 서울 문화행사 실데이터(19,491행) 확인 후 추가.
--
-- CODENAME에 '교육/체험'과 '기타'가 실제로 많이 온다. 기존 매핑은 이 둘을 조용히
-- 'exhibition'으로 떨어뜨렸고, 그 결과 448건 중 298건이 전시로 잡혔다. 화면에
-- 표시되는 분류가 틀리는 것은 지어낸 사실과 다르지 않다 (PRINCIPLES.md).
--
-- forward-only. ENUM 값 추가는 되돌리지 않는다 (ENGINEERING_STANDARDS.md).

ALTER TYPE experience_category ADD VALUE IF NOT EXISTS 'workshop';
ALTER TYPE experience_category ADD VALUE IF NOT EXISTS 'other';
