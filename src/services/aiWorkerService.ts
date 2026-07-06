/**
 * aiWorkerService — AI job execution engine.
 *
 * Responsibilities:
 *   1. Load a job record from ai_jobs by ID.
 *   2. Mark it as running and record started_at.
 *   3. Dispatch to the appropriate typed handler.
 *   4. Write the structured result back to ai_jobs (status, progress,
 *      items_processed, completed_at / error).
 *   5. Append a matching row to order_events (for audit) — deferred;
 *      the contract is in place.
 *
 * Execution contract (stable, framework-agnostic):
 *   - Every handler receives a JobContext and must return a JobResult.
 *   - The shape of JobResult is the public API. Replace the mock bodies
 *     with real AI/LLM calls without changing any other file.
 *   - No handler may write to the database directly — all DB writes go
 *     through the finalise helpers at the bottom of this file so the
 *     progress/status lifecycle is centralised.
 *
 * Current state:
 *   All handlers are MOCKED. They simulate plausible processing delays
 *   and return result objects that match the real contract so the UI,
 *   the database schema, and the surrounding application can all be
 *   developed against stable types before a real AI backend exists.
 */

import { supabase } from '../lib/supabase';
import type { AIJob, JobType } from './aiJobService';
import { researchProvider, type ProductResearchResult } from './researchProvider';

// ─── Execution contract ───────────────────────────────────────────────────────

/**
 * Context passed to every handler. Contains the full job row plus
 * a progress reporter so handlers can emit intermediate progress
 * without knowing how it will be persisted.
 */
export interface JobContext {
  job: AIJob;
  /** Call this to emit a progress update (0–100) while the handler runs. */
  reportProgress: (pct: number, itemsProcessed?: number) => Promise<void>;
}

/**
 * Structured result returned by every handler.
 *
 * This is the stable contract. When real AI replaces the mock handlers,
 * this type and its consumers must remain unchanged.
 */
export interface JobResult {
  /** Whether the job completed without a fatal error. */
  success: boolean;

  /**
   * Overall confidence in the result (0–100).
   * Aggregated from per-item confidence scores inside the handler.
   */
  confidence: number;

  /**
   * Human-readable summary of what changed. Stored in ai_jobs.error
   * (repurposed for result notes on completed jobs) and surfaced in
   * the AI Operations → Jobs timeline.
   */
  changes: string[];

  /**
   * External URLs, Supabase row IDs, or API references the handler
   * consulted. Enables audit trails and retry decisions.
   */
  sources: string[];

  /**
   * Non-fatal anomalies the caller should know about.
   * Examples: "3 images were rejected due to 404", "spec confidence < 60 for 2 items".
   */
  warnings: string[];

  /**
   * Whether any output should be held in a review queue before being
   * applied to the live catalog. True triggers verification_status = 'needs_review'.
   */
  reviewRequired: boolean;

  /** Optional: how many catalog items were touched. */
  itemsProcessed?: number;
  itemsTotal?:     number;
}

/**
 * The shape every handler must satisfy. Registering a new job type
 * means implementing this function and adding it to HANDLER_MAP.
 */
type JobHandler = (ctx: JobContext) => Promise<JobResult>;

// ─── Mock utilities ───────────────────────────────────────────────────────────

/**
 * Simulate async work. In production this is replaced by real I/O.
 * Accepts a progress reporter so the mock can emit realistic ticks.
 */
async function simulateWork(
  steps: number,
  msPerStep: number,
  report: (pct: number, done: number) => Promise<void>,
): Promise<void> {
  for (let i = 1; i <= steps; i++) {
    await new Promise<void>(r => setTimeout(r, msPerStep));
    await report(Math.round((i / steps) * 100), i);
  }
}

// ─── Handlers ─────────────────────────────────────────────────────────────────
// One function per JobType. Mock bodies only — replace with real logic.

/**
 * product_repair
 *
 * Delegates research to the active ResearchProvider. The provider is the
 * single integration point — swapping it for a real AI agent requires no
 * changes here or anywhere else in the application.
 *
 * Flow:
 *   1. Resolve the list of product IDs to repair (single ID or "all").
 *   2. For each product, call researchProvider.researchProduct().
 *   3. Aggregate provider results into a single JobResult.
 *
 * The handler does NOT apply data to the products table — that step is
 * handled by the Batch Repair import path (applyRepairItem in
 * BatchRepairWorkflow.tsx) which validates and writes using the same
 * schema contract. This separation keeps the worker stateless with
 * respect to catalog mutations.
 */
