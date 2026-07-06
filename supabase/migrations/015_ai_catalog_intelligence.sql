-- ============================================================
-- Migration: 015 — AI Catalog Intelligence
-- Description: Database foundation for the AI-powered catalog
--              research and repair subsystem.
--
--   ai_research_runs  — complete CrewAI/provider executions
--   ai_repair_proposals — proposed catalog changes pending approval
--   ai_field_verifications — field-level verification records
--   ai_jobs (extensions) — crew_version, research_run_id,
--                          items_verified, items_changed, items_skipped
--
-- Author: System
-- Date: 2026-06-26
-- Depends on:
--   001  (uuid-ossp, pgcrypto)
--   005  (create_audit_log trigger function)
--   006  (is_admin() SECURITY DEFINER)
--   010  (products confidence columns)
--   013  (supabase_realtime publication)
-- ============================================================


-- ────────────────────────────────────────────────────────────
-- SECTION 1 — Create ai_jobs table
-- ────────────────────────────────────────────────────────────
-- The table is defined here for the first time (no prior migration
-- created it). aiJobService.ts documented the intended schema in
-- comments; this migration formalises it.
-- All subsequent extensions to this table (Section 4) use
-- ADD COLUMN IF NOT EXISTS for idempotency.
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ai_jobs (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),

  type             TEXT          NOT NULL
    CHECK (type IN (
      'product_repair',
      'catalog_scan',
      'image_fetch',
      'spec_extract',
      'category_validate',
      'embedding_sync'
    )),

  status           TEXT          NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),

  -- Target is a product UUID, a category name, or the literal 'all'.
  target           TEXT          NOT NULL,

  -- Overall job progress (0–100). Updated by reportProgress() in the worker.
  progress         INTEGER       NOT NULL DEFAULT 0
    CHECK (progress BETWEEN 0 AND 100),

  items_processed  INTEGER       NOT NULL DEFAULT 0,
  items_total      INTEGER       NOT NULL DEFAULT 0,

  -- Originating surface: 'manual' | 'scheduler' | 'webhook' | 'ai'
  source           TEXT          NOT NULL DEFAULT 'manual',

  -- On completed jobs: repurposed for structured result notes (pipe-joined changes[]).
  -- On failed jobs: the error message.
  error            TEXT,

  started_at       TIMESTAMPTZ,
  completed_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- updated_at trigger (reuses the function from migration 008)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trg_ai_jobs_updated_at'
      AND event_object_table = 'ai_jobs'
  ) THEN
    CREATE TRIGGER trg_ai_jobs_updated_at
      BEFORE UPDATE ON ai_jobs
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  END IF;
END $$;


