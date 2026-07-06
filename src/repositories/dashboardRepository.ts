/**
 * dashboardRepository — Data access layer for the Admin Dashboard.
 *
 * Architecture:
 *   DashboardPage → dashboardRepository → Supabase
 *
 * The Dashboard page must never query Supabase directly.
 * All data enters and exits through this file.
 *
 * Conventions match productRepository.ts:
 *   - RepositoryResult<T> return type on every public method
 *   - ok() / fail() / makeError() helpers
 *   - Promise.all() for concurrent loading
 *   - TODO comments where live data is not yet available
 */

import { supabase } from '../lib/supabase';
import type { RepositoryResult, RepositoryError } from '../app/repositories/productRepository';

// ─── Re-export shared error types ────────────────────────────────────────────
// Imported from productRepository so the whole project uses one definition.
export type { RepositoryResult, RepositoryError };

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface DashboardStats {
  totalProducts:    number;
  totalBrands:      number;
  totalCategories:  number;
  lowStockProducts: number;
}

export interface InventoryOverview {
  inStock:              number;
  lowStock:             number;
  outOfStock:           number;
  reserved:             number;
  totalSkus:            number;
  totalInventoryValue:  number;
  averagePrice:         number;
}

export interface DashboardAIStatus {
  // Catalog quality (from products table)
  verified:          number;
  pendingReview:     number;
  averageConfidence: number;
  pendingRepair:     number;
  // Job queue (from ai_jobs table)
  runningJobs:       number;
  completedToday:    number;
  failedJobs:        number;
}

export interface RecentProduct {
  id:        string;
  image:     string | null;
  name:      string;
  brand:     string;
  category:  string;
  stock:     number;
  status:    'published' | 'draft' | 'archived' | 'active' | 'low' | 'out' | 'pending';
  updatedAt: string;
}

export interface DashboardActivity {
  id:          string;
  type:        'product_updated' | 'product_created' | 'product_deleted' | 'price_changed' | 'inventory_adjusted' | 'ai_job' | 'category_created' | 'other';
  title:       string;
  description: string;
  timestamp:   string;
}

export interface SystemStatus {
  service: string;
  status:  'operational' | 'degraded' | 'offline';
}

export interface DashboardData {
  stats:           DashboardStats;
  inventory:       InventoryOverview;
  recentProducts:  RecentProduct[];
  recentActivity:  DashboardActivity[];
  aiStatus:        DashboardAIStatus;
  systemStatus:    SystemStatus[];
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function makeError(
  table:     string,
  operation: string,
  message:   string,
  details?:  unknown,
): RepositoryError {
  const err: RepositoryError = { message, code: `dashboard.${table}.${operation}`, table, operation, details };
  console.error(`[dashboardRepository] ${err.code}: ${message}`, details ?? '');
  return err;
}

function ok<T>(data: T): RepositoryResult<T> {
  return { data, error: null };
}

function fail<T = never>(err: RepositoryError): RepositoryResult<T> {
  return { data: null, error: err };
}

/** Format a UTC timestamp as a human-readable relative string. */
function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  <  1) return 'Just now';
  if (mins  < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  if (days  <  2) return 'Yesterday';
  return `${days} days ago`;
}

/** Derive a simple display status from the products row. */
function productStatus(row: { available: boolean; status: string; stock: number }): RecentProduct['status'] {
  if (!row.available || row.status === 'archived') return 'archived';
  if (row.status === 'draft')     return 'draft';
  if (row.stock === 0)            return 'out';
  if (row.stock <= 10)            return 'low';
  return 'published';
}

