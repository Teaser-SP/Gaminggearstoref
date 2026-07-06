/**
 * AI Operations — Admin module
 *
 * Four tabs:
 *   Overview      — KPI cards + recent activity feed
 *   Jobs          — Job queue table with status badges and filters
 *   Catalog Health — Per-category health grid + issue breakdown
 *   Settings       — Configuration toggles and thresholds
 *
 * UI only. All data shapes are typed and ready to connect to
 * Supabase tables. No mock data is rendered.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Bot, Activity, Cpu, Settings, ChevronDown, ChevronUp,
  ArrowLeft, RefreshCw, Play, Pause, RotateCcw, AlertTriangle,
  CheckCircle, XCircle, Clock, Zap, Database, BarChart2,
  Filter, Search, Sliders, Info, Package, TrendingUp, X,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import {
  type AIJob, type JobStatus, type JobType, type CreateJobParams,
  getJobs, createJob, cancelJob, retryJob, subscribeToJobs,
} from '../../services/aiJobService';

interface CategoryHealth {
  category: string;
  total: number;
  verified: number;
  needs_review: number;
  rejected: number;
  avg_confidence: number;
  missing_images: number;
  missing_specs: number;
  missing_features: number;
}

interface AISettings {
  auto_repair_enabled: boolean;
  confidence_threshold_verified: number;
  confidence_threshold_review: number;
  max_concurrent_jobs: number;
  repair_on_import: boolean;
  notify_on_failure: boolean;
  scheduler_interval_hours: number;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface AIOperationsProps {
  onBack: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

type TabId = 'overview' | 'jobs' | 'health' | 'settings';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview',       icon: Activity  },
  { id: 'jobs',     label: 'Jobs',            icon: Cpu       },
  { id: 'health',   label: 'Catalog Health', icon: BarChart2 },
  { id: 'settings', label: 'Settings',        icon: Settings  },
];

const JOB_TYPE_LABELS: Record<JobType, string> = {
  product_repair:     'Product Repair',
  catalog_scan:       'Catalog Scan',
  image_fetch:        'Image Fetch',
  spec_extract:       'Spec Extract',
  category_validate:  'Category Validate',
  embedding_sync:     'Embedding Sync',
};

function StatusBadge({ status }: { status: JobStatus }) {
  const cfg: Record<JobStatus, { label: string; cls: string; icon: React.ElementType }> = {
    pending:   { label: 'Pending',   cls: 'bg-yellow-900/30 text-yellow-400 border-yellow-700/50', icon: Clock       },
    running:   { label: 'Running',   cls: 'bg-blue-900/30 text-blue-400 border-blue-700/50',       icon: RefreshCw   },
    completed: { label: 'Completed', cls: 'bg-green-900/30 text-green-400 border-green-700/50',    icon: CheckCircle },
    failed:    { label: 'Failed',    cls: 'bg-red-900/30 text-red-400 border-red-700/50',           icon: XCircle     },
    cancelled: { label: 'Cancelled', cls: 'bg-gray-800 text-gray-400 border-gray-600',             icon: XCircle     },
  };
  const { label, cls, icon: Icon } = cfg[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-inter text-xs ${cls}`}>
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}

function KpiCard({
  label, value, sub, icon: Icon, gradient, shadow,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; gradient: string; shadow: string;
}) {
  return (
    <div className={`bg-gradient-to-br ${gradient} rounded-xl p-6 shadow-[${shadow}]`}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-white/80 font-inter text-sm">{label}</p>
        <Icon className="w-6 h-6 text-white/70" />
      </div>
      <p className="font-rajdhani text-4xl text-white font-bold">{value}</p>
      {sub && <p className="text-white/60 font-inter text-xs mt-1">{sub}</p>}
    </div>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 85 ? 'bg-green-500' : value >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-800 rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="font-rajdhani text-xs text-gray-400 w-8 text-right">{value}%</span>
    </div>
  );
}

function EmptyState({ icon: Icon, title, body }: { icon: React.ElementType; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Icon className="w-12 h-12 text-gray-700 mb-4" />
      <p className="font-rajdhani text-lg text-gray-500 mb-1">{title}</p>
      <p className="font-inter text-sm text-gray-600 max-w-xs">{body}</p>
    </div>
  );
}

// ─── Tab: Overview ────────────────────────────────────────────────────────────

function TabOverview() {
  // Supabase: aggregate queries on ai_jobs + order_events + products
  const kpis: { label: string; value: string; sub?: string; icon: React.ElementType; gradient: string; shadow: string }[] = [
    { label: 'Total Jobs Run',     value: '—', sub: 'All time',           icon: Cpu,       gradient: 'from-cyan-600 to-blue-600',      shadow: '0_0_20px_rgba(0,200,255,0.25)' },
    { label: 'Active Jobs',        value: '—', sub: 'Currently running',  icon: Activity,  gradient: 'from-purple-600 to-pink-600',    shadow: '0_0_20px_rgba(168,85,247,0.25)' },
    { label: 'Avg Confidence',     value: '—', sub: 'Across catalog',     icon: TrendingUp,gradient: 'from-green-600 to-emerald-600',  shadow: '0_0_20px_rgba(34,197,94,0.25)' },
    { label: 'Products Repaired',  value: '—', sub: 'Last 7 days',        icon: Zap,       gradient: 'from-orange-600 to-red-500',     shadow: '0_0_20px_rgba(255,100,0,0.25)' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent activity feed */}
        <div className="bg-[#1a1a1a] rounded-xl border border-cyan-400/20 p-5">
          <h3 className="font-rajdhani text-lg text-cyan-400 mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5" /> Recent Activity
          </h3>
          {/* Supabase: SELECT from ai_jobs ORDER BY created_at DESC LIMIT 10 */}
          <EmptyState icon={Activity} title="No recent activity" body="AI job events will appear here once connected to Supabase." />
        </div>

        {/* System status */}
        <div className="bg-[#1a1a1a] rounded-xl border border-red-600/20 p-5">
          <h3 className="font-rajdhani text-lg text-red-400 mb-4 flex items-center gap-2">
            <Info className="w-5 h-5" /> System Status
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Repair Engine',     ready: null },
              { label: 'Catalog Scanner',   ready: null },
              { label: 'Image Fetcher',     ready: null },
              { label: 'Embedding Service', ready: null },
            ].map(({ label, ready }) => (
              <div key={label} className="flex items-center justify-between bg-[#222] rounded-lg px-4 py-3">
                <span className="font-inter text-sm text-white">{label}</span>
                {ready === null
                  ? <span className="font-inter text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">Not connected</span>
                  : ready
                    ? <span className="font-inter text-xs text-green-400 bg-green-900/30 border border-green-700/50 px-2 py-0.5 rounded">Online</span>
                    : <span className="font-inter text-xs text-red-400 bg-red-900/30 border border-red-700/50 px-2 py-0.5 rounded">Offline</span>
                }
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Jobs ────────────────────────────────────────────────────────────────

// ─── Create Job modal ─────────────────────────────────────────────────────────

function CreateJobModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (job: AIJob) => void;
}) {
  const [type,   setType]   = useState<JobType>('product_repair');
  const [target, setTarget] = useState('all');
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!target.trim()) { toast.error('Target is required.'); return; }
    setSaving(true);
    const result = await createJob({ type, target: target.trim(), source: 'manual' });
    setSaving(false);
    if (result.error) {
      toast.error(`Failed to create job: ${result.error}`);
    } else if (result.data) {
      toast.success('Job created and queued.');
      onCreated(result.data);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#1a1a1a] rounded-2xl border-2 border-cyan-400 shadow-[0_0_30px_rgba(0,255,255,0.3)] w-full max-w-md p-6 relative"
        onClick={e => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-orbitron text-xl text-white mb-5">Create Job</h3>

        <div className="space-y-4">
          <div>
            <label className="block font-rajdhani text-sm text-gray-300 mb-1.5">Job Type</label>
            <select
              value={type}
              onChange={e => setType(e.target.value as JobType)}
              className="w-full px-3 py-2.5 bg-[#333] border border-gray-600 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-cyan-600"
            >
              {(Object.keys(JOB_TYPE_LABELS) as JobType[]).map(t => (
                <option key={t} value={t}>{JOB_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-rajdhani text-sm text-gray-300 mb-1.5">
              Target
              <span className="text-gray-500 font-inter font-normal ml-1.5">— product id, category name, or "all"</span>
            </label>
            <input
              value={target}
              onChange={e => setTarget(e.target.value)}
              placeholder="e.g. all, Keyboards, product-uuid"
              className="w-full px-3 py-2.5 bg-[#333] border border-gray-600 rounded-lg font-inter text-sm text-white placeholder-gray-600 focus:outline-none focus:border-cyan-600"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-rajdhani font-semibold transition-all active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={saving}
            className="flex-1 px-4 py-2.5 rounded-lg bg-gradient-to-r from-red-600 to-orange-500 hover:from-cyan-400 hover:to-blue-500 hover:text-black text-white font-rajdhani font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Creating…' : 'Create Job'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Jobs ────────────────────────────────────────────────────────────────

function TabJobs() {
  const [jobs,         setJobs]         = useState<AIJob[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [searchQuery,  setSearchQuery]  = useState('');
  const [filterStatus, setFilterStatus] = useState<JobStatus | ''>('');
  const [filterType,   setFilterType]   = useState<JobType | ''>('');
  const [actioningId,  setActioningId]  = useState<string | null>(null);
  const [showCreate,   setShowCreate]   = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await getJobs({ limit: 200 });
    if (result.data) setJobs(result.data);
    setLoading(false);
  }, []);

  // Initial fetch
  useEffect(() => { load(); }, [load]);

  // Realtime subscription — re-fetches on any change to ai_jobs
  useEffect(() => {
    const unsub = subscribeToJobs(updated => setJobs(updated));
    return unsub;
  }, []);

  const handleCancel = async (job: AIJob) => {
    setActioningId(job.id);
    const result = await cancelJob(job.id, job.status);
    setActioningId(null);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Job cancelled.');
      setJobs(prev => prev.map(j => j.id === job.id ? { ...j, status: 'cancelled' as JobStatus } : j));
    }
  };

  const handleRetry = async (job: AIJob) => {
    setActioningId(job.id);
    const result = await retryJob(job.id, job.status);
    setActioningId(null);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success('Job reset to pending.');
      setJobs(prev => prev.map(j =>
        j.id === job.id
          ? { ...j, status: 'pending' as JobStatus, progress: 0, items_processed: 0, error: null, started_at: null, completed_at: null }
          : j,
      ));
    }
  };

  const filtered = jobs.filter(j => {
    if (filterStatus && j.status !== filterStatus) return false;
    if (filterType   && j.type   !== filterType)   return false;
    if (searchQuery  && !j.target.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <>
      {showCreate && (
        <CreateJobModal
          onClose={() => setShowCreate(false)}
          onCreated={job => setJobs(prev => [job, ...prev])}
        />
      )}

      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by target…"
              className="w-full pl-9 pr-3 py-2 bg-[#222] border border-gray-700 rounded-lg font-inter text-sm text-white placeholder-gray-600 focus:outline-none focus:border-cyan-600 transition-colors"
            />
          </div>

          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as JobStatus | '')}
            className="px-3 py-2 bg-[#222] border border-gray-700 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-cyan-600"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="running">Running</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value as JobType | '')}
            className="px-3 py-2 bg-[#222] border border-gray-700 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-cyan-600"
          >
            <option value="">All Types</option>
            {(Object.keys(JOB_TYPE_LABELS) as JobType[]).map(t => (
              <option key={t} value={t}>{JOB_TYPE_LABELS[t]}</option>
            ))}
          </select>

          <div className="ml-auto flex items-center gap-2">
            <span className="font-inter text-xs text-gray-500">{filtered.length} jobs</span>
            <button
              onClick={load}
              disabled={loading}
              className="p-2 rounded-lg bg-[#222] hover:bg-[#333] text-gray-400 hover:text-white transition-all"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white font-rajdhani font-semibold text-sm transition-all active:scale-95"
            >
              <Play className="w-3.5 h-3.5" /> Run Job
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-[#1a1a1a] rounded-xl border border-gray-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  {['Type', 'Target', 'Status', 'Progress', 'Items', 'Source', 'Started', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-rajdhani text-sm text-gray-400 font-semibold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading && jobs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center">
                      <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin mx-auto mb-2" />
                      <p className="font-inter text-sm text-gray-500">Loading jobs…</p>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState icon={Cpu} title="No jobs" body={jobs.length === 0 ? 'No jobs have been created yet. Click "Run Job" to queue the first one.' : 'No jobs match your current filters.'} />
                    </td>
                  </tr>
                ) : filtered.map(job => {
                  const isActioning = actioningId === job.id;
                  return (
                    <tr key={job.id} className="border-b border-gray-800/50 hover:bg-[#222]/50 transition-colors">
                      <td className="px-4 py-3 font-inter text-sm text-white whitespace-nowrap">
                        {JOB_TYPE_LABELS[job.type]}
                      </td>
                      <td className="px-4 py-3 font-inter text-sm text-gray-300 max-w-48 truncate" title={job.target}>
                        {job.target}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={job.status} />
                      </td>
                      <td className="px-4 py-3 w-32">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-800 rounded-full h-1.5 overflow-hidden">
                            <div className="h-full bg-cyan-500 rounded-full transition-all duration-500" style={{ width: `${job.progress}%` }} />
                          </div>
                          <span className="font-inter text-xs text-gray-400 w-8 text-right">{job.progress}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-inter text-sm text-gray-400">
                        {job.items_processed}/{job.items_total}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-inter text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                          {job.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-inter text-xs text-gray-500 whitespace-nowrap">
                        {job.started_at ? new Date(job.started_at).toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {job.status === 'running' && (
                            <button
                              title="Cancel"
                              disabled={isActioning}
                              onClick={() => handleCancel(job)}
                              className="p-1.5 rounded bg-red-900/30 text-red-400 hover:bg-red-900/60 transition-all disabled:opacity-40"
                            >
                              {isActioning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Pause className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          {job.status === 'pending' && (
                            <button
                              title="Cancel"
                              disabled={isActioning}
                              onClick={() => handleCancel(job)}
                              className="p-1.5 rounded bg-red-900/30 text-red-400 hover:bg-red-900/60 transition-all disabled:opacity-40"
                            >
                              {isActioning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          {(job.status === 'failed' || job.status === 'cancelled') && (
                            <button
                              title="Retry"
                              disabled={isActioning}
                              onClick={() => handleRetry(job)}
                              className="p-1.5 rounded bg-yellow-900/30 text-yellow-400 hover:bg-yellow-900/60 transition-all disabled:opacity-40"
                            >
                              {isActioning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          {job.error && (
                            <span title={job.error} className="p-1.5 rounded bg-red-900/20 text-red-400 cursor-help">
                              <AlertTriangle className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Tab: Catalog Health ──────────────────────────────────────────────────────

function TabCatalogHealth() {
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  // Supabase: aggregate query on products JOIN product_specs JOIN product_images
  const categories: CategoryHealth[] = [];

  return (
    <div className="space-y-5">
      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Verified',     value: '—', color: 'text-green-400',  bg: 'bg-green-900/20  border-green-800/40'  },
          { label: 'Needs Review', value: '—', color: 'text-yellow-400', bg: 'bg-yellow-900/20 border-yellow-800/40' },
          { label: 'Rejected',     value: '—', color: 'text-red-400',    bg: 'bg-red-900/20    border-red-800/40'    },
          { label: 'Avg Conf.',    value: '—', color: 'text-cyan-400',   bg: 'bg-cyan-900/20   border-cyan-800/40'   },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className={`rounded-xl border p-4 ${bg}`}>
            <p className="font-inter text-xs text-gray-500 mb-1">{label}</p>
            <p className={`font-rajdhani font-bold text-2xl ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Category cards */}
      <div className="bg-[#1a1a1a] rounded-xl border border-gray-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="font-rajdhani text-base text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-cyan-400" /> Category Breakdown
          </h3>
        </div>

        {categories.length === 0 ? (
          <EmptyState icon={BarChart2} title="No health data" body="Catalog health metrics will appear here once connected to Supabase." />
        ) : categories.map(cat => {
          const isOpen     = expandedCat === cat.category;
          const confColor  = cat.avg_confidence >= 85 ? 'text-green-400' : cat.avg_confidence >= 60 ? 'text-yellow-400' : 'text-red-400';
          const borderColor= cat.avg_confidence >= 85 ? 'border-green-800/30' : cat.avg_confidence >= 60 ? 'border-yellow-800/30' : 'border-red-800/30';

          return (
            <div key={cat.category} className={`border-b border-gray-800/50 last:border-0 ${borderColor}`}>
              <button
                onClick={() => setExpandedCat(isOpen ? null : cat.category)}
                className="w-full flex items-center gap-4 px-5 py-4 hover:bg-[#222]/50 transition-colors text-left"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-rajdhani font-semibold text-sm text-white">{cat.category}</span>
                    <span className={`font-rajdhani font-bold text-sm ${confColor}`}>{cat.avg_confidence}%</span>
                  </div>
                  <ConfidenceBar value={cat.avg_confidence} />
                </div>
                <div className="hidden sm:flex items-center gap-4 text-xs font-inter flex-shrink-0">
                  <span className="text-green-400">{cat.verified} verified</span>
                  <span className="text-yellow-400">{cat.needs_review} review</span>
                  <span className="text-red-400">{cat.rejected} rejected</span>
                </div>
                {isOpen ? <ChevronUp className="w-4 h-4 text-gray-500 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0" />}
              </button>

              {isOpen && (
                <div className="px-5 pb-4 grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#111]">
                  {[
                    { label: 'Total products',   value: cat.total            },
                    { label: 'Missing images',   value: cat.missing_images,  warn: cat.missing_images > 0   },
                    { label: 'Missing specs',    value: cat.missing_specs,   warn: cat.missing_specs > 0    },
                    { label: 'Missing features', value: cat.missing_features,warn: cat.missing_features > 0 },
                    { label: 'Verified',         value: cat.verified                                        },
                    { label: 'Needs review',     value: cat.needs_review,    warn: cat.needs_review > 0     },
                  ].map(({ label, value, warn }) => (
                    <div key={label} className="bg-[#1a1a1a] rounded-lg p-3 border border-gray-800">
                      <p className="font-inter text-[10px] text-gray-500 uppercase tracking-wide mb-0.5">{label}</p>
                      <p className={`font-rajdhani font-bold text-lg ${warn ? 'text-orange-400' : 'text-white'}`}>{value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Issue legend */}
      <div className="bg-[#1a1a1a] rounded-xl border border-gray-800 p-4">
        <p className="font-inter text-xs text-gray-500 uppercase tracking-wide mb-3">Confidence Thresholds</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { range: '85–100', label: 'Verified',     desc: 'All checks pass.',              color: 'border-green-700/30  bg-green-900/10  text-green-400'  },
            { range: '60–84',  label: 'Needs Review', desc: 'Partial data.',                 color: 'border-yellow-700/30 bg-yellow-900/10 text-yellow-400' },
            { range: '0–59',   label: 'Rejected',     desc: 'Insufficient data. Repair now.', color: 'border-red-700/30    bg-red-900/10    text-red-400'    },
          ].map(({ range, label, desc, color }) => (
            <div key={range} className={`rounded-lg border p-3 ${color}`}>
              <p className="font-rajdhani font-semibold text-sm">{range} — {label}</p>
              <p className="font-inter text-xs opacity-70 mt-0.5">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Settings ────────────────────────────────────────────────────────────

function TabSettings() {
  // Supabase: SELECT * FROM ai_settings WHERE id = 'global' (singleton row)
  const [settings, setSettings] = useState<AISettings>({
    auto_repair_enabled:           false,
    confidence_threshold_verified: 85,
    confidence_threshold_review:   60,
    max_concurrent_jobs:           3,
    repair_on_import:              true,
    notify_on_failure:             true,
    scheduler_interval_hours:      24,
  });
  const [dirty, setDirty] = useState(false);

  const update = <K extends keyof AISettings>(key: K, value: AISettings[K]) => {
    setSettings(s => ({ ...s, [key]: value }));
    setDirty(true);
  };

  function Toggle({ field, label, description }: { field: keyof AISettings; label: string; description: string }) {
    const checked = settings[field] as boolean;
    return (
      <div className="flex items-start justify-between gap-4 bg-[#222] rounded-lg px-4 py-3">
        <div className="flex-1">
          <p className="font-rajdhani font-semibold text-sm text-white">{label}</p>
          <p className="font-inter text-xs text-gray-500 mt-0.5">{description}</p>
        </div>
        <button
          onClick={() => update(field, !checked as AISettings[typeof field])}
          className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 ${checked ? 'bg-cyan-600' : 'bg-gray-700'}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      </div>
    );
  }

  function NumberInput({ field, label, description, min, max, step = 1 }: {
    field: keyof AISettings; label: string; description: string; min: number; max: number; step?: number;
  }) {
    return (
      <div className="bg-[#222] rounded-lg px-4 py-3">
        <div className="flex items-center justify-between mb-1">
          <p className="font-rajdhani font-semibold text-sm text-white">{label}</p>
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={settings[field] as number}
            onChange={e => update(field, Number(e.target.value) as AISettings[typeof field])}
            className="w-20 px-2 py-1 bg-[#333] border border-gray-600 rounded text-white font-inter text-sm text-right focus:outline-none focus:border-cyan-600"
          />
        </div>
        <p className="font-inter text-xs text-gray-500">{description}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Toggles */}
      <div className="bg-[#1a1a1a] rounded-xl border border-gray-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="font-rajdhani text-base text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" /> Automation
          </h3>
        </div>
        <div className="p-4 space-y-2">
          <Toggle field="auto_repair_enabled"  label="Auto Repair"       description="Automatically repair products that fall below the confidence threshold." />
          <Toggle field="repair_on_import"     label="Repair on Import"  description="Run repair immediately after a Batch Repair import completes." />
          <Toggle field="notify_on_failure"    label="Notify on Failure" description="Send an admin notification when a job fails." />
        </div>
      </div>

      {/* Thresholds */}
      <div className="bg-[#1a1a1a] rounded-xl border border-gray-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="font-rajdhani text-base text-white flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-cyan-400" /> Thresholds
          </h3>
        </div>
        <div className="p-4 space-y-2">
          <NumberInput field="confidence_threshold_verified" label="Verified threshold"     description="Minimum overall confidence to mark a product as Verified." min={50} max={100} />
          <NumberInput field="confidence_threshold_review"   label="Needs Review threshold" description="Products below this score are flagged for review. Below Verified above this = Review." min={30} max={90} />
          <NumberInput field="max_concurrent_jobs"           label="Max concurrent jobs"    description="Maximum number of repair jobs running simultaneously." min={1} max={20} />
          <NumberInput field="scheduler_interval_hours"      label="Scheduler interval (h)" description="How often the automatic catalog scan runs, in hours." min={1} max={168} />
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3">
        <button
          disabled={!dirty}
          className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-red-600 to-orange-500 text-white font-rajdhani font-semibold tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:from-red-600 disabled:hover:to-orange-500 disabled:hover:text-white"
        >
          Save Settings
        </button>
        {dirty && (
          <button
            onClick={() => setDirty(false)}
            className="px-4 py-2.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-rajdhani font-semibold text-sm transition-all active:scale-95"
          >
            Discard
          </button>
        )}
        {!dirty && (
          <span className="font-inter text-xs text-gray-600">No unsaved changes</span>
        )}
      </div>

      {/* Supabase note */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-900/10 border border-blue-700/30">
        <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
        <p className="font-inter text-xs text-blue-300">
          Settings are stored locally in component state and will be persisted to a Supabase
          <code className="bg-blue-900/40 px-1 rounded mx-1">ai_settings</code>
          singleton table when the backend is connected.
        </p>
      </div>
    </div>
  );
}

// ─── Root component ───────────────────────────────────────────────────────────

export function AIOperations({ onBack }: AIOperationsProps) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-7xl">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.4)]">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <h1 className="font-orbitron text-3xl sm:text-4xl text-white">AI Operations</h1>
            </div>
            <p className="text-gray-400 font-inter">Monitor and control AI-powered catalog workflows</p>
          </div>
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-rajdhani font-semibold transition-all duration-300 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 border-b border-gray-800 mb-6 overflow-x-auto scrollbar-hide">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-5 py-3 font-rajdhani font-semibold text-sm whitespace-nowrap transition-all border-b-2 -mb-px ${
                activeTab === id
                  ? 'text-cyan-400 border-cyan-400'
                  : 'text-gray-400 border-transparent hover:text-white hover:border-gray-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div>
          {activeTab === 'overview' && <TabOverview />}
          {activeTab === 'jobs'     && <TabJobs />}
          {activeTab === 'health'   && <TabCatalogHealth />}
          {activeTab === 'settings' && <TabSettings />}
        </div>

      </div>
    </div>
  );
}