-- ────────────────────────────────────────────────────────────
-- SECTION 2 — ai_research_runs
-- ────────────────────────────────────────────────────────────
-- Stores one row per complete provider execution (one CrewAI run,
-- one MockResearchProvider call, etc.) for a single product.
--
-- Design notes:
--   • result_data JSONB holds the full ProductResearchResult so the
--     complete output is preserved even if downstream tables are only
--     partially populated (e.g. a repair proposal was rejected).
--   • evidence_graph JSONB is reserved for the EvidenceGraph structure
--     that CrewAI will produce: a directed graph of sources, claims,
--     and confidence propagation. Stored as flexible JSONB so the graph
--     schema can evolve without additional migrations.
--   • raw_response TEXT holds the unprocessed API response for debugging
--     and provider-version auditing. Nullable — mock provider omits it.
--   • provider, crew_version, and model are three distinct concepts
--     that must not be collapsed into a single field:
--       provider      — the orchestration framework (e.g. "CrewAI", "mock")
--       crew_version  — the crew workflow definition version (e.g. "3.2")
--       model         — the underlying LLM called by the crew (e.g. "GPT-5.5")
--     Keeping them separate enables independent versioning and A/B analysis
--     (e.g. same crew_version, different model).
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ai_research_runs (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Source references
  product_id       UUID          NOT NULL REFERENCES products(id)  ON DELETE CASCADE,
  job_id           UUID          REFERENCES ai_jobs(id)            ON DELETE SET NULL,

  -- Provider identity — three independent fields, each versionable separately.
  -- provider:     orchestration framework  e.g. 'CrewAI' | 'mock' | 'openai-browse'
  -- crew_version: crew workflow definition  e.g. '3.2'
  -- model:        underlying LLM called     e.g. 'GPT-5.5' | 'claude-sonnet-4-6'
  provider         TEXT          NOT NULL DEFAULT 'mock',
  crew_version     TEXT          NOT NULL DEFAULT '0.0.0',
  model            TEXT,

  -- Full ProductResearchResult as returned by researchProvider.researchProduct().
  -- Schema mirrors src/services/researchProvider.ts :: ProductResearchResult.
  result_data      JSONB         NOT NULL DEFAULT '{}',
  -- { sourceUrl, sourceDomain, description, images[], specs{}, features[],
  --   confidence{image,spec,description,source,feature}, warnings[], reviewRequired }

  -- EvidenceGraph: reserved for CrewAI's structured evidence chain.
  -- { nodes: [{id,type,label,url}], edges: [{from,to,relation,confidence}] }
  evidence_graph   JSONB         NOT NULL DEFAULT '{}',

  -- Unprocessed API response payload (for debugging / provider auditing).
  -- Nullable because mock and lightweight providers may not produce one.
  raw_response     TEXT,

  -- Aggregated confidence dimensions lifted from result_data.confidence
  -- for fast filtering/sorting without JSONB extraction in queries.
  confidence_image       NUMERIC(5,2) DEFAULT 0 CHECK (confidence_image       BETWEEN 0 AND 100),
  confidence_spec        NUMERIC(5,2) DEFAULT 0 CHECK (confidence_spec        BETWEEN 0 AND 100),
  confidence_description NUMERIC(5,2) DEFAULT 0 CHECK (confidence_description BETWEEN 0 AND 100),
  confidence_source      NUMERIC(5,2) DEFAULT 0 CHECK (confidence_source      BETWEEN 0 AND 100),
  confidence_feature     NUMERIC(5,2) DEFAULT 0 CHECK (confidence_feature     BETWEEN 0 AND 100),
  confidence_overall     NUMERIC(5,2) DEFAULT 0 CHECK (confidence_overall     BETWEEN 0 AND 100),

  -- Denormalised flag — copied from result_data.reviewRequired for fast querying.
  review_required  BOOLEAN       NOT NULL DEFAULT FALSE,

  -- Warnings array serialised for fast text search (also present in result_data).
  warnings         JSONB         NOT NULL DEFAULT '[]',

  -- Execution metrics — both nullable; mock and free providers omit them.
  -- execution_time_ms: wall-clock milliseconds from dispatch to result.
  --   Used for performance analytics and SLA monitoring.
  -- provider_cost: monetary cost charged by the LLM/API provider in USD.
  --   Used for cost tracking and future budget dashboards.
  execution_time_ms INTEGER,
  provider_cost     NUMERIC(10,4),

  -- Lifecycle
  executed_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
  -- No updated_at: research run rows are immutable once written.
);