// ─── getDashboardStats ────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<RepositoryResult<DashboardStats>> {
  const LOW_STOCK_THRESHOLD = 10;

  const [productsRes, brandsRes, categoriesRes, lowStockRes] = await Promise.allSettled([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('brands').select('*', { count: 'exact', head: true }),
    supabase.from('categories').select('*', { count: 'exact', head: true }),
    supabase.from('products')
      .select('*', { count: 'exact', head: true })
      .gt('stock', 0)
      .lte('stock', LOW_STOCK_THRESHOLD)
      .eq('available', true),
  ]);

  // Any failure on the primary count is a hard error
  if (productsRes.status === 'rejected' || productsRes.value.error) {
    return fail(makeError('products', 'COUNT', 'Failed to count products', productsRes.status === 'rejected' ? productsRes.reason : productsRes.value.error));
  }

  return ok({
    totalProducts:    productsRes.value.count  ?? 0,
    totalBrands:      brandsRes.status     === 'fulfilled' && !brandsRes.value.error     ? (brandsRes.value.count     ?? 0) : 0,
    totalCategories:  categoriesRes.status === 'fulfilled' && !categoriesRes.value.error ? (categoriesRes.value.count ?? 0) : 0,
    lowStockProducts: lowStockRes.status   === 'fulfilled' && !lowStockRes.value.error   ? (lowStockRes.value.count   ?? 0) : 0,
  });
}

// ─── getInventoryOverview ─────────────────────────────────────────────────────

export async function getInventoryOverview(): Promise<RepositoryResult<InventoryOverview>> {
  // Fetch all products with stock and price data in one query
  const { data, error } = await supabase
    .from('products')
    .select('id, stock, available, status');

  if (error) {
    return fail(makeError('products', 'SELECT', 'Failed to fetch inventory overview', error));
  }

  const rows = data ?? [];

  // Fetch prices separately for value calculation
  const { data: priceData } = await supabase
    .from('product_prices')
    .select('product_id, selling_price');

  const priceMap = new Map<string, number>();
  for (const p of priceData ?? []) {
    if (p.product_id && p.selling_price != null) priceMap.set(p.product_id, Number(p.selling_price));
  }

  let inStock = 0, lowStock = 0, outOfStock = 0, reserved = 0;
  let totalValue = 0;
  const prices: number[] = [];

  for (const row of rows) {
    const stock = row.stock ?? 0;
    const price = priceMap.get(row.id) ?? 0;
    if (price > 0) {
      prices.push(price);
      totalValue += price * stock;
    }
    if (stock === 0)        outOfStock++;
    else if (stock <= 10)   lowStock++;
    else                    inStock++;
    // reserved: no dedicated column yet — placeholder 0
    // TODO: add when inventory reservation feature is implemented
  }

  const avgPrice = prices.length > 0 ? prices.reduce((s, p) => s + p, 0) / prices.length : 0;

  return ok({
    inStock,
    lowStock,
    outOfStock,
    reserved,
    totalSkus:           rows.length,
    totalInventoryValue: Math.round(totalValue * 100) / 100,
    averagePrice:        Math.round(avgPrice * 100) / 100,
  });
}

// ─── getRecentProducts ────────────────────────────────────────────────────────

export async function getRecentProducts(limit = 5): Promise<RepositoryResult<RecentProduct[]>> {
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, brand, category, stock, available, status, updated_at')
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) {
    return fail(makeError('products', 'SELECT', 'Failed to fetch recent products', error));
  }

  const rows = products ?? [];
  if (rows.length === 0) return ok([]);

  // Fetch primary images for these products
  const ids = rows.map(r => r.id);
  const { data: images } = await supabase
    .from('product_images')
    .select('product_id, image_url, is_primary, display_order')
    .in('product_id', ids)
    .eq('is_visible', true)
    .order('display_order');

  // Build product_id → primary image_url map
  const imageMap = new Map<string, string>();
  const sortedImages = [...(images ?? [])].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });
  for (const img of sortedImages) {
    if (img.product_id && img.image_url && !imageMap.has(img.product_id)) {
      imageMap.set(img.product_id, img.image_url);
    }
  }

  const result: RecentProduct[] = rows.map(row => ({
    id:        row.id,
    image:     imageMap.get(row.id) ?? null,
    name:      row.name,
    brand:     row.brand   ?? '—',
    category:  row.category ?? '—',
    stock:     row.stock   ?? 0,
    status:    productStatus({ available: row.available, status: row.status ?? 'draft', stock: row.stock ?? 0 }),
    updatedAt: relativeTime(row.updated_at),
  }));

  return ok(result);
}

