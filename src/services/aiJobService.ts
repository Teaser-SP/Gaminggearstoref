/**
 * aiJobService — CRUD and status transitions for the ai_jobs table.
 *
 * ai_jobs schema (to be created via migration):
 *   id               UUID        PK  DEFAULT gen_random_uuid()
 *   type             TEXT        NOT NULL
 *     CHECK (type IN ('product_repair','catalog_scan','image_fetch',
 *                     'spec_extract','category_validate','embedding_sync'))
 *   status           TEXT        NOT NULL DEFAULT 'pending'
 *     CHECK (status IN ('pending','running','completed','failed','cancelled'))
 *   target           TEXT        NOT NULL        -- product id, category, or 'all'
 *   progress         INTEGER     NOT NULL DEFAULT 0  CHECK (0..100)
 *   items_processed  INTEGER     NOT NULL DEFAULT 0
 *   items_total      INTEGER     NOT NULL DEFAULT 0
 *   source           TEXT        NOT NULL DEFAULT 'manual'
 *   error            TEXT
 *   started_at       TIMESTAMPTZ
 *   completed_at     TIMESTAMPTZ
 *   created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
 *   updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
 *
 * This service only manages job records and valid status transitions.
 * No AI processing logic lives here.
 */

import { supabase } from '../lib/supabase';

// ─── Shared types ──────────────────────────────────────────────────────────────
// Exported so AIOperations.tsx can import them instead of duplicating.

export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type JobType =
  | 'product_repair'
  | 'catalog_scan'
  | 'image_fetch'
  | 'spec_extract'
  | 'category_validate'
  | 'embedding_sync';

export interface AIJob {
  id:              string;
  type:            JobType;
  status:          JobStatus;
  target:          string;
  progress:        number;
  items_processed: number;
  items_total:     number;
  source:          string;
  error:           string | null;
  started_at:      string | null;
  completed_at:    string | null;
  created_at:      string;
  updated_at:      string;
}

export interface CreateJobParams {
  type:         JobType;
  target:       string;
  items_total?: number;
  source?:      string;  // defaults to 'manual'
}

export interface GetJobsParams {
  status?: JobStatus | '';
  type?:   JobType   | '';
  limit?:  number;
}

export interface JobServiceResult<T = void> {
  data:  T | null;
  error: string | null;
}

// ─── Valid status transitions ─────────────────────────────────────────────────
// Enforced client-side before the DB write. The DB CHECK constraint is the
// source of truth; this map prevents obviously invalid UI actions.

const ALLOWED_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  pending:   ['running', 'cancelled'],
  running:   ['completed', 'failed', 'cancelled'],
  completed: [],                           // terminal
  failed:    ['pending'],                  // retry resets to pending
  cancelled: ['pending'],                  // retry resets to pending
};

function canTransition(from: JobStatus, to: JobStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

// ─── getJobs ──────────────────────────────────────────────────────────────────

/**
 * Fetch jobs, optionally filtered by status and/or type.
 * Always ordered newest first.
 */
export async function getJobs(
  params: GetJobsParams = {},
): Promise<JobServiceResult<AIJob[]>> {
  const { status, type, limit = 100 } = params;

  let query = supabase
    .from('ai_jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (status) query = query.eq('status', status);
  if (type)   query = query.eq('type',   type);

  const { data, error } = await query;

  if (error) {
    console.error('[aiJobService] getJobs error:', error.message);
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as AIJob[], error: null };
}

// ─── createJob ────────────────────────────────────────────────────────────────

/**
 * Insert a new job record in `pending` status.
 * Returns the created row so the caller can optimistically update the UI.
 */
export async function createJob(
  params: CreateJobParams,
): Promise<JobServiceResult<AIJob>> {
  const { data, error } = await supabase
    .from('ai_jobs')
    .insert({
      type:            params.type,
      target:          params.target,
      items_total:     params.items_total ?? 0,
      source:          params.source ?? 'manual',
      status:          'pending',
      progress:        0,
      items_processed: 0,
    })
    .select()
    .single();

  if (error) {
    console.error('[aiJobService] createJob error:', error.message);
    return { data: null, error: error.message };
  }

  return { data: data as AIJob, error: null };
}

// ─── cancelJob ────────────────────────────────────────────────────────────────

/**
 * Transition a job to `cancelled`.
 * Only valid from `pending` or `running`.
 */
export async function cancelJob(
  jobId: string,
  currentStatus: JobStatus,
): Promise<JobServiceResult> {
  if (!canTransition(currentStatus, 'cancelled')) {
    return { data: null, error: `Cannot cancel a job in '${currentStatus}' status.` };
  }

  const { error } = await supabase
    .from('ai_jobs')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', jobId);

  if (error) {
    console.error('[aiJobService] cancelJob error:', error.message);
    return { data: null, error: error.message };
  }

  return { data: null, error: null };
}

// ─── retryJob ─────────────────────────────────────────────────────────────────

/**
 * Reset a failed or cancelled job back to `pending`.
 * Clears the error, resets progress and item counters, and clears
 * started_at / completed_at so the job can be picked up again.
 */
export async function retryJob(
  jobId: string,
  currentStatus: JobStatus,
): Promise<JobServiceResult> {
  if (!canTransition(currentStatus, 'pending')) {
    return { data: null, error: `Cannot retry a job in '${currentStatus}' status.` };
  }

  const { error } = await supabase
    .from('ai_jobs')
    .update({
      status:          'pending',
      progress:        0,
      items_processed: 0,
      error:           null,
      started_at:      null,
      completed_at:    null,
      updated_at:      new Date().toISOString(),
    })
    .eq('id', jobId);

  if (error) {
    console.error('[aiJobService] retryJob error:', error.message);
    return { data: null, error: error.message };
  }

  return { data: null, error: null };
}

// ─── subscribeToJobs ──────────────────────────────────────────────────────────

/**
 * Subscribe to realtime inserts and updates on ai_jobs.
 * Returns the unsubscribe function — call it in the useEffect cleanup.
 *
 * Usage:
 *   useEffect(() => {
 *     const unsub = subscribeToJobs(setJobs);
 *     return unsub;
 *   }, []);
 */
export function subscribeToJobs(
  onUpdate: (jobs: AIJob[]) => void,
  params: GetJobsParams = {},
): () => void {
  const channel = supabase
    .channel('ai_jobs_realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'ai_jobs' },
      () => {
        // Re-fetch on any change so the full list stays in sync.
        // A delta-merge approach can replace this once load is high.
        getJobs(params).then(result => {
          if (result.data) onUpdate(result.data);
        });
      },
    )
    .subscribe();

  return () => { supabase.removeChannel(channel); };
}