-- ────────────────────────────────────────────────────────────
-- SECTION 3 — ai_repair_proposals
-- ────────────────────────────────────────────────────────────
-- Stores one row per proposed catalog change produced by a research run.
-- A single run typically produces multiple proposals (one per field changed).
--
-- Design notes:
--   • field_name is the database column or sub-key being changed:
--     'description', 'image_url', 'product_images', 'product_specs',
--     'product_features', 'source_url', etc.
--   • previous_value / proposed_value are JSONB so arrays (images,
--     features) and objects (specs) are stored natively without
--     repeated serialization. Scalar strings are stored as JSON strings.
--   • evidence JSONB links back to specific nodes in the EvidenceGraph
--     and carries the chain of reasoning that produced this proposal.
--   • risk_level drives the default approval workflow:
--       low    → auto-approve if overall_confidence >= 85
--       medium → requires one admin review
--       high   → requires two admin reviews or super_admin
--   • status tracks the approval lifecycle through to application.
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ai_repair_proposals (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Source references
  research_run_id  UUID          NOT NULL REFERENCES ai_research_runs(id) ON DELETE CASCADE,
  product_id       UUID          NOT NULL REFERENCES products(id)          ON DELETE CASCADE,
  job_id           UUID          REFERENCES ai_jobs(id)                    ON DELETE SET NULL,

  -- Which catalog field this proposal targets
  field_name       TEXT          NOT NULL,
  -- e.g. 'description' | 'image_url' | 'product_images' | 'product_specs'
  --      'product_features' | 'source_url' | 'source_domain' | 'category'

  -- Snapshot of the current value before any change is applied.
  -- NULL when the field was empty/missing before this proposal.
  -- Stored as JSONB: scalars as JSON strings, arrays/objects natively.
  previous_value   JSONB,

  -- The proposed new value. JSONB handles all catalog field types
  -- (string, array of image URLs, specs object, features array).
  proposed_value   JSONB         NOT NULL,

  -- Confidence in this specific proposal (may differ from run-level confidence).
  confidence       NUMERIC(5,2)  NOT NULL DEFAULT 0
    CHECK (confidence BETWEEN 0 AND 100),

  -- Structured evidence chain from the EvidenceGraph supporting this proposal.
  -- { sources: [url], reasoning: string, node_ids: [uuid] }
  evidence         JSONB         NOT NULL DEFAULT '{}',

  -- Risk classification driving the approval workflow.
  risk_level       TEXT          NOT NULL DEFAULT 'medium'
    CHECK (risk_level IN ('low', 'medium', 'high')),

  -- Approval lifecycle
  status           TEXT          NOT NULL DEFAULT 'pending'
    CHECK (status IN (
      'pending',     -- awaiting review
      'approved',    -- approved, not yet applied
      'applied',     -- written to the product catalog
      'rejected',    -- rejected by reviewer
      'superseded'   -- a newer proposal for the same field replaced this one
    )),

  reviewed_by      UUID          REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at      TIMESTAMPTZ,
  reviewer_notes   TEXT,

  applied_at       TIMESTAMPTZ,

  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trg_ai_repair_proposals_updated_at'
      AND event_object_table = 'ai_repair_proposals'
  ) THEN
    CREATE TRIGGER trg_ai_repair_proposals_updated_at
      BEFORE UPDATE ON ai_repair_proposals
      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  END IF;
END $$;


-- ────────────────────────────────────────────────────────────
-- SECTION 4 — ai_field_verifications
-- ────────────────────────────────────────────────────────────
-- Stores the result of verifying a single field value against
-- external evidence. One row per (product, field, research_run) triple.
--
-- Design notes:
--   • Verification is distinct from repair: it answers "is the current
--     value correct?" rather than "what should the value be?".
--   • verified_value is a snapshot of the value AT the time of
--     verification. If the product is subsequently repaired, this row
--     remains as historical evidence.
--   • supporting_sources JSONB is an array of URLs/IDs from the
--     EvidenceGraph that confirmed (or contradicted) the field value.
--   • verification_status is separate from the product's
--     verification_status: this is per-field, not per-product.
-- ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ai_field_verifications (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Source references
  research_run_id  UUID          NOT NULL REFERENCES ai_research_runs(id) ON DELETE CASCADE,
  product_id       UUID          NOT NULL REFERENCES products(id)          ON DELETE CASCADE,
  job_id           UUID          REFERENCES ai_jobs(id)                    ON DELETE SET NULL,

  -- Which field was verified
  field_name       TEXT          NOT NULL,

  -- Snapshot of the field value at verification time
  verified_value   TEXT,

  -- Verification score for this specific field (0–100)
  verification_score NUMERIC(5,2) NOT NULL DEFAULT 0
    CHECK (verification_score BETWEEN 0 AND 100),

  -- Evidence from the EvidenceGraph supporting or contradicting the value.
  -- { confirmed: bool, reasoning: string, contradictions: [string] }
  evidence         JSONB         NOT NULL DEFAULT '{}',

  -- URLs and source IDs from the EvidenceGraph that were consulted.
  -- Array of { url: string, domain: string, confidence: number }
  supporting_sources JSONB       NOT NULL DEFAULT '[]',

  -- Field-level verification outcome
  verification_status TEXT       NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN (
      'unverified',    -- not yet assessed
      'verified',      -- confirmed correct against external sources
      'contradicted',  -- external source disagrees with current value
      'inconclusive'   -- evidence insufficient to confirm or deny
    )),

  verified_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
  -- No updated_at: field verification rows are immutable once written.
);