async function handleProductRepair(ctx: JobContext): Promise<JobResult> {
  const { job } = ctx;

  // ── Resolve product list ──────────────────────────────────────────────────
  // target is either a single product UUID or the literal string "all".
  // When "all": fetch pending/needs_review products from the DB.
  let productRows: { id: string; name: string; brand: string | null; category: string | null }[] = [];

  if (job.target === 'all') {
    const { data } = await supabase
      .from('products')
      .select('id, name, brand, category')
      .in('verification_status', ['unverified', 'needs_review', 'rejected'])
      .order('overall_confidence', { ascending: true })
      .limit(50);
    productRows = (data ?? []) as typeof productRows;
  } else {
    // Single product UUID
    const { data } = await supabase
      .from('products')
      .select('id, name, brand, category')
      .eq('id', job.target)
      .single();
    if (data) productRows = [data as (typeof productRows)[number]];
  }

  if (productRows.length === 0) {
    return {
      success:        false,
      confidence:     0,
      changes:        [],
      sources:        [],
      warnings:       [`No products found for target '${job.target}'`],
      reviewRequired: false,
      itemsProcessed: 0,
      itemsTotal:     0,
    };
  }

  // ── Research each product via the active provider ─────────────────────────
  const total    = productRows.length;
  const allResults: ProductResearchResult[] = [];
  const changes:    string[] = [];
  const warnings:   string[] = [];
  const sources:    Set<string> = new Set();

  for (let i = 0; i < productRows.length; i++) {
    const product = productRows[i];

    const research = await researchProvider.researchProduct({
      productId: product.id,
      name:      product.name,
      brand:     product.brand,
      category:  product.category,
    });

    allResults.push(research);

    // Accumulate changes
    const specsCount    = Object.keys(research.specs).length;
    const imagesCount   = research.images.length;
    const featuresCount = research.features.length;
    changes.push(
      `${product.name}: ${specsCount} specs, ${imagesCount} images, ` +
      `${featuresCount} features via ${researchProvider.name}`,
    );

    // Accumulate sources
    if (research.sourceUrl) sources.add(research.sourceUrl);

    // Accumulate warnings
    warnings.push(...research.warnings.map(w => `[${product.name}] ${w}`));

    await ctx.reportProgress(Math.round(((i + 1) / total) * 100), i + 1);
  }

  // ── Aggregate confidence across all researched products ───────────────────
  const avgConfidence = allResults.length > 0
    ? Math.round(
        allResults.reduce((sum, r) => {
          const c = r.confidence;
          return sum + (c.image * 0.25 + c.spec * 0.25 + c.description * 0.20 + c.source * 0.15 + c.feature * 0.15);
        }, 0) / allResults.length,
      )
    : 0;

  const anyReviewRequired = allResults.some(r => r.reviewRequired);

  return {
    success:        true,
    confidence:     avgConfidence,
    changes,
    sources:        Array.from(sources),
    warnings,
    reviewRequired: anyReviewRequired,
    itemsProcessed: total,
    itemsTotal:     total,
  };
}

/**
 * catalog_scan
 * Simulates a full-catalog pass that identifies products with data
 * quality issues below a confidence threshold.
 */
async function handleCatalogScan(ctx: JobContext): Promise<JobResult> {
  const total = 48;
  await simulateWork(6, 150, async (pct, done) => {
    await ctx.reportProgress(pct, done * 8);
  });

  return {
    success:        true,
    confidence:     92,
    changes:        [
      '48 products scanned',
      '12 products below verified threshold (< 85)',
      '4 products flagged: duplicate image URL detected',
      '3 products flagged: category mismatch (Keyboards — missing actuation force spec)',
    ],
    sources:        [],
    warnings:       ['4 products share the same primary image URL'],
    reviewRequired: false,
    itemsProcessed: total,
    itemsTotal:     total,
  };
}

/**
 * image_fetch
 * Simulates downloading product images from manufacturer CDNs,
 * deduplicating, and writing to product_images.
 */
