-- today-where — PostgreSQL schema v1.0
--
-- DATABASE_SPEC_v1.0.md을 대체한다. 그 문서에 없던 필드를 채웠다:
--   - experiences.start_date / end_date        (기간 한정 경험의 핵심. 없으면 "왜 오늘"을 계산할 수 없다)
--   - 이미지 / 공식링크 / 태그                  (JSON_SCHEMA_PACK에는 있고 DB 스펙에는 없었다)
--   - editorial_proposals                      (recommendations.editorial_version이 참조할 대상이 없었다)
--   - context_snapshots.generated_at/timezone  (JSON_SCHEMA_PACK required였는데 누락)
--   - recommendations.why_today                (API 응답의 핵심 필드였는데 누락)
--   - interaction_events                       (Decision Rate를 측정할 곳이 없었다)
--   - outbox                                   (EVENT_SPEC의 Outbox 패턴)
--   - translations                             (영/일/중 지원. 컬럼 대신 테이블로)
--
-- 규칙 (ENGINEERING_STANDARDS.md):
--   - 테이블명 snake_case 복수형
--   - 외래키 필수
--   - 이력은 삭제하지 않는다 (soft delete / append-only)
--   - 마이그레이션은 forward-only

CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";    -- 검색 (ADR-009)

-- ============================================================
-- 열거형
-- ============================================================

-- 'workshop'과 'other'는 서울 문화행사 실데이터를 보고 추가했다.
-- 교육/체험이 전체의 큰 몫이고, '기타'로 오는 행이 적지 않다. 이걸 전시로 뭉개면
-- 화면에 틀린 분류가 표시된다 — 지어낸 사실과 다르지 않다.
CREATE TYPE experience_category AS ENUM (
  'popup', 'exhibition', 'performance', 'festival', 'market', 'seasonal', 'place',
  'workshop', 'other'
);

-- 사실 객체의 생애주기. 편집 판정과는 별개다.
CREATE TYPE experience_status AS ENUM (
  'draft', 'verified', 'rejected', 'ended', 'archived'
);

-- 편집 판정 상태. DECISIONS.md D-7에서 어휘를 통일했다.
CREATE TYPE editorial_status AS ENUM (
  'candidate', 'approved', 'hold', 'rejected', 'archived'
);

CREATE TYPE verification_state AS ENUM (
  'unverified', 'verified', 'conflicting', 'expired'
);

-- EVIDENCE_MODEL.md의 Truth Engine 4단계
CREATE TYPE truth_level AS ENUM (
  'verified_fact', 'aggregated_evidence', 'editorial_inference'
  -- level 4 (unsupported guess)는 저장 자체를 금지하므로 값이 없다
);

-- ADR-005의 change types
CREATE TYPE ledger_change_type AS ENUM (
  'CREATED', 'VERIFIED', 'UPDATED', 'EXPIRED', 'SUPERSEDED', 'ARCHIVED'
);

CREATE TYPE qa_state AS ENUM ('PASS', 'WARNING', 'FAIL');

-- ADR-007이 정의한 성공 행동. 예약은 MVP 제외 (DECISIONS.md D-10).
CREATE TYPE interaction_action AS ENUM (
  'view', 'open_navigation', 'open_official', 'save', 'unsave'
);

-- 지원 언어. 한국어가 원본이고 나머지는 translations 테이블에 둔다 (DECISIONS.md D-13).
CREATE TYPE locale AS ENUM ('ko', 'en', 'ja', 'zh');

CREATE TYPE translation_source AS ENUM ('official', 'machine', 'human');

CREATE TYPE tag_axis AS ENUM (
  'category', 'companion', 'mood', 'condition', 'duration', 'weather', 'area'
);

-- ============================================================
-- 장소
-- ============================================================

CREATE TABLE venues (
  venue_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ko         text NOT NULL,
  address_ko      text NOT NULL,
  lat             double precision NOT NULL,
  lng             double precision NOT NULL,
  district        text,                      -- 자치구. tag_axis 'area'와 대응
  neighborhood    text,
  google_place_id text,
  kakao_place_id  text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT venues_lat_range CHECK (lat BETWEEN -90 AND 90),
  CONSTRAINT venues_lng_range CHECK (lng BETWEEN -180 AND 180)
);