-- ────────────────────────────────────────────────────────────
-- SECTION 5 — Extend ai_jobs (additive only)
-- ────────────────────────────────────────────────────────────
-- Adds columns required by the AI intelligence subsystem.
-- All use ADD COLUMN IF NOT EXISTS for full idempotency.
-- No existing columns, constraints, or CHECK clauses are modified.
-- ────────────────────────────────────────────────────────────

-- Provider version string at time of job execution.
-- Enables post-hoc analysis of which runs used which provider version.
ALTER TABLE ai_jobs
  ADD COLUMN IF NOT EXISTS crew_version TEXT;

-- FK to the primary research run produced by this job.
-- NULL until the job completes and a run is persisted.
-- Uses ON DELETE SET NULL: dropping a research run does not cascade to jobs.
ALTER TABLE ai_jobs
  ADD COLUMN IF NOT EXISTS research_run_id UUID
    REFERENCES ai_research_runs(id) ON DELETE SET NULL;

-- Outcome counters written by the worker on completion.
ALTER TABLE ai_jobs
  ADD COLUMN IF NOT EXISTS items_verified INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS items_changed  INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS items_skipped  INTEGER NOT NULL DEFAULT 0;


-- ────────────────────────────────────────────────────────────
-- SECTION 6 — Indexes
-- ────────────────────────────────────────────────────────────

-- ai_jobs ─────────────────────────────────────────────────────
-- Fast job queue queries (worker polling for pending jobs)
CREATE INDEX IF NOT EXISTS idx_ai_jobs_status_created
  ON ai_jobs (status, created_at DESC);

-- Per-product job history
CREATE INDEX IF NOT EXISTS idx_ai_jobs_target
  ON ai_jobs (target, created_at DESC);

-- Research run lookup from job
CREATE INDEX IF NOT EXISTS idx_ai_jobs_research_run
  ON ai_jobs (research_run_id)
  WHERE research_run_id IS NOT NULL;

-- ai_research_runs ────────────────────────────────────────────
-- Primary lookup: all runs for a product (timeline)
CREATE INDEX IF NOT EXISTS idx_ai_research_runs_product
  ON ai_research_runs (product_id, executed_at DESC);

-- Job → runs (used when displaying job detail)
CREATE INDEX IF NOT EXISTS idx_ai_research_runs_job
  ON ai_research_runs (job_id)
  WHERE job_id IS NOT NULL;

-- Provider analytics: compare output quality across providers, crew versions, and models
CREATE INDEX IF NOT EXISTS idx_ai_research_runs_provider
  ON ai_research_runs (provider, crew_version, executed_at DESC);

-- Confidence filtering: find high/low-confidence runs for dashboard
CREATE INDEX IF NOT EXISTS idx_ai_research_runs_confidence
  ON ai_research_runs (confidence_overall DESC);

-- Review queue: all runs that require human review
CREATE INDEX IF NOT EXISTS idx_ai_research_runs_review
  ON ai_research_runs (review_required, executed_at DESC)
  WHERE review_required = TRUE;

-- ai_repair_proposals ─────────────────────────────────────────
-- Primary admin workflow: pending proposals awaiting review
CREATE INDEX IF NOT EXISTS idx_ai_repair_proposals_status
  ON ai_repair_proposals (status, created_at DESC);

-- Per-product proposals (all fields)
CREATE INDEX IF NOT EXISTS idx_ai_repair_proposals_product
  ON ai_repair_proposals (product_id, created_at DESC);

-- Per-run proposals (used when displaying research run detail)
CREATE INDEX IF NOT EXISTS idx_ai_repair_proposals_run
  ON ai_repair_proposals (research_run_id);

-- Field-level filtering: find all pending description proposals, etc.
CREATE INDEX IF NOT EXISTS idx_ai_repair_proposals_field_status
  ON ai_repair_proposals (field_name, status, created_at DESC);