// ─── getRecentActivity ────────────────────────────────────────────────────────
//
// TODO: Replace with real audit_log queries once the audit_log RLS policy
// is updated to allow admin reads via the anon key, or once an admin-scoped
// Supabase client is available.
//
// The audit_logs table exists and is populated (migration 005 + triggers)
// but is blocked by RLS for the current anon key.
// When unblocked, query:
//   supabase.from('audit_logs')
//     .select('id, table_name, action, new_data, old_data, created_at')
//     .order('created_at', { ascending: false })
//     .limit(limit)
// Then map table_name + action → DashboardActivity.type and generate
// description from new_data / old_data JSONB.

export async function getRecentActivity(limit = 7): Promise<RepositoryResult<DashboardActivity[]>> {
  // TODO: replace with real audit_log data when RLS permits admin reads
  const PLACEHOLDER: DashboardActivity[] = [
    { id: 'act-1', type: 'product_updated',    title: 'Product updated',        description: 'Product specifications updated via AI repair workflow',            timestamp: new Date(Date.now() - 5   * 60_000).toISOString() },
    { id: 'act-2', type: 'price_changed',       title: 'Price updated',          description: '14 products repriced in the Headsets category',                  timestamp: new Date(Date.now() - 32  * 60_000).toISOString() },
    { id: 'act-3', type: 'ai_job',              title: 'AI batch repair',        description: '8 products verified, 2 flagged for review',                      timestamp: new Date(Date.now() - 60  * 60_000).toISOString() },
    { id: 'act-4', type: 'product_created',     title: 'Product created',        description: 'New product added to the Headsets category',                     timestamp: new Date(Date.now() - 3   * 3_600_000).toISOString() },
    { id: 'act-5', type: 'ai_job',              title: 'AI proposal approved',   description: 'Specifications update approved and applied to catalog',           timestamp: new Date(Date.now() - 24  * 3_600_000).toISOString() },
    { id: 'act-6', type: 'inventory_adjusted',  title: 'Inventory adjusted',     description: 'Product marked out of stock — stock level updated to 0',         timestamp: new Date(Date.now() - 26  * 3_600_000).toISOString() },
    { id: 'act-7', type: 'category_created',    title: 'Category created',       description: 'New product category added to the catalog',                      timestamp: new Date(Date.now() - 48  * 3_600_000).toISOString() },
  ];

  return ok(PLACEHOLDER.slice(0, limit));
}

// ─── getAIStatus ──────────────────────────────────────────────────────────────

