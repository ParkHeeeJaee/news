-- ============================================================
-- Supabase DDL 스크립트
-- 파일: supabase_ddl.sql
-- 설명: 연예 뉴스 낚시성 필터링 결과를 캐시하는 테이블
-- 실행 위치: Supabase 대시보드 → SQL Editor
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. news_filters 테이블 생성
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.news_filters (
  -- 기사 고유 URL의 SHA-256 해시값 (64자리 16진수) → 기본키
  link_hash      TEXT         PRIMARY KEY,

  -- LLM 판별 전 원본 기사 제목
  original_title TEXT         NOT NULL,

  -- LLM이 교정한 팩트 기반 새 제목 (낚시성 없을 경우 원본 제목과 동일)
  new_title      TEXT,

  -- 낚시성 여부: true = 낚시성 기사, false = 정상 기사
  is_clickbait   BOOLEAN      NOT NULL DEFAULT FALSE,

  -- 낚시성 판별 구체 사유 (정상 기사면 빈 문자열)
  reason         TEXT,

  -- 레코드 최초 저장 시각 (UTC 기준 타임스탬프)
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- 2. 인덱스 설정
-- ──────────────────────────────────────────────────────────

-- link_hash 명시적 인덱스
-- (PRIMARY KEY 선언 시 자동 생성되나, 문서화 및 명시적 관리 목적으로 추가)
CREATE INDEX IF NOT EXISTS idx_news_filters_link_hash
  ON public.news_filters (link_hash);

-- 최신 기사 조회 최적화: created_at 역순 인덱스
-- (SELECT ... ORDER BY created_at DESC 쿼리 성능 향상)
CREATE INDEX IF NOT EXISTS idx_news_filters_created_at
  ON public.news_filters (created_at DESC);

-- 낚시성 기사 필터링 최적화: is_clickbait 인덱스
-- (SELECT ... WHERE is_clickbait = true 쿼리 성능 향상)
CREATE INDEX IF NOT EXISTS idx_news_filters_is_clickbait
  ON public.news_filters (is_clickbait);

-- ──────────────────────────────────────────────────────────
-- 3. Row Level Security (RLS) 설정
-- ──────────────────────────────────────────────────────────

-- RLS 활성화 (외부 노출 방지)
ALTER TABLE public.news_filters ENABLE ROW LEVEL SECURITY;

-- 서비스 롤(service_role)에게만 전체 CRUD 권한 부여
-- API Route는 SUPABASE_SERVICE_ROLE_KEY를 사용하므로 이 정책을 통해 접근
CREATE POLICY "service_role_full_access"
  ON public.news_filters
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ──────────────────────────────────────────────────────────
-- 4. 테이블 코멘트 (옵션)
-- ──────────────────────────────────────────────────────────
COMMENT ON TABLE  public.news_filters              IS '연예 뉴스 낚시성 판별 결과 캐시 테이블';
COMMENT ON COLUMN public.news_filters.link_hash    IS '기사 URL의 SHA-256 해시 (64자리), 중복 LLM 호출 방지용 캐시 키';
COMMENT ON COLUMN public.news_filters.original_title IS '원본 RSS 기사 제목';
COMMENT ON COLUMN public.news_filters.new_title    IS 'LLM이 팩트 기반으로 교정한 새 제목';
COMMENT ON COLUMN public.news_filters.is_clickbait IS '낚시성 여부 (true: 낚시성, false: 정상)';
COMMENT ON COLUMN public.news_filters.reason       IS '낚시성 판별 사유 한 문장';
COMMENT ON COLUMN public.news_filters.created_at   IS '최초 저장 시각 (UTC)';
