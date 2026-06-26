/**
 * Product Repair Engine — UI
 *
 * Calls the real Edge Function repair service which:
 *   1. Searches Brave for the official manufacturer page
 *   2. Fetches + parses that page
 *   3. Asks Claude to extract description / specs / images as JSON
 *   4. Writes results to products, product_images, product_specs
 *   5. Recalculates confidence scores and sets verification_status
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Wrench, RefreshCw, CheckCircle, AlertTriangle, XCircle, Zap,
  Copy, ExternalLink, ChevronDown, ChevronUp, Search, BarChart2,
  ShieldCheck, Image, Globe, Tag, Activity, Play, Pause,
  AlertCircle, Info, FileText, Database, Cpu, Eye
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { PRIORITY_CATEGORIES, SUPABASE_URL, sbHeaders } from '../utils/repairEngine';

// ─── API plumbing ─────────────────────────────────────────────────────────────

const PROJECT_ID = 'estallwaietqisfobttt';
const ANON_KEY   = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk';
const EDGE_BASE  = `https://${PROJECT_ID}.supabase.co/functions/v1/make-server-0103b0b9`;

const edgeHeaders = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${ANON_KEY}`,
};

async function callRepairSingle(productId: string): Promise<RepairOutcome> {
  const res = await fetch(`${EDGE_BASE}/repair/product/${productId}`, {
    method: 'POST',
    headers: edgeHeaders,
  });
  const data = await res.json();
  return data.outcome ?? { success: false, error: data.error ?? 'Unknown error' };
}

async function callRepairCategory(category: string, limit = 20): Promise<BulkResult> {
  const res = await fetch(`${EDGE_BASE}/repair/category`, {
    method: 'POST',
    headers: edgeHeaders,
    body: JSON.stringify({ category, limit }),
  });
  return res.json();
}

async function callRepairAll(limit = 50): Promise<BulkResult> {
  const res = await fetch(`${EDGE_BASE}/repair/all`, {
    method: 'POST',
    headers: edgeHeaders,
    body: JSON.stringify({ limit }),
  });
  return res.json();
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface RepairProduct {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  image_url: string | null;
  source_url: string | null;
  source_domain: string | null;
  description: string | null;
  verification_status: string;
  repair_status: string;
  image_confidence: number;
  spec_confidence: number;
  description_confidence: number;
  source_confidence: number;
  overall_confidence: number;
  duplicate_image: boolean;
  category_mismatch: boolean;
  last_repair_at: string | null;
  repair_notes: string | null;
  specs_count: number;
  images_count: number;
}

interface RepairOutcome {
  product_id?: string;
  success: boolean;
  changes?: string[];
  image_confidence?: number;
  spec_confidence?: number;
  description_confidence?: number;
  source_confidence?: number;
  overall_confidence?: number;
  verification_status?: string;
  error?: string;
}

interface BulkResult {
  success: boolean;
  total?: number;
  repaired?: number;
  failed?: number;
  outcomes?: RepairOutcome[];
  error?: string;
}

interface RepairSession {
  total: number;
  processed: number;
  repaired: number;
  failed: number;
  startedAt: number;
  currentName: string;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreBar({ score, label }: { score: number; label: string }) {
  const color = score >= 85 ? 'bg-green-500' : score >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  const text  = score >= 85 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400';
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="font-inter text-[10px] text-gray-500 uppercase tracking-wide">{label}</span>
        <span className={`font-rajdhani font-bold text-xs ${text}`}>{score.toFixed(0)}%</span>
      </div>
      <div className="bg-gray-800 rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function ScoreBadge({ score, label, icon: Icon }: { score: number; label: string; icon: React.ElementType }) {
  const bg   = score >= 85 ? 'bg-green-900/30 border-green-700/50 text-green-400' :
               score >= 60 ? 'bg-yellow-900/30 border-yellow-700/50 text-yellow-400' :
               'bg-red-900/30 border-red-700/50 text-red-400';
  return (
    <div className={`flex flex-col items-center gap-1 p-2.5 rounded-lg border ${bg}`}>
      <Icon className="w-3.5 h-3.5 opacity-70" />
      <span className="font-rajdhani font-bold text-base leading-none">{score.toFixed(0)}</span>
      <span className="font-inter text-[9px] opacity-60">{label}</span>
    </div>
  );
}

function Chip({ label, color }: { label: string; color: string }) {
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-inter border ${color}`}>
      {label}
    </span>
  );
}

function StatCard({ label, value, color, sub }: { label: string; value: string | number; color: string; sub?: string }) {
  return (
    <div className="bg-[#111] border border-gray-800 rounded-xl p-4">
      <p className="font-inter text-xs text-gray-500 mb-1">{label}</p>
      <p className={`font-rajdhani font-bold text-2xl ${color}`}>{value}</p>
      {sub && <p className="font-inter text-[10px] text-gray-600 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ProductRepairEngineProps {
  onBack: () => void;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ProductRepairEngine({ onBack }: ProductRepairEngineProps) {
  const [products, setProducts]       = useState<RepairProduct[]>([]);
  const [loading, setLoading]         = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat]     = useState('');
  const [filterIssue, setFilterIssue] = useState('');
  const [sortBy, setSortBy]           = useState<'confidence' | 'name' | 'category'>('confidence');
  const [expandedId, setExpandedId]   = useState<string | null>(null);
  const [session, setSession]         = useState<RepairSession | null>(null);
  const [phase, setPhase]             = useState<'idle' | 'running' | 'done'>('idle');
  const [singleIds, setSingleIds]     = useState<Set<string>>(new Set());
  const [doneIds, setDoneIds]         = useState<Map<string, RepairOutcome>>(new Map());
  const abortRef                      = useRef(false);

  // ── Load products ──────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [prodsRes, specsRes, imgsRes] = await Promise.all([
        fetch(
          `${SUPABASE_URL}/products?select=id,name,brand,category,image_url,source_url,source_domain,description,verification_status,repair_status,image_confidence,spec_confidence,description_confidence,source_confidence,overall_confidence,duplicate_image,category_mismatch,last_repair_at,repair_notes&order=overall_confidence.asc,name.asc`,
          { headers: sbHeaders },
        ),
        fetch(`${SUPABASE_URL}/product_specs?select=product_id`, { headers: sbHeaders }),
        fetch(`${SUPABASE_URL}/product_images?select=product_id`, { headers: sbHeaders }),
      ]);

      const raw: RepairProduct[]                 = prodsRes.ok  ? await prodsRes.json()  : [];
      const specs: { product_id: string }[]      = specsRes.ok  ? await specsRes.json()  : [];
      const imgs:  { product_id: string }[]      = imgsRes.ok   ? await imgsRes.json()   : [];

      const specCnt = new Map<string, number>();
      for (const s of specs) specCnt.set(s.product_id, (specCnt.get(s.product_id) ?? 0) + 1);

      const imgCnt = new Map<string, number>();
      for (const i of imgs) imgCnt.set(i.product_id, (imgCnt.get(i.product_id) ?? 0) + 1);

      setProducts(raw.map(p => ({
        ...p,
        specs_count:  specCnt.get(p.id) ?? 0,
        images_count: imgCnt.get(p.id)  ?? 0,
      })));
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Single-product repair ─────────────────────────────────────────────────

  const repairOne = async (product: RepairProduct) => {
    setSingleIds(prev => new Set([...prev, product.id]));
    toast.info(`Repairing ${product.name}…`);
    try {
      const outcome = await callRepairSingle(product.id);
      setDoneIds(prev => new Map([...prev, [product.id, outcome]]));
      if (outcome.success) {
        toast.success(`Repaired: ${product.name} — confidence ${outcome.overall_confidence?.toFixed(0)}%`);
      } else {
        toast.error(`Repair failed: ${outcome.error ?? 'Unknown error'}`);
      }
      await load();
    } catch (e) {
      toast.error(`Network error: ${String(e)}`);
    } finally {
      setSingleIds(prev => { const s = new Set(prev); s.delete(product.id); return s; });
    }
  };

  // ── Category repair ────────────────────────────────────────────────────────

  const repairCategory = async (cat: string) => {
    if (phase === 'running') return;
    const catProds = products.filter(p => p.category === cat);
    setPhase('running');
    setSession({ total: catProds.length, processed: 0, repaired: 0, failed: 0, startedAt: Date.now(), currentName: cat });
    toast.info(`Repairing ${catProds.length} products in ${cat}…`);
    try {
      const result = await callRepairCategory(cat, catProds.length);
      setSession(s => s && { ...s, processed: result.total ?? 0, repaired: result.repaired ?? 0, failed: result.failed ?? 0 });
      toast.success(`${cat} repair complete: ${result.repaired ?? 0} updated`);
      await load();
    } catch (e) {
      toast.error(`Category repair failed: ${String(e)}`);
    } finally {
      setPhase('done');
    }
  };

  // ── Bulk repair — streams product-by-product so the UI updates live ────────

  const repairAll = async () => {
    if (phase === 'running') return;
    abortRef.current = false;
    const targets = filtered; // use current filter selection
    if (targets.length === 0) { toast.error('No products to repair'); return; }

    setPhase('running');
    setSession({ total: targets.length, processed: 0, repaired: 0, failed: 0, startedAt: Date.now(), currentName: '' });

    let repaired = 0; let failed = 0;

    for (let i = 0; i < targets.length; i++) {
      if (abortRef.current) break;
      const p = targets[i];
      setSession(s => s && { ...s, processed: i, currentName: p.name });
      try {
        const outcome = await callRepairSingle(p.id);
        setDoneIds(prev => new Map([...prev, [p.id, outcome]]));
        if (outcome.success) repaired++;
        else failed++;
      } catch {
        failed++;
      }
      setSession(s => s && { ...s, processed: i + 1, repaired, failed });
    }

    setPhase('done');
    await load();
    toast.success(`Bulk repair complete: ${repaired} updated, ${failed} failed`);
  };

  // ── Filters ────────────────────────────────────────────────────────────────

  const allCats = [...new Set(products.map(p => p.category).filter(Boolean))].sort() as string[];

  const filtered = products.filter(p => {
    if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !(p.brand ?? '').toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterCat   && p.category !== filterCat) return false;
    if (filterIssue === 'duplicate')     return p.duplicate_image;
    if (filterIssue === 'mismatch')      return p.category_mismatch;
    if (filterIssue === 'low')           return p.overall_confidence < 60;
    if (filterIssue === 'no-source')     return !p.source_url;
    if (filterIssue === 'no-specs')      return p.specs_count === 0;
    if (filterIssue === 'generic-image') return p.image_url?.includes('unsplash.com') ?? true;
    if (filterIssue === 'pending')       return p.repair_status === 'pending' || p.repair_status === 'failed';
    return true;
  }).sort((a, b) => {
    if (sortBy === 'confidence') return a.overall_confidence - b.overall_confidence;
    if (sortBy === 'name')       return a.name.localeCompare(b.name);
    if (sortBy === 'category')   return (a.category ?? '').localeCompare(b.category ?? '');
    return 0;
  });

  // ── Stats ──────────────────────────────────────────────────────────────────

  const stats = {
    total:      products.length,
    verified:   products.filter(p => p.verification_status === 'verified').length,
    review:     products.filter(p => p.verification_status === 'needs_review').length,
    rejected:   products.filter(p => p.verification_status === 'rejected').length,
    repaired:   products.filter(p => p.repair_status === 'repaired').length,
    duplicates: products.filter(p => p.duplicate_image).length,
    mismatch:   products.filter(p => p.category_mismatch).length,
    avgConf:    products.length > 0
      ? (products.reduce((s, p) => s + (p.overall_confidence ?? 0), 0) / products.length).toFixed(1)
      : '0',
  };

  const catStats = PRIORITY_CATEGORIES.map(cat => {
    const ps  = products.filter(p => p.category === cat);
    const avg = ps.length > 0
      ? Math.round(ps.reduce((s, p) => s + (p.overall_confidence ?? 0), 0) / ps.length)
      : 0;
    return { cat, count: ps.length, avg, bad: ps.filter(p => p.overall_confidence < 60).length };
  }).filter(x => x.count > 0);

  const elapsed = session ? Math.floor((Date.now() - session.startedAt) / 1000) : 0;
  const progress = session && session.total > 0 ? (session.processed / session.total) * 100 : 0;

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-[#0a0a0a]/95 backdrop-blur border-b border-gray-800 px-6 py-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="text-gray-400 hover:text-white font-inter text-sm transition-colors">
              ← Back
            </button>
            <div className="w-px h-4 bg-gray-700" />
            <Wrench className="w-5 h-5 text-orange-400" />
            <h1 className="font-rajdhani font-bold text-xl">AI Product Repair Engine</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-inter bg-orange-900/30 text-orange-400 border border-orange-700/50">
              Claude + Brave Search
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={load}
              disabled={loading || phase === 'running'}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 font-inter text-sm transition-all disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {phase === 'running' ? (
              <button
                onClick={() => { abortRef.current = true; }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-white font-rajdhani font-semibold text-sm transition-all"
              >
                <Pause className="w-3.5 h-3.5" /> Stop
              </button>
            ) : (
              <button
                onClick={repairAll}
                disabled={loading || filtered.length === 0}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-rajdhani font-semibold text-sm transition-all disabled:opacity-40"
              >
                <Zap className="w-3.5 h-3.5" /> Repair All ({filtered.length})
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-screen-2xl mx-auto px-6 py-6 space-y-6">

        {/* ── API status notice ─────────────────────────────────────────────── */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-900/20 border border-blue-700/40">
          <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="font-inter text-xs text-blue-200 space-y-1">
            <p className="font-semibold">How repair works</p>
            <p>
              Each repair calls the Edge Function which: <strong>(1)</strong> searches Brave for the official manufacturer
              page, <strong>(2)</strong> fetches and strips the HTML, <strong>(3)</strong> sends it to Claude to extract
              description / specs / images as JSON, <strong>(4)</strong> writes the results to{' '}
              <code className="bg-blue-900/40 px-1 rounded">products</code>,{' '}
              <code className="bg-blue-900/40 px-1 rounded">product_images</code>, and{' '}
              <code className="bg-blue-900/40 px-1 rounded">product_specs</code>, then{' '}
              <strong>(5)</strong> recalculates confidence scores and sets{' '}
              <code className="bg-blue-900/40 px-1 rounded">verification_status</code>.
              Requires <code className="bg-blue-900/40 px-1 rounded">ANTHROPIC_API_KEY</code> and{' '}
              <code className="bg-blue-900/40 px-1 rounded">BRAVE_SEARCH_API_KEY</code> in Edge Function secrets.
            </p>
          </div>
        </div>

        {/* ── Repair progress banner ────────────────────────────────────────── */}
        {(phase === 'running' || phase === 'done') && session && (
          <div className={`rounded-xl border p-4 ${phase === 'done' ? 'bg-green-900/20 border-green-700/40' : 'bg-orange-900/20 border-orange-700/40'}`}>
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Activity className={`w-4 h-4 ${phase === 'running' ? 'text-orange-400 animate-pulse' : 'text-green-400'}`} />
                <span className="font-rajdhani font-semibold text-sm text-white">
                  {phase === 'running'
                    ? `Repairing… ${session.processed}/${session.total} — ${session.currentName}`
                    : `Repair complete — ${session.repaired} updated, ${session.failed} failed`}
                </span>
              </div>
              {phase === 'done' && (
                <button onClick={() => setPhase('idle')} className="text-gray-500 hover:text-white font-inter text-xs">
                  Dismiss
                </button>
              )}
            </div>
            <div className="bg-gray-900 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${phase === 'done' ? 'bg-green-500' : 'bg-orange-500'}`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex gap-4 mt-2 font-inter text-xs text-gray-400">
              <span>✓ {session.repaired} repaired</span>
              <span>✗ {session.failed} failed</span>
              {phase === 'running' && <span>⏱ {elapsed}s</span>}
            </div>
          </div>
        )}

        {/* ── Summary stats ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard label="Total"        value={stats.total}     color="text-white" />
          <StatCard label="Avg Conf."    value={`${stats.avgConf}%`}
            color={parseFloat(stats.avgConf) >= 85 ? 'text-green-400' : parseFloat(stats.avgConf) >= 60 ? 'text-yellow-400' : 'text-red-400'} />
          <StatCard label="Verified"     value={stats.verified}  color="text-green-400"
            sub={`${stats.total > 0 ? Math.round(stats.verified / stats.total * 100) : 0}%`} />
          <StatCard label="Needs Review" value={stats.review}    color="text-yellow-400" />
          <StatCard label="Rejected"     value={stats.rejected}  color="text-red-400" />
          <StatCard label="Repaired"     value={stats.repaired}  color="text-orange-400" />
          <StatCard label="Dup. Images"  value={stats.duplicates} color="text-purple-400" />
          <StatCard label="Cat. Mismatch" value={stats.mismatch} color="text-pink-400" />
        </div>

        {/* ── Priority category grid ────────────────────────────────────────── */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-rajdhani font-bold text-base text-white flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-orange-400" /> Repair by Category
            </h2>
            <span className="font-inter text-xs text-gray-500">Each button runs a real AI repair batch</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {catStats.map(({ cat, count, avg, bad }) => {
              const border = avg >= 85 ? 'border-green-700/40 hover:border-green-600/60' :
                             avg >= 60 ? 'border-yellow-700/40 hover:border-yellow-600/60' :
                             'border-red-700/40 hover:border-red-600/60';
              const text   = avg >= 85 ? 'text-green-400' : avg >= 60 ? 'text-yellow-400' : 'text-red-400';
              return (
                <button
                  key={cat}
                  onClick={() => repairCategory(cat)}
                  disabled={phase === 'running'}
                  className={`text-left p-3 rounded-xl border bg-[#0d0d0d] ${border} transition-all disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  <p className="font-inter text-xs text-gray-500 truncate">{cat}</p>
                  <p className={`font-rajdhani font-bold text-2xl ${text}`}>{avg}%</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-inter text-[10px] text-gray-600">{count} products</span>
                    {bad > 0 && <span className="font-inter text-[10px] text-red-400">{bad} low</span>}
                  </div>
                  <div className="mt-2 bg-gray-800 rounded-full h-1 overflow-hidden">
                    <div className={`h-full rounded-full ${avg >= 85 ? 'bg-green-500' : avg >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                         style={{ width: `${avg}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Filters ───────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative min-w-48 flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search products or brands…"
              className="w-full pl-9 pr-3 py-2 bg-[#111] border border-gray-700 rounded-lg font-inter text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-600"
            />
          </div>
          <select
            value={filterCat}
            onChange={e => setFilterCat(e.target.value)}
            className="px-3 py-2 bg-[#111] border border-gray-700 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-orange-600"
          >
            <option value="">All Categories</option>
            {allCats.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={filterIssue}
            onChange={e => setFilterIssue(e.target.value)}
            className="px-3 py-2 bg-[#111] border border-gray-700 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-orange-600"
          >
            <option value="">All Products</option>
            <option value="pending">Needs Repair</option>
            <option value="low">Low Confidence (&lt;60)</option>
            <option value="no-source">Missing Source URL</option>
            <option value="no-specs">No Specs</option>
            <option value="generic-image">Generic Image</option>
            <option value="duplicate">Duplicate Images</option>
            <option value="mismatch">Category Mismatch</option>
          </select>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 bg-[#111] border border-gray-700 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-orange-600"
          >
            <option value="confidence">↑ Lowest Confidence First</option>
            <option value="name">Name A–Z</option>
            <option value="category">Category</option>
          </select>
          <span className="font-inter text-xs text-gray-500 ml-auto">{filtered.length} products</span>
        </div>

        {/* ── Product list ──────────────────────────────────────────────────── */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="w-6 h-6 text-orange-400 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-600">
            <Wrench className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="font-inter">No products match your filters.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(product => {
              const isRunning  = singleIds.has(product.id);
              const outcome    = doneIds.get(product.id);
              const isExpanded = expandedId === product.id;
              const conf       = product.overall_confidence ?? 0;
              const confColor  = conf >= 85 ? 'text-green-400' : conf >= 60 ? 'text-yellow-400' : 'text-red-400';
              const border     = conf >= 85 ? 'border-green-900/40' : conf >= 60 ? 'border-yellow-900/30' : 'border-red-900/30';
              const repairStatus = product.repair_status;

              return (
                <div key={product.id} className={`bg-[#111] border rounded-xl overflow-hidden transition-all ${border}`}>

                  {/* Main row */}
                  <div className="flex items-center gap-3 px-4 py-3">

                    {/* Thumb */}
                    <div className="w-10 h-10 flex-shrink-0 rounded-lg bg-gray-800 overflow-hidden">
                      {product.image_url
                        ? <img src={product.image_url} alt={product.name}
                               className="w-full h-full object-contain p-1"
                               onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        : <div className="w-full h-full flex items-center justify-center">
                            <Image className="w-4 h-4 text-gray-600" />
                          </div>
                      }
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-inter font-medium text-sm text-white truncate">{product.name}</span>
                        {product.brand && <span className="text-gray-500 font-inter text-xs">{product.brand}</span>}
                        {isRunning && (
                          <span className="flex items-center gap-1 text-orange-400 text-[10px] font-inter">
                            <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Repairing…
                          </span>
                        )}
                        {outcome && (
                          <span className={`text-[10px] font-inter ${outcome.success ? 'text-green-400' : 'text-red-400'}`}>
                            {outcome.success ? `⚡ Repaired ${outcome.overall_confidence?.toFixed(0)}%` : `✗ ${outcome.error}`}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        {product.category && (
                          <span className="text-gray-600 font-inter text-[10px]">{product.category}</span>
                        )}
                        {/* repair_status badge */}
                        {repairStatus === 'repaired' && <Chip label="⚡ Repaired" color="bg-orange-900/30 text-orange-400 border-orange-700/40" />}
                        {repairStatus === 'failed'   && <Chip label="✗ Failed"   color="bg-red-900/30 text-red-400 border-red-700/40" />}
                        {repairStatus === 'repairing'&& <Chip label="↻ Running"  color="bg-blue-900/30 text-blue-400 border-blue-700/40" />}
                        {/* verification_status */}
                        {product.verification_status === 'verified'    && <Chip label="✓ Verified"      color="bg-green-900/30 text-green-400 border-green-700/40" />}
                        {product.verification_status === 'needs_review'&& <Chip label="⚠ Needs Review"  color="bg-yellow-900/30 text-yellow-400 border-yellow-700/40" />}
                        {product.verification_status === 'rejected'    && <Chip label="✗ Rejected"      color="bg-red-900/30 text-red-400 border-red-700/40" />}
                        {product.verification_status === 'unverified'  && <Chip label="○ Unverified"    color="bg-gray-800 text-gray-500 border-gray-700" />}
                        {/* issue flags */}
                        {product.duplicate_image   && <Chip label="Dup. Image"  color="bg-purple-900/30 text-purple-400 border-purple-700/40" />}
                        {product.category_mismatch && <Chip label="Cat. Mismatch" color="bg-pink-900/30 text-pink-400 border-pink-700/40" />}
                        {!product.source_url       && <Chip label="No Source"   color="bg-gray-800 text-gray-500 border-gray-700" />}
                        {product.specs_count === 0 && <Chip label="No Specs"    color="bg-gray-800 text-gray-500 border-gray-700" />}
                      </div>
                    </div>

                    {/* Score */}
                    <div className="w-28 flex-shrink-0">
                      <div className="flex justify-between mb-1">
                        <span className="font-inter text-[10px] text-gray-500">Confidence</span>
                        <span className={`font-rajdhani font-bold text-sm ${confColor}`}>{conf.toFixed(0)}%</span>
                      </div>
                      <div className="bg-gray-800 rounded-full h-1.5 overflow-hidden">
                        <div className={`h-full rounded-full ${conf >= 85 ? 'bg-green-500' : conf >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                             style={{ width: `${conf}%` }} />
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="font-inter text-[9px] text-gray-600">{product.specs_count} specs</span>
                        <span className="font-inter text-[9px] text-gray-600">{product.images_count} imgs</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => repairOne(product)}
                        disabled={isRunning || phase === 'running'}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-900/30 text-orange-400 border border-orange-700/40 hover:bg-orange-900/60 font-inter text-xs transition-all disabled:opacity-40"
                      >
                        {isRunning
                          ? <RefreshCw className="w-3 h-3 animate-spin" />
                          : <Wrench className="w-3 h-3" />}
                        Repair
                      </button>
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : product.id)}
                        className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 transition-all"
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div className="border-t border-gray-800 bg-[#0d0d0d] px-4 pt-4 pb-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

                        {/* Confidence breakdown */}
                        <div className="space-y-2.5">
                          <p className="font-inter text-xs text-gray-500 uppercase tracking-wide">Confidence Breakdown</p>
                          <div className="grid grid-cols-4 gap-1.5">
                            <ScoreBadge score={product.image_confidence ?? 0}       label="Image" icon={Image} />
                            <ScoreBadge score={product.spec_confidence ?? 0}        label="Specs" icon={Database} />
                            <ScoreBadge score={product.description_confidence ?? 0} label="Desc"  icon={FileText} />
                            <ScoreBadge score={product.source_confidence ?? 0}      label="Source" icon={Globe} />
                          </div>
                        </div>

                        {/* Image preview */}
                        <div>
                          <p className="font-inter text-xs text-gray-500 uppercase tracking-wide mb-2">Current Image</p>
                          {product.image_url
                            ? <img src={product.image_url} alt={product.name}
                                   className="w-full max-w-[160px] h-24 object-contain rounded-lg bg-gray-800 p-2"
                                   onError={e => { (e.target as HTMLImageElement).style.display='none'; }} />
                            : <div className="w-[160px] h-24 bg-gray-800 rounded-lg flex items-center justify-center">
                                <Image className="w-5 h-5 text-gray-600" />
                              </div>
                          }
                          {product.image_url?.includes('unsplash.com') && (
                            <p className="text-orange-400 font-inter text-[10px] mt-1">⚠ Generic Unsplash — will be replaced on repair</p>
                          )}
                          {product.duplicate_image && (
                            <p className="text-purple-400 font-inter text-[10px] mt-1">⚠ Shared with another product — will be re-fetched</p>
                          )}
                        </div>

                        {/* Source */}
                        <div>
                          <p className="font-inter text-xs text-gray-500 uppercase tracking-wide mb-2">Source URL</p>
                          {product.source_url
                            ? <a href={product.source_url} target="_blank" rel="noopener noreferrer"
                                 className="flex items-center gap-1 text-cyan-400 hover:underline font-inter text-xs break-all">
                                <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                {product.source_domain ?? product.source_url}
                              </a>
                            : <p className="text-gray-600 font-inter text-xs">None — Brave Search will find it</p>
                          }
                          {product.last_repair_at && (
                            <p className="text-gray-600 font-inter text-[10px] mt-2">
                              Last repair: {new Date(product.last_repair_at).toLocaleString()}
                            </p>
                          )}
                        </div>

                        {/* Repair notes */}
                        {product.repair_notes && (
                          <div className="sm:col-span-2 lg:col-span-3 p-3 rounded-lg bg-gray-900/50 border border-gray-800">
                            <p className="font-inter text-xs text-gray-500 uppercase tracking-wide mb-1.5">Last Repair Notes</p>
                            <div className="space-y-1">
                              {product.repair_notes.split(';').filter(Boolean).map((note, i) => (
                                <div key={i} className="flex items-start gap-1.5">
                                  <Info className="w-3 h-3 text-gray-500 flex-shrink-0 mt-0.5" />
                                  <p className="font-inter text-xs text-gray-400">{note.trim()}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Category mismatch */}
                        {product.category_mismatch && (
                          <div className="sm:col-span-2 lg:col-span-3 p-3 rounded-lg bg-pink-900/20 border border-pink-700/30">
                            <div className="flex items-center gap-2">
                              <Tag className="w-3.5 h-3.5 text-pink-400" />
                              <p className="font-inter text-xs text-pink-300">
                                Category mismatch: specs don't contain expected keywords for <strong>{product.category}</strong>.
                                Repair will pull real specs from the manufacturer page.
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Description */}
                        {product.description && (
                          <div className="sm:col-span-2 lg:col-span-3">
                            <p className="font-inter text-xs text-gray-500 uppercase tracking-wide mb-1.5">Current Description</p>
                            <p className="font-inter text-xs text-gray-400 leading-relaxed line-clamp-3">{product.description}</p>
                          </div>
                        )}

                        {/* Action buttons */}
                        <div className="sm:col-span-2 lg:col-span-3 flex gap-2 flex-wrap pt-1">
                          <button
                            onClick={() => repairOne(product)}
                            disabled={isRunning || phase === 'running'}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-rajdhani font-semibold text-sm transition-all disabled:opacity-50"
                          >
                            <Zap className="w-3.5 h-3.5" /> Repair Product
                          </button>
                          {product.category && (
                            <button
                              onClick={() => repairCategory(product.category!)}
                              disabled={phase === 'running'}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-rajdhani font-semibold text-sm transition-all disabled:opacity-50"
                            >
                              <Play className="w-3.5 h-3.5" /> Repair {product.category}
                            </button>
                          )}
                          {product.source_url && (
                            <a href={product.source_url} target="_blank" rel="noopener noreferrer"
                               className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 font-inter text-sm transition-all">
                              <ExternalLink className="w-3 h-3" /> View Source
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Confidence legend ─────────────────────────────────────────────── */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4">
          <p className="font-inter text-xs text-gray-500 uppercase tracking-wide mb-3">Score Thresholds</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { range: '85–100', label: 'Verified', desc: 'All checks pass. Auto-approved.', icon: ShieldCheck, color: 'border-green-700/30 bg-green-900/10', text: 'text-green-400' },
              { range: '60–84',  label: 'Needs Review', desc: 'Partial data. Flagged for check.', icon: AlertTriangle, color: 'border-yellow-700/30 bg-yellow-900/10', text: 'text-yellow-400' },
              { range: '0–59',   label: 'Rejected', desc: 'Poor data. Queued for AI repair.', icon: XCircle, color: 'border-red-700/30 bg-red-900/10', text: 'text-red-400' },
            ].map(({ range, label, desc, icon: Icon, color, text }) => (
              <div key={range} className={`flex items-center gap-3 p-3 rounded-lg border ${color}`}>
                <Icon className={`w-4 h-4 ${text} flex-shrink-0`} />
                <div>
                  <p className={`font-rajdhani font-semibold text-sm ${text}`}>{range} — {label}</p>
                  <p className="font-inter text-xs text-gray-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