async function handleImageFetch(ctx: JobContext): Promise<JobResult> {
  const total = ctx.job.target === 'all' ? 20 : 3;
  await simulateWork(total, 180, async (pct, done) => {
    await ctx.reportProgress(pct, done);
  });

  return {
    success:        true,
    confidence:     88,
    changes:        [`${total} products processed`, `${total * 3} images fetched and stored`],
    sources:        ['manufacturer-cdn-1.example.com', 'manufacturer-cdn-2.example.com'],
    warnings:       ['2 images returned HTTP 404 and were skipped'],
    reviewRequired: false,
    itemsProcessed: total,
    itemsTotal:     total,
  };
}

/**
 * spec_extract
 * Simulates extracting structured specifications from product pages
 * and normalising them against the category keyword map.
 */
async function handleSpecExtract(ctx: JobContext): Promise<JobResult> {
  const total = ctx.job.target === 'all' ? 30 : 1;
  await simulateWork(Math.min(total, 8), 160, async (pct, done) => {
    await ctx.reportProgress(pct, Math.round((done / 8) * total));
  });

  const lowConfidenceCount = Math.floor(total * 0.15);
  const warnings = lowConfidenceCount > 0
    ? [`${lowConfidenceCount} products had spec confidence < 60 and were flagged for review`]
    : [];

  return {
    success:        true,
    confidence:     74,
    changes:        [
      `${total} products processed`,
      `${total * 8} specification rows written`,
      `${Math.floor(total * 0.3)} generic spec values replaced with real data`,
    ],
    sources:        ['product-page-extractor'],
    warnings,
    reviewRequired: lowConfidenceCount > 0,
    itemsProcessed: total,
    itemsTotal:     total,
  };
}

/**
 * category_validate
 * Simulates checking that each product's specs contain the required
 * keywords for its assigned category (e.g. Mice must have DPI, sensor,
 * polling rate).
 */
async function handleCategoryValidate(ctx: JobContext): Promise<JobResult> {
  const total = 48;
  await simulateWork(4, 120, async (pct, _done) => {
    await ctx.reportProgress(pct, Math.round((pct / 100) * total));
  });

  return {
    success:        true,
    confidence:     95,
    changes:        [
      '48 products validated against category keyword map',
      '3 category mismatches detected and flagged',
    ],
    sources:        [],
    warnings:       [
      'Keyboards category: 2 products missing "actuation force" spec',
      'Processors category: 1 product missing "TDP" spec',
    ],
    reviewRequired: true,
    itemsProcessed: total,
    itemsTotal:     total,
  };
}

/**
 * embedding_sync
 * Simulates generating and upserting vector embeddings for product
 * descriptions and specifications into a vector store.
 */
async function handleEmbeddingSync(ctx: JobContext): Promise<JobResult> {
  const total = ctx.job.target === 'all' ? 48 : 1;
  await simulateWork(Math.min(total, 6), 130, async (pct, done) => {
    await ctx.reportProgress(pct, Math.round((done / 6) * total));
  });

  return {
    success:        true,
    confidence:     99,
    changes:        [
      `${total} product embeddings generated`,
      `${total} vectors upserted to the embedding store`,
    ],
    sources:        ['embedding-service'],
    warnings:       [],
    reviewRequired: false,
    itemsProcessed: total,
    itemsTotal:     total,
  };
}

// ─── Handler registry ─────────────────────────────────────────────────────────
// Add new job types here. The rest of the execution pipeline is automatic.

const HANDLER_MAP: Record<JobType, JobHandler> = {
  product_repair:    handleProductRepair,
  catalog_scan:      handleCatalogScan,
  image_fetch:       handleImageFetch,
  spec_extract:      handleSpecExtract,
  category_validate: handleCategoryValidate,
  embedding_sync:    handleEmbeddingSync,
};

// ─── DB helpers ───────────────────────────────────────────────────────────────