-- Risk queue: high-risk proposals needing expedited review
CREATE INDEX IF NOT EXISTS idx_ai_repair_proposals_risk
  ON ai_repair_proposals (risk_level, status, created_at DESC)
  WHERE status = 'pending';

-- Reviewer lookup (audit: what has admin X approved?)
CREATE INDEX IF NOT EXISTS idx_ai_repair_proposals_reviewer
  ON ai_repair_proposals (reviewed_by, reviewed_at DESC)
  WHERE reviewed_by IS NOT NULL;

-- ai_field_verifications ──────────────────────────────────────
-- Per-product verification history
CREATE INDEX IF NOT EXISTS idx_ai_field_verifications_product
  ON ai_field_verifications (product_id, verified_at DESC);

-- Per-run verifications (used when displaying research run detail)
CREATE INDEX IF NOT EXISTS idx_ai_field_verifications_run
  ON ai_field_verifications (research_run_id);

-- Field + status filtering: find all contradicted descriptions
CREATE INDEX IF NOT EXISTS idx_ai_field_verifications_field_status
  ON ai_field_verifications (field_name, verification_status, verified_at DESC);

-- Contradiction queue: fields where evidence contradicts current value
CREATE INDEX IF NOT EXISTS idx_ai_field_verifications_contradicted
  ON ai_field_verifications (product_id, field_name, verified_at DESC)
  WHERE verification_status = 'contradicted';


-- ────────────────────────────────────────────────────────────
-- SECTION 7 — RLS
-- ────────────────────────────────────────────────────────────
-- All admin policies use is_admin() SECURITY DEFINER (migration 006).
-- This is the established pattern that avoids the recursive
-- SELECT FROM user_profiles that caused 42P17 errors.
-- No customer-visible data exists in these tables — customers cannot
-- read research runs, proposals, or verifications.
-- ────────────────────────────────────────────────────────────

-- ai_jobs ─────────────────────────────────────────────────────
ALTER TABLE ai_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_jobs_select_admin ON ai_jobs;
CREATE POLICY ai_jobs_select_admin ON ai_jobs
  FOR SELECT USING (is_admin());

DROP POLICY IF EXISTS ai_jobs_insert_admin ON ai_jobs;
CREATE POLICY ai_jobs_insert_admin ON ai_jobs
  FOR INSERT WITH CHECK (is_admin());

DROP POLICY IF EXISTS ai_jobs_update_admin ON ai_jobs;
CREATE POLICY ai_jobs_update_admin ON ai_jobs
  FOR UPDATE USING (is_admin());

-- ai_research_runs ────────────────────────────────────────────
ALTER TABLE ai_research_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_research_runs_select_admin ON ai_research_runs;
CREATE POLICY ai_research_runs_select_admin ON ai_research_runs
  FOR SELECT USING (is_admin());

DROP POLICY IF EXISTS ai_research_runs_insert_admin ON ai_research_runs;
CREATE POLICY ai_research_runs_insert_admin ON ai_research_runs
  FOR INSERT WITH CHECK (is_admin());

-- Research runs are immutable after creation — no UPDATE policy.

-- ai_repair_proposals ─────────────────────────────────────────
ALTER TABLE ai_repair_proposals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_repair_proposals_select_admin ON ai_repair_proposals;
CREATE POLICY ai_repair_proposals_select_admin ON ai_repair_proposals
  FOR SELECT USING (is_admin());

DROP POLICY IF EXISTS ai_repair_proposals_insert_admin ON ai_repair_proposals;
CREATE POLICY ai_repair_proposals_insert_admin ON ai_repair_proposals
  FOR INSERT WITH CHECK (is_admin());

-- Admins may update proposals (approve, reject, mark applied).
DROP POLICY IF EXISTS ai_repair_proposals_update_admin ON ai_repair_proposals;
CREATE POLICY ai_repair_proposals_update_admin ON ai_repair_proposals
  FOR UPDATE USING (is_admin());

-- ai_field_verifications ──────────────────────────────────────
ALTER TABLE ai_field_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_field_verifications_select_admin ON ai_field_verifications;
CREATE POLICY ai_field_verifications_select_admin ON ai_field_verifications
  FOR SELECT USING (is_admin());