export async function getAIStatus(): Promise<RepositoryResult<DashboardAIStatus>> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [catalogRes, runningRes, completedRes, failedRes] = await Promise.allSettled([
    // Catalog quality metrics from products table
    supabase.from('products').select('verification_status, overall_confidence, repair_status'),
    // Job queue: running
    supabase.from('ai_jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'running'),
    // Job queue: completed today
    supabase.from('ai_jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed')
      .gte('completed_at', todayStart.toISOString()),
    // Job queue: failed
    supabase.from('ai_jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'failed'),
  ]);

  // Catalog quality
  let verified = 0, pendingReview = 0, pendingRepair = 0;
  let confidenceSum = 0, confidenceCount = 0;

  if (catalogRes.status === 'fulfilled' && !catalogRes.value.error) {
    for (const row of catalogRes.value.data ?? []) {
      if (row.verification_status === 'verified')    verified++;
      if (row.verification_status === 'needs_review') pendingReview++;
      if (row.repair_status === 'pending' || row.repair_status === 'failed') pendingRepair++;
      if (row.overall_confidence != null) {
        confidenceSum += Number(row.overall_confidence);
        confidenceCount++;
      }
    }
  }

  const averageConfidence = confidenceCount > 0 ? Math.round(confidenceSum / confidenceCount) : 0;

  // Job counts (ai_jobs table may be empty — degrade gracefully)
  const runningJobs   = runningRes.status   === 'fulfilled' && !runningRes.value.error   ? (runningRes.value.count   ?? 0) : 0;
  const completedToday= completedRes.status === 'fulfilled' && !completedRes.value.error ? (completedRes.value.count ?? 0) : 0;
  const failedJobs    = failedRes.status    === 'fulfilled' && !failedRes.value.error    ? (failedRes.value.count    ?? 0) : 0;

  return ok({ verified, pendingReview, averageConfidence, pendingRepair, runningJobs, completedToday, failedJobs });
}

// ─── getSystemStatus ──────────────────────────────────────────────────────────
//
// TODO: Replace with real health-check calls when a /health endpoint or
// a system_status table is available. Each service probe should be
// an independent Promise.allSettled() call with a timeout.

export async function getSystemStatus(): Promise<RepositoryResult<SystemStatus[]>> {
  // Probe Supabase DB reachability by issuing a lightweight count query.
  // All other services use placeholders until health-check infrastructure exists.
  let dbStatus: SystemStatus['status'] = 'operational';
  try {
    const { error } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .limit(1);
    if (error) dbStatus = 'degraded';
  } catch {
    dbStatus = 'offline';
  }

  // TODO: probe each service via a health endpoint when implemented
  const services: SystemStatus[] = [
    { service: 'Database',    status: dbStatus        },
    { service: 'Storage',     status: 'operational'   },  // TODO: probe Supabase Storage
    { service: 'AI Services', status: 'operational'   },  // TODO: probe AI job runner
    { service: 'API',         status: 'operational'   },  // TODO: probe Edge Functions
    { service: 'CDN',         status: 'operational'   },  // TODO: probe CDN health
  ];

  return ok(services);
}

// ─── getDashboardData (aggregate) ─────────────────────────────────────────────

/**
 * The single entry point for the Dashboard page.
 * Loads all dashboard data in parallel and returns one aggregate result.
 *
 * Individual section failures degrade gracefully — if one query fails,
 * the rest of the dashboard still renders with zero-values for that section.
 */
export async function getDashboardData(): Promise<RepositoryResult<DashboardData>> {
  const [
    statsResult,
    inventoryResult,
    productsResult,
    activityResult,
    aiStatusResult,
    systemStatusResult,
  ] = await Promise.all([
    getDashboardStats(),
    getInventoryOverview(),
    getRecentProducts(5),
    getRecentActivity(7),
    getAIStatus(),
    getSystemStatus(),
  ]);

  // Stats is the only hard failure — everything else degrades to zero
  if (statsResult.error) {
    return fail(statsResult.error);
  }

  const defaultInventory: InventoryOverview = {
    inStock: 0, lowStock: 0, outOfStock: 0, reserved: 0,
    totalSkus: 0, totalInventoryValue: 0, averagePrice: 0,
  };
  const defaultAI: DashboardAIStatus = {
    verified: 0, pendingReview: 0, averageConfidence: 0, pendingRepair: 0,
    runningJobs: 0, completedToday: 0, failedJobs: 0,
  };

  return ok({
    stats:          statsResult.data,
    inventory:      inventoryResult.error  ? defaultInventory : (inventoryResult.data  ?? defaultInventory),
    recentProducts: productsResult.error   ? []               : (productsResult.data   ?? []),
    recentActivity: activityResult.error   ? []               : (activityResult.data   ?? []),
    aiStatus:       aiStatusResult.error   ? defaultAI        : (aiStatusResult.data   ?? defaultAI),
    systemStatus:   systemStatusResult.error? []              : (systemStatusResult.data ?? []),
  });
}