async function markRunning(jobId: string): Promise<void> {
  await supabase
    .from('ai_jobs')
    .update({
      status:     'running',
      started_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId);
}

async function pushProgress(
  jobId: string,
  progress: number,
  itemsProcessed: number,
): Promise<void> {
  await supabase
    .from('ai_jobs')
    .update({ progress, items_processed: itemsProcessed, updated_at: new Date().toISOString() })
    .eq('id', jobId);
}

async function markCompleted(jobId: string, result: JobResult): Promise<void> {
  await supabase
    .from('ai_jobs')
    .update({
      status:          'completed',
      progress:        100,
      items_processed: result.itemsProcessed ?? 0,
      items_total:     result.itemsTotal     ?? 0,
      // Repurpose the error column for structured result notes on completed jobs.
      // A completed row with a non-null error column means "notes", not "failure".
      error:           result.changes.length > 0 ? result.changes.join(' | ') : null,
      completed_at:    new Date().toISOString(),
      updated_at:      new Date().toISOString(),
    })
    .eq('id', jobId);
}

async function markFailed(jobId: string, message: string): Promise<void> {
  await supabase
    .from('ai_jobs')
    .update({
      status:       'failed',
      error:        message,
      completed_at: new Date().toISOString(),
      updated_at:   new Date().toISOString(),
    })
    .eq('id', jobId);
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Execute a single AI job by ID.
 *
 * Lifecycle:
 *   pending → running → completed | failed
 *
 * The function is intentionally async but does not throw — all errors are
 * caught and written to the job row so the caller (UI, scheduler, webhook)
 * always receives a resolved promise regardless of handler outcome.
 *
 * Usage:
 *   import { executeJob } from '@/services/aiWorkerService';
 *   await executeJob('job-uuid-here');
 */
export async function executeJob(jobId: string): Promise<JobResult> {
  // ── Load job ────────────────────────────────────────────────────────────────
  const { data: job, error: fetchError } = await supabase
    .from('ai_jobs')
    .select('*')
    .eq('id', jobId)
    .single();

  if (fetchError || !job) {
    const msg = fetchError?.message ?? 'Job not found';
    console.error('[aiWorkerService] load failed:', msg);
    return {
      success: false, confidence: 0,
      changes: [], sources: [], warnings: [`Job load error: ${msg}`],
      reviewRequired: false,
    };
  }

  const typedJob = job as AIJob;

  // ── Guard: only execute pending jobs ────────────────────────────────────────
  if (typedJob.status !== 'pending') {
    const msg = `Job ${jobId} is '${typedJob.status}', not 'pending' — skipping`;
    console.warn('[aiWorkerService]', msg);
    return {
      success: false, confidence: 0,
      changes: [], sources: [], warnings: [msg],
      reviewRequired: false,
    };
  }

  // ── Resolve handler ─────────────────────────────────────────────────────────
  const handler = HANDLER_MAP[typedJob.type];
  if (!handler) {
    const msg = `No handler registered for job type '${typedJob.type}'`;
    console.error('[aiWorkerService]', msg);
    await markFailed(jobId, msg);
    return {
      success: false, confidence: 0,
      changes: [], sources: [], warnings: [msg],
      reviewRequired: false,
    };
  }

  // ── Mark running ────────────────────────────────────────────────────────────
  await markRunning(jobId);

  // ── Build context ────────────────────────────────────────────────────────────
  const ctx: JobContext = {
    job: typedJob,
    reportProgress: async (pct, itemsDone = 0) => {
      await pushProgress(jobId, Math.min(100, Math.max(0, pct)), itemsDone);
    },
  };

  // ── Execute handler ─────────────────────────────────────────────────────────
  let result: JobResult;
  try {
    result = await handler(ctx);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[aiWorkerService] handler '${typedJob.type}' threw:`, msg);
    await markFailed(jobId, msg);
    return {
      success: false, confidence: 0,
      changes: [], sources: [], warnings: [`Handler error: ${msg}`],
      reviewRequired: false,
    };
  }

  // ── Persist result ──────────────────────────────────────────────────────────
  if (result.success) {
    await markCompleted(jobId, result);
  } else {
    await markFailed(jobId, result.warnings.join('; ') || 'Handler returned success: false');
  }

  return result;
}

/**
 * Execute a batch of jobs sequentially.
 * Returns results in the same order as the input IDs.
 *
 * Usage:
 *   const results = await executeJobs(['id-1', 'id-2', 'id-3']);
 */
export async function executeJobs(jobIds: string[]): Promise<JobResult[]> {
  const results: JobResult[] = [];
  for (const id of jobIds) {
    results.push(await executeJob(id));
  }
  return results;
}