DROP POLICY IF EXISTS ai_field_verifications_insert_admin ON ai_field_verifications;
CREATE POLICY ai_field_verifications_insert_admin ON ai_field_verifications
  FOR INSERT WITH CHECK (is_admin());

-- Field verifications are immutable after creation — no UPDATE policy.


-- ────────────────────────────────────────────────────────────
-- SECTION 8 — Audit triggers
-- ────────────────────────────────────────────────────────────
-- create_audit_log() from migration 005 is generic and handles
-- all tables. Wrapping in DO $$ makes each block idempotent.
--
-- ai_research_runs and ai_field_verifications are append-only
-- (no UPDATE policy), so only INSERT and DELETE are audited.
-- ai_repair_proposals does allow UPDATEs (approval workflow)
-- and is audited fully.
-- ────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_audit_ai_jobs'
      AND event_object_table = 'ai_jobs'
  ) THEN
    CREATE TRIGGER trigger_audit_ai_jobs
      AFTER INSERT OR UPDATE OR DELETE ON ai_jobs
      FOR EACH ROW EXECUTE FUNCTION create_audit_log();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_audit_ai_research_runs'
      AND event_object_table = 'ai_research_runs'
  ) THEN
    CREATE TRIGGER trigger_audit_ai_research_runs
      AFTER INSERT OR DELETE ON ai_research_runs
      FOR EACH ROW EXECUTE FUNCTION create_audit_log();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_audit_ai_repair_proposals'
      AND event_object_table = 'ai_repair_proposals'
  ) THEN
    CREATE TRIGGER trigger_audit_ai_repair_proposals
      AFTER INSERT OR UPDATE OR DELETE ON ai_repair_proposals
      FOR EACH ROW EXECUTE FUNCTION create_audit_log();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'trigger_audit_ai_field_verifications'
      AND event_object_table = 'ai_field_verifications'
  ) THEN
    CREATE TRIGGER trigger_audit_ai_field_verifications
      AFTER INSERT OR DELETE ON ai_field_verifications
      FOR EACH ROW EXECUTE FUNCTION create_audit_log();
  END IF;
END $$;


-- ────────────────────────────────────────────────────────────
-- SECTION 9 — Realtime publication
-- ────────────────────────────────────────────────────────────
-- ai_jobs: the AI Operations → Jobs tab subscribes to live updates.
-- ai_repair_proposals: the proposal review UI needs live approval status.
-- ai_research_runs and ai_field_verifications are append-only reference
-- data — realtime is less critical and can be added later.
-- Exception handlers make each block idempotent on re-run.
-- ────────────────────────────────────────────────────────────

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE ai_jobs;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE ai_repair_proposals;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;


-- ────────────────────────────────────────────────────────────
-- SECTION 10 — Verification
-- ────────────────────────────────────────────────────────────

DO $$
DECLARE
  tbl TEXT;
  col_count INT;
BEGIN
  -- Tables exist
  FOREACH tbl IN ARRAY ARRAY['ai_jobs', 'ai_research_runs', 'ai_repair_proposals', 'ai_field_verifications']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      RAISE EXCEPTION 'Table % was not created', tbl;
    END IF;
  END LOOP;

  -- ai_jobs extension columns
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'ai_jobs'
    AND column_name IN ('crew_version', 'research_run_id', 'items_verified', 'items_changed', 'items_skipped');
  IF col_count < 5 THEN
    RAISE EXCEPTION 'ai_jobs is missing extension columns (found %/5)', col_count;
  END IF;

  -- ai_research_runs confidence columns
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'ai_research_runs'
    AND column_name IN (
      'confidence_image', 'confidence_spec', 'confidence_description',
      'confidence_source', 'confidence_feature', 'confidence_overall'
    );
  IF col_count < 6 THEN
    RAISE EXCEPTION 'ai_research_runs is missing confidence columns (found %/6)', col_count;
  END IF;

  RAISE NOTICE 'Migration 015 complete: AI Catalog Intelligence subsystem installed';
END $$;