-- Nearby는 그래프 없이 거리 계산으로 한다 (DECISIONS.md D-8).
-- 반경 질의는 bounding box로 후보를 좁힌 뒤 haversine으로 거른다.
CREATE INDEX venues_coords_idx   ON venues (lat, lng);
CREATE INDEX venues_district_idx ON venues (district);

-- ============================================================
-- 경험 (사실만 담는다. 추천 문구는 담지 않는다 — ARCHITECTURE.md)
-- ============================================================

CREATE TABLE experiences (
  experience_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            text NOT NULL UNIQUE,      -- URL 경로
  title_ko        text NOT NULL,
  category        experience_category NOT NULL,
  venue_id        uuid NOT NULL REFERENCES venues(venue_id),
  description_ko  text,

  -- 기간. DATABASE_SPEC_v1.0.md에 없던 핵심 필드.
  -- UI_UX의 Ending Soon, ADR-006의 "마지막 주말", Context Engine의 종료 임박이 모두 여기 의존한다.
  start_date      date,
  end_date        date,
  is_permanent    boolean NOT NULL DEFAULT false,

  opening_hours   jsonb,                     -- 요일별 구조. 휴무일 포함
  price_min       integer,                   -- KRW. NULL = 미확인
  price_max       integer,
  is_free         boolean,
  reservation_required boolean,

  status          experience_status NOT NULL DEFAULT 'draft',
  version         integer NOT NULL DEFAULT 1,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  -- 상설이 아니면 기간이 있어야 한다. 기간 한정 제품의 최소 보장.
  CONSTRAINT experiences_period_required
    CHECK (is_permanent OR (start_date IS NOT NULL AND end_date IS NOT NULL)),
  CONSTRAINT experiences_period_order
    CHECK (start_date IS NULL OR end_date IS NULL OR start_date <= end_date),
  CONSTRAINT experiences_price_order
    CHECK (price_min IS NULL OR price_max IS NULL OR price_min <= price_max)
);

CREATE INDEX experiences_category_status_idx ON experiences (category, status);
CREATE INDEX experiences_venue_idx           ON experiences (venue_id);
CREATE INDEX experiences_end_date_idx        ON experiences (end_date)
  WHERE status = 'verified' AND is_permanent = false;   -- Ending Soon 질의
CREATE INDEX experiences_title_trgm_idx      ON experiences USING gin (title_ko gin_trgm_ops);

CREATE TABLE experience_images (
  image_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id uuid NOT NULL REFERENCES experiences(experience_id) ON DELETE CASCADE,
  url           text NOT NULL,
  alt_ko        text,
  is_hero       boolean NOT NULL DEFAULT false,
  sort_order    integer NOT NULL DEFAULT 0,
  source_id     uuid,                        -- 출처. FK는 sources 정의 후 추가
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX experience_images_exp_idx ON experience_images (experience_id, sort_order);

CREATE TABLE experience_links (
  link_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id uuid NOT NULL REFERENCES experiences(experience_id) ON DELETE CASCADE,
  link_type     text NOT NULL,               -- official | reservation | map | ticket
  url           text NOT NULL,
  label_ko      text,
  last_checked_at timestamptz,               -- QA의 broken link 점검용
  is_broken     boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX experience_links_exp_idx ON experience_links (experience_id);

-- ============================================================
-- 태그 (DECISIONS.md §4)
-- ============================================================

CREATE TABLE tags (
  tag_id    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  axis      tag_axis NOT NULL,
  code      text NOT NULL,
  label_ko  text NOT NULL,
  UNIQUE (axis, code)
);

CREATE TABLE experience_tags (
  experience_id uuid NOT NULL REFERENCES experiences(experience_id) ON DELETE CASCADE,
  tag_id        uuid NOT NULL REFERENCES tags(tag_id),
  -- 태그는 근거가 아니다. AI 추론이므로 truth level 3 이하로 고정한다.
  assigned_by   text NOT NULL,               -- worker id 또는 editor id
  confidence    smallint,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (experience_id, tag_id)
);
CREATE INDEX experience_tags_tag_idx ON experience_tags (tag_id);

-- ============================================================
-- 번역 (DECISIONS.md D-13)
-- 한국어가 원본이다. 나머지 언어는 전부 여기 있다.
-- 언어를 추가해도 컬럼이 늘지 않는다.
-- ============================================================

CREATE TABLE translations (
  entity_type text NOT NULL,               -- experience | venue | recommendation
                                           -- | editorial_proposal | tag | experience_image
                                           -- | experience_link
  entity_id   uuid NOT NULL,
  field       text NOT NULL,               -- title | description | why_today | ...
  locale      locale NOT NULL,
  value       text NOT NULL,
  source      translation_source NOT NULL,
  -- 기계 번역은 사람 검수 전까지 reviewed_by가 비어 있다.
  -- 화면 노출은 막지 않되 어드민에서 미검수 목록을 볼 수 있어야 한다.
  reviewed_by text,
  reviewed_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (entity_type, entity_id, field, locale),
  -- 한국어는 본체 테이블에 있다. 여기 들어오면 정본이 둘이 된다.
  CONSTRAINT translations_not_korean CHECK (locale <> 'ko')
);
CREATE INDEX translations_entity_idx ON translations (entity_type, entity_id, locale);
CREATE INDEX translations_unreviewed_idx ON translations (locale, created_at)
  WHERE source = 'machine' AND reviewed_by IS NULL;

-- ============================================================
-- 소스와 근거
-- ============================================================

CREATE TABLE sources (
  source_id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider               text NOT NULL,      -- SOURCES.md의 제공자명
  url                    text,
  -- EVIDENCE_MODEL.md 신뢰 계층 1~8. 낮은 값이 높은 신뢰.
  trust_level            smallint NOT NULL,
  collection_method      text NOT NULL,      -- api | crawl | manual
  refresh_interval_hours integer,
  last_verified_at       timestamptz,
  created_at             timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sources_trust_range CHECK (trust_level BETWEEN 1 AND 8)
);
CREATE INDEX sources_provider_idx ON sources (provider);

ALTER TABLE experience_images
  ADD CONSTRAINT experience_images_source_fk
  FOREIGN KEY (source_id) REFERENCES sources(source_id);

-- 근거는 주장 하나만 담는다 (EVIDENCE_MODEL.md).
CREATE TABLE evidence (
  evidence_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id      uuid NOT NULL REFERENCES experiences(experience_id),
  claim              text NOT NULL,          -- "8월 31일 종료"
  claim_type         text NOT NULL,          -- end_date | opening_hours | price | ...
  claim_value        jsonb,                  -- 기계 판독용 정규화 값
  source_id          uuid NOT NULL REFERENCES sources(source_id),
  truth_level        truth_level NOT NULL,
  confidence         smallint NOT NULL,
  verification_state verification_state NOT NULL DEFAULT 'unverified',
  conflict_group     uuid,                   -- 상충하는 주장끼리 같은 값을 갖는다
  collected_at       timestamptz NOT NULL DEFAULT now(),
  expires_at         timestamptz,
  reviewer           text,
  version            integer NOT NULL DEFAULT 1,
  superseded_by      uuid REFERENCES evidence(evidence_id),
  CONSTRAINT evidence_confidence_range CHECK (confidence BETWEEN 0 AND 100)
);
CREATE INDEX evidence_experience_idx ON evidence (experience_id);
CREATE INDEX evidence_expires_idx    ON evidence (expires_at)
  WHERE superseded_by IS NULL;
CREATE INDEX evidence_conflict_idx   ON evidence (conflict_group)
  WHERE conflict_group IS NOT NULL;

-- ADR-005: append-only. UPDATE/DELETE는 트리거로 차단한다.
CREATE TABLE evidence_ledger (
  ledger_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id      uuid NOT NULL REFERENCES evidence(evidence_id),
  version          integer NOT NULL,
  previous_version integer,
  change_type      ledger_change_type NOT NULL,
  actor            text NOT NULL,            -- worker id | editor id | 'system'
  reason           text NOT NULL,            -- ADR-005: 모든 변경은 사유를 남긴다
  confidence       smallint,
  source_reference uuid REFERENCES sources(source_id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (evidence_id, version)
);
CREATE INDEX evidence_ledger_evidence_idx ON evidence_ledger (evidence_id, version DESC);
CREATE INDEX evidence_ledger_created_idx  ON evidence_ledger (created_at);

CREATE OR REPLACE FUNCTION reject_ledger_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'evidence_ledger is append-only (ADR-005)';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER evidence_ledger_immutable
  BEFORE UPDATE OR DELETE ON evidence_ledger
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_mutation();

-- ============================================================
-- 편집 판정
-- DATABASE_SPEC_v1.0.md에 테이블이 없어 recommendations.editorial_version이
-- 가리킬 대상이 없었다. 여기서 정의한다.
-- ============================================================

CREATE TABLE editorial_proposals (
  proposal_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id uuid NOT NULL REFERENCES experiences(experience_id),
  -- 카드용 1문장 / 상세용 2-3문장 (EDITORIAL_VOICE.md §2)
  -- 후보 단계에서는 비어 있을 수 있다. 규칙이 만들 수 있는 문장은 마감·시작에서
  -- 나오는 것뿐이고, 마감이 한참 남은 기획전은 규칙이 할 말이 없다. 그래도 후보에는
  -- 올려야 한다 — 안 그러면 좋은 전시가 큐에 아예 오르지 못한다.
  why_today_ko        text,
  why_today_detail_ko text,
  audience      text,
  rationale     text NOT NULL,               -- 설명가능성 (PRINCIPLES.md 원칙 7)
  quality_score smallint,
  status        editorial_status NOT NULL DEFAULT 'candidate',
  editor        text,                        -- NULL이면 자동 판정 (DECISIONS.md D-6)
  decided_at    timestamptz,
  version       integer NOT NULL DEFAULT 1,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT editorial_quality_range CHECK (quality_score BETWEEN 0 AND 100),
  -- 승인된 것은 반드시 문구가 있다. 근거 없이 지어내는 대신 사람이 쓴다.
  CONSTRAINT editorial_approved_needs_why
    CHECK (status <> 'approved' OR (why_today_ko IS NOT NULL AND btrim(why_today_ko) <> ''))
);
CREATE INDEX editorial_proposals_status_idx ON editorial_proposals (status, created_at DESC);
CREATE INDEX editorial_proposals_exp_idx    ON editorial_proposals (experience_id);

-- 제안이 참조한 근거. 근거 없는 제안은 발행될 수 없다.
CREATE TABLE proposal_evidence (
  proposal_id uuid NOT NULL REFERENCES editorial_proposals(proposal_id) ON DELETE CASCADE,
  evidence_id uuid NOT NULL REFERENCES evidence(evidence_id),
  PRIMARY KEY (proposal_id, evidence_id)
);

-- ============================================================
-- 컨텍스트 (ADR-006: 사실을 바꾸지 않는다. 스냅샷은 불변)
-- ============================================================

CREATE TABLE context_snapshots (
  snapshot_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_at       timestamptz NOT NULL DEFAULT now(),
  snapshot_date      date NOT NULL,
  timezone           text NOT NULL DEFAULT 'Asia/Seoul',
  day_of_week        smallint NOT NULL,
  season             text NOT NULL,
  is_holiday         boolean NOT NULL DEFAULT false,
  holiday_name       text,
  weather_code       text,
  temperature_c      numeric(4,1),
  precipitation_prob smallint,
  CONSTRAINT context_dow_range  CHECK (day_of_week BETWEEN 0 AND 6),
  CONSTRAINT context_prob_range CHECK (precipitation_prob IS NULL
                                       OR precipitation_prob BETWEEN 0 AND 100)
);
CREATE INDEX context_snapshots_date_idx ON context_snapshots (snapshot_date DESC);

-- ============================================================
-- 추천 (파생물. ADR-004)
-- 배치가 기록하고 API는 읽기만 한다 (DECISIONS.md D-5).
-- ============================================================

CREATE TABLE recommendations (
  recommendation_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id       uuid NOT NULL REFERENCES experiences(experience_id),
  proposal_id         uuid NOT NULL REFERENCES editorial_proposals(proposal_id),
  context_snapshot_id uuid NOT NULL REFERENCES context_snapshots(snapshot_id),
  -- API 응답의 핵심 필드. DATABASE_SPEC_v1.0.md에 없었다.
  -- 발행 시점의 문구를 고정 보존한다 — 나중에 재생성해도 과거 추천이 재현 가능해야 한다.
  why_today_ko        text NOT NULL,
  why_today_detail_ko text,
  rank                smallint NOT NULL,
  published_at        timestamptz NOT NULL DEFAULT now(),
  expires_at          timestamptz NOT NULL,
  UNIQUE (context_snapshot_id, experience_id)
);
CREATE INDEX recommendations_live_idx ON recommendations (expires_at, rank);
CREATE INDEX recommendations_exp_idx  ON recommendations (experience_id);

-- 추천이 실제로 사용한 근거. 설명가능성의 근간.
CREATE TABLE recommendation_evidence (
  recommendation_id uuid NOT NULL REFERENCES recommendations(recommendation_id) ON DELETE CASCADE,
  evidence_id       uuid NOT NULL REFERENCES evidence(evidence_id),
  PRIMARY KEY (recommendation_id, evidence_id)
);

-- ============================================================
-- QA
-- ============================================================

CREATE TABLE qa_reports (
  report_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL,                 -- experience | proposal | recommendation
  target_id   uuid NOT NULL,
  state       qa_state NOT NULL,
  checks      jsonb NOT NULL,                -- 항목별 통과 여부와 사유
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX qa_reports_target_idx ON qa_reports (target_type, target_id, created_at DESC);
CREATE INDEX qa_reports_state_idx  ON qa_reports (state, created_at DESC)
  WHERE state <> 'PASS';

-- ============================================================
-- Outbox (EVENT_SPEC.md)
-- 브로커는 나중에 붙인다. 이벤트 기록은 지금부터 남긴다 (ADR-008).
-- ============================================================

CREATE TABLE outbox (
  outbox_id      bigserial PRIMARY KEY,
  event_type     text NOT NULL,              -- ExperienceCreated | EvidenceVerified | ...
  event_version  smallint NOT NULL DEFAULT 1,
  aggregate_id   uuid NOT NULL,
  correlation_id uuid,
  payload        jsonb NOT NULL,
  occurred_at    timestamptz NOT NULL DEFAULT now(),
  published_at   timestamptz,
  attempts       smallint NOT NULL DEFAULT 0,
  last_error     text
);
CREATE INDEX outbox_unpublished_idx ON outbox (occurred_at)
  WHERE published_at IS NULL;

-- ============================================================
-- 계측 (ADR-007의 Decision Rate)
-- 계정 없음. 익명 기기 ID만 남긴다 (ADR-010).
-- ============================================================

CREATE TABLE interaction_events (
  event_id          bigserial PRIMARY KEY,
  anon_device_id    text NOT NULL,           -- 클라이언트 생성 난수. 개인정보 아님
  session_id        text NOT NULL,
  action            interaction_action NOT NULL,
  recommendation_id uuid REFERENCES recommendations(recommendation_id),
  experience_id     uuid REFERENCES experiences(experience_id),
  surface           text,                    -- home | detail | search | saved
  occurred_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX interaction_events_session_idx ON interaction_events (session_id, occurred_at);
CREATE INDEX interaction_events_action_idx  ON interaction_events (action, occurred_at DESC);

-- Decision Rate = 성공 행동 세션 / 추천 조회 세션 (DECISIONS.md D-10)
CREATE VIEW decision_rate_daily AS
SELECT
  date_trunc('day', occurred_at AT TIME ZONE 'Asia/Seoul') AS day,
  count(DISTINCT session_id) FILTER (WHERE action = 'view') AS viewing_sessions,
  count(DISTINCT session_id) FILTER (
    WHERE action IN ('open_navigation', 'open_official', 'save')
  ) AS deciding_sessions
FROM interaction_events
GROUP BY 1;

-- ============================================================
-- 운영자 (편집자·관리자만. 일반 사용자 계정 없음 — ADR-010)
-- ============================================================

CREATE TABLE operators (
  operator_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE,
  display_name  text NOT NULL,
  role          text NOT NULL,               -- editor | admin
  password_hash text NOT NULL,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT operators_role_valid CHECK (role IN ('editor', 'admin'))
);
