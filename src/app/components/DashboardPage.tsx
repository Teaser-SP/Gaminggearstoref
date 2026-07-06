/**
 * DashboardPage — Admin landing page
 *
 * Data flows exclusively through dashboardRepository.getDashboardData().
 * This component contains no Supabase queries.
 *
 * Sub-components (StatCard, SectionCard, etc.) are exported for reuse.
 */

import { useState, useEffect } from 'react';
import {
  Package, Tag, LayoutGrid, AlertTriangle,
  Bell, Search, RefreshCw, ChevronRight,
  Plus, Upload, Bot, ShoppingCart, Warehouse, Layers,
  CheckCircle, XCircle, Clock, Activity,
  ArrowUpRight, ArrowDownRight, Minus, DollarSign,
} from 'lucide-react';
import type { AdminSection } from './AdminDashboard';
import {
  getDashboardData,
  type DashboardData,
  type DashboardActivity,
  type RecentProduct,
  type SystemStatus,
} from '../../repositories/dashboardRepository';

// ─── Props ────────────────────────────────────────────────────────────────────

interface DashboardPageProps {
  onNavigate: (section: AdminSection) => void;
}

// ─── Shared sub-components ────────────────────────────────────────────────────

export function StatCard({
  icon: Icon, value, label, trend, trendLabel, gradient, loading = false,
}: {
  icon: React.ElementType; value: string | number; label: string;
  trend?: 'up' | 'down' | 'flat'; trendLabel?: string;
  gradient: string; loading?: boolean;
}) {
  const TrendIcon = trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus;
  const trendColor = trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-gray-500';
  return (
    <div className={`rounded-xl p-5 bg-gradient-to-br ${gradient} relative overflow-hidden`}>
      <div className="absolute inset-0 bg-black/20" />
      <div className="relative">
        <div className="flex items-center justify-between mb-3">
          <div className="p-2 bg-white/10 rounded-lg"><Icon className="w-5 h-5 text-white" /></div>
          {trend && trendLabel && (
            <span className={`flex items-center gap-0.5 font-inter text-xs ${trendColor} bg-black/20 px-2 py-0.5 rounded-full`}>
              <TrendIcon className="w-3 h-3" />{trendLabel}
            </span>
          )}
        </div>
        {loading
          ? <div className="h-8 w-20 bg-white/20 rounded animate-pulse mb-1" />
          : <p className="font-rajdhani font-bold text-3xl text-white">{value}</p>}
        <p className="font-inter text-sm text-white/70 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

export function SectionCard({
  title, action, onAction, children, className = '',
}: {
  title: string; action?: string; onAction?: () => void;
  children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`bg-[#111] border border-gray-800 rounded-xl overflow-hidden ${className}`}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
        <h2 className="font-rajdhani font-bold text-sm text-white uppercase tracking-wide">{title}</h2>
        {action && onAction && (
          <button onClick={onAction} className="font-inter text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-1">
            {action} <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: RecentProduct['status'] }) {
  const cfg: Record<string, string> = {
    active:    'bg-green-900/40 text-green-400 border-green-800/50',
    published: 'bg-green-900/40 text-green-400 border-green-800/50',
    low:       'bg-yellow-900/40 text-yellow-400 border-yellow-800/50',
    pending:   'bg-yellow-900/40 text-yellow-400 border-yellow-800/50',
    out:       'bg-red-900/40 text-red-400 border-red-800/50',
    draft:     'bg-gray-800 text-gray-500 border-gray-700',
    archived:  'bg-gray-800 text-gray-500 border-gray-700',
  };
  const label: Record<string, string> = {
    active: 'Active', published: 'Published', low: 'Low Stock',
    pending: 'Pending', out: 'Out of Stock', draft: 'Draft', archived: 'Archived',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded border font-inter text-[11px] ${cfg[status] ?? cfg.draft}`}>
      {label[status] ?? status}
    </span>
  );
}

export function ProgressRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="font-inter text-xs text-gray-400 w-24 flex-shrink-0">{label}</span>
      <div className="flex-1 bg-gray-800 rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-rajdhani text-sm text-gray-300 w-12 text-right">{value.toLocaleString()}</span>
      <span className="font-inter text-xs text-gray-600 w-8 text-right">{pct}%</span>
    </div>
  );
}

/** Icon mapping for activity types */
const ACTIVITY_ICON: Record<DashboardActivity['type'], { icon: React.ElementType; color: string }> = {
  product_updated:    { icon: Package,      color: 'bg-cyan-900/40 text-cyan-400'    },
  product_created:    { icon: Plus,         color: 'bg-blue-900/40 text-blue-400'    },
  product_deleted:    { icon: XCircle,      color: 'bg-red-900/40 text-red-400'      },
  price_changed:      { icon: DollarSign,   color: 'bg-green-900/40 text-green-400'  },
  inventory_adjusted: { icon: Warehouse,    color: 'bg-orange-900/40 text-orange-400'},
  ai_job:             { icon: Bot,          color: 'bg-purple-900/40 text-purple-400'},
  category_created:   { icon: Tag,          color: 'bg-cyan-900/40 text-cyan-400'    },
  other:              { icon: Activity,     color: 'bg-gray-800 text-gray-400'       },
};

export function ActivityItem({ item }: { item: DashboardActivity }) {
  const { icon: Icon, color } = ACTIVITY_ICON[item.type] ?? ACTIVITY_ICON.other;
  return (
    <div className="flex items-start gap-3 py-3">
      <div className={`p-1.5 rounded-lg flex-shrink-0 ${color}`}><Icon className="w-3.5 h-3.5" /></div>
      <div className="flex-1 min-w-0">
        <p className="font-inter text-sm text-gray-300 leading-snug">{item.description}</p>
        <p className="font-inter text-xs text-gray-600 mt-0.5">{item.timestamp}</p>
      </div>
    </div>
  );
}

export function QuickActionButton({
  icon: Icon, label, description, onClick,
  color = 'bg-[#1a1a1a] border-gray-800 hover:border-gray-600',
}: {
  icon: React.ElementType; label: string; description: string;
  onClick?: () => void; color?: string;
}) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl border transition-all text-left group ${color}`}>
      <div className="p-2 bg-white/5 rounded-lg group-hover:bg-white/10 transition-colors flex-shrink-0">
        <Icon className="w-4 h-4 text-gray-300" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-rajdhani font-semibold text-sm text-white">{label}</p>
        <p className="font-inter text-xs text-gray-600 truncate">{description}</p>
      </div>
      <ChevronRight className="w-4 h-4 text-gray-700 group-hover:text-gray-400 flex-shrink-0 transition-colors" />
    </button>
  );
}

function SystemStatusRow({ name, status }: { name: string; status: SystemStatus['status'] }) {
  const dot   = { operational: 'bg-green-500', degraded: 'bg-yellow-500', offline: 'bg-red-500' }[status];
  const label = { operational: 'Operational', degraded: 'Degraded', offline: 'Offline' }[status];
  const textColor = { operational: 'text-green-400', degraded: 'text-yellow-400', offline: 'text-red-400' }[status];
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-800/50 last:border-0">
      <span className="font-inter text-sm text-gray-300">{name}</span>
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          {status === 'operational' && <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${dot} opacity-40`} />}
          <span className={`relative inline-flex rounded-full h-2 w-2 ${dot}`} />
        </span>
        <span className={`font-inter text-xs ${textColor}`}>{label}</span>
      </div>
    </div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────

function SkeletonCard() {
  return <div className="rounded-xl bg-[#111] border border-gray-800 h-28 animate-pulse" />;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [searchQuery, setSearchQuery]   = useState('');
  const [data, setData]                 = useState<DashboardData | null>(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [lastRefresh, setLastRefresh]   = useState<Date>(new Date());

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    const result = await getDashboardData();
    if (result.error) {
      setError(result.error.message);
    } else {
      setData(result.data);
    }
    setLastRefresh(new Date());
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Derived values (safe-defaults when data is null)
  const stats     = data?.stats;
  const inventory = data?.inventory;
  const aiStatus  = data?.aiStatus;
  const products  = data?.recentProducts  ?? [];
  const activity  = data?.recentActivity  ?? [];
  const sysStatus = data?.systemStatus    ?? [];
  const totalSkus = inventory?.totalSkus ?? 0;

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-orbitron text-2xl sm:text-3xl text-white">Dashboard</h1>
            <p className="font-inter text-sm text-gray-500 mt-1">
              Welcome back, <span className="text-gray-300">Admin</span> · {today}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search products, orders…"
                className="pl-9 pr-4 py-2 bg-[#111] border border-gray-800 rounded-xl font-inter text-sm text-white placeholder-gray-700 focus:outline-none focus:border-gray-600 w-64 transition-colors" />
            </div>
            <button onClick={load} disabled={loading}
              title="Refresh dashboard"
              className="p-2 bg-[#111] border border-gray-800 rounded-xl text-gray-400 hover:text-white hover:border-gray-600 transition-all disabled:opacity-50">
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button className="relative p-2 bg-[#111] border border-gray-800 rounded-xl text-gray-400 hover:text-white hover:border-gray-600 transition-all">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-600 to-blue-700 flex items-center justify-center flex-shrink-0">
              <span className="font-rajdhani font-bold text-sm text-white">A</span>
            </div>
          </div>
        </div>

        {/* ── Error banner ─────────────────────────────────────────────────── */}
        {error && (
          <div className="flex items-center gap-3 px-4 py-3 bg-red-900/20 border border-red-800/40 rounded-xl">
            <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <p className="font-inter text-sm text-red-300 flex-1">{error}</p>
            <button onClick={load} className="font-inter text-xs text-red-400 hover:text-red-300 transition-colors">Retry</button>
          </div>
        )}

        {/* ── Quick Statistics ─────────────────────────────────────────────── */}
        {loading && !data ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0,1,2,3].map(i => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard icon={Package}        value={stats?.totalProducts?.toLocaleString()    ?? '—'} label="Total Products" trend="up"   trendLabel="live"  gradient="from-cyan-700 to-blue-700"    loading={loading} />
            <StatCard icon={Tag}            value={stats?.totalBrands?.toLocaleString()       ?? '—'} label="Brands"        trend="flat" trendLabel="live"  gradient="from-purple-700 to-pink-700"  loading={loading} />
            <StatCard icon={LayoutGrid}     value={stats?.totalCategories?.toLocaleString()   ?? '—'} label="Categories"    trend="flat" trendLabel="live"  gradient="from-emerald-700 to-teal-700" loading={loading} />
            <StatCard icon={AlertTriangle}  value={stats?.lowStockProducts?.toLocaleString()  ?? '—'} label="Low Stock"     trend="down" trendLabel="live"  gradient="from-orange-700 to-red-700"   loading={loading} />
          </div>
        )}

        {/* ── AI Health strip ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Verified',       value: aiStatus?.verified?.toLocaleString()          ?? '—', color: 'text-green-400',  bg: 'border-green-800/40 bg-green-900/10'   },
            { label: 'Needs Review',   value: aiStatus?.pendingReview?.toLocaleString()      ?? '—', color: 'text-yellow-400', bg: 'border-yellow-800/40 bg-yellow-900/10' },
            { label: 'Avg Confidence', value: aiStatus ? `${aiStatus.averageConfidence}%` : '—',     color: 'text-cyan-400',   bg: 'border-cyan-800/40 bg-cyan-900/10'     },
            { label: 'Pending Repair', value: aiStatus?.pendingRepair?.toLocaleString()      ?? '—', color: 'text-orange-400', bg: 'border-orange-800/40 bg-orange-900/10' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`rounded-xl border p-3.5 ${bg}`}>
              <p className="font-inter text-xs text-gray-500 mb-1">{label}</p>
              {loading && !data
                ? <div className="h-6 w-16 bg-white/10 rounded animate-pulse" />
                : <p className={`font-rajdhani font-bold text-xl ${color}`}>{value}</p>
              }
            </div>
          ))}
        </div>

        {/* ── Main grid ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

          {/* Left column (2/3) */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">

            {/* Inventory Overview */}
            <SectionCard title="Inventory Overview" action="View All" onAction={() => onNavigate('products')}>
              <div className="p-5 space-y-3.5">
                {loading && !data ? (
                  [0,1,2,3].map(i => <div key={i} className="h-4 bg-gray-800 rounded animate-pulse" />)
                ) : (
                  <>
                    <ProgressRow label="In Stock"     value={inventory?.inStock     ?? 0} total={totalSkus} color="bg-green-500"  />
                    <ProgressRow label="Low Stock"    value={inventory?.lowStock    ?? 0} total={totalSkus} color="bg-yellow-500" />
                    <ProgressRow label="Out of Stock" value={inventory?.outOfStock  ?? 0} total={totalSkus} color="bg-red-500"    />
                    <ProgressRow label="Reserved"     value={inventory?.reserved    ?? 0} total={totalSkus} color="bg-blue-500"   />
                  </>
                )}
              </div>
              <div className="px-5 pb-4 grid grid-cols-3 gap-3">
                {[
                  { label: 'Total SKUs',    value: inventory?.totalSkus?.toLocaleString()                                                          ?? '—' },
                  { label: 'Total Value',   value: inventory ? `$${inventory.totalInventoryValue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : '—' },
                  { label: 'Avg Price',     value: inventory ? `$${inventory.averagePrice.toFixed(2)}`                                             : '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-[#1a1a1a] rounded-lg p-3 text-center">
                    <p className="font-inter text-xs text-gray-500 mb-0.5">{label}</p>
                    {loading && !data
                      ? <div className="h-5 w-16 bg-gray-700 rounded animate-pulse mx-auto mt-1" />
                      : <p className="font-rajdhani font-bold text-base text-white">{value}</p>}
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Recent Products */}
            <SectionCard title="Recent Products" action="View All" onAction={() => onNavigate('products')}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-800">
                      {['Product', 'Brand', 'Category', 'Stock', 'Status', 'Updated'].map(h => (
                        <th key={h} className="px-4 py-3 text-left font-rajdhani text-xs text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {loading && !data ? (
                      [0,1,2,3,4].map(i => (
                        <tr key={i} className="border-b border-gray-800/40">
                          <td colSpan={6} className="px-4 py-3"><div className="h-4 bg-gray-800 rounded animate-pulse" /></td>
                        </tr>
                      ))
                    ) : products.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-8 text-center font-inter text-sm text-gray-600">No products yet.</td></tr>
                    ) : products.map(product => (
                      <tr key={product.id} className="border-b border-gray-800/40 hover:bg-[#1a1a1a]/60 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {product.image
                              ? <img src={product.image} alt={product.name} className="w-8 h-8 rounded-lg object-cover bg-gray-800 flex-shrink-0" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                              : <div className="w-8 h-8 rounded-lg bg-gray-800 flex-shrink-0" />}
                            <span className="font-inter text-sm text-white truncate max-w-[160px]">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-inter text-sm text-gray-400 whitespace-nowrap">{product.brand}</td>
                        <td className="px-4 py-3 font-inter text-sm text-gray-400 whitespace-nowrap">{product.category}</td>
                        <td className="px-4 py-3 font-rajdhani text-sm text-gray-300">{product.stock}</td>
                        <td className="px-4 py-3"><StatusBadge status={product.status} /></td>
                        <td className="px-4 py-3 font-inter text-xs text-gray-600 whitespace-nowrap">{product.updatedAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>

            {/* AI Operations */}
            <SectionCard title="AI Operations" action="Manage" onAction={() => onNavigate('ai-operations')}>
              <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: Clock,       label: 'Pending Review',  value: aiStatus?.pendingReview?.toString()  ?? '—', color: 'text-yellow-400', bg: 'bg-yellow-900/20 border-yellow-800/40' },
                  { icon: RefreshCw,   label: 'Running Jobs',    value: aiStatus?.runningJobs?.toString()    ?? '—', color: 'text-blue-400',   bg: 'bg-blue-900/20 border-blue-800/40'    },
                  { icon: CheckCircle, label: 'Completed Today', value: aiStatus?.completedToday?.toString() ?? '—', color: 'text-green-400',  bg: 'bg-green-900/20 border-green-800/40'  },
                  { icon: XCircle,     label: 'Failed',          value: aiStatus?.failedJobs?.toString()     ?? '—', color: 'text-red-400',    bg: 'bg-red-900/20 border-red-800/40'      },
                ].map(({ icon: Icon, label, value, color, bg }) => (
                  <div key={label} className={`rounded-xl border p-3.5 ${bg}`}>
                    <Icon className={`w-4 h-4 ${color} mb-2`} />
                    {loading && !data
                      ? <div className="h-7 w-10 bg-white/10 rounded animate-pulse mb-1" />
                      : <p className={`font-rajdhani font-bold text-2xl ${color}`}>{value}</p>}
                    <p className="font-inter text-xs text-gray-500 mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
              {/* Running job strip */}
              {(aiStatus?.runningJobs ?? 0) > 0 && (
                <div className="px-5 pb-4">
                  <div className="bg-[#1a1a1a] rounded-xl border border-blue-800/30 p-3 flex items-center gap-3">
                    <RefreshCw className="w-4 h-4 text-blue-400 animate-spin flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-inter text-sm text-white">{aiStatus!.runningJobs} job{aiStatus!.runningJobs > 1 ? 's' : ''} currently running</p>
                      <div className="mt-1.5 bg-gray-800 rounded-full h-1.5 overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full animate-pulse" style={{ width: '60%' }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </SectionCard>

          </div>

          {/* Right column (1/3) */}
          <div className="space-y-4 sm:space-y-6">

            {/* Quick Actions */}
            <SectionCard title="Quick Actions">
              <div className="p-3 space-y-1">
                <QuickActionButton icon={Plus}          label="Add Product"      description="Create a new catalog entry"       onClick={() => onNavigate('products')}       />
                <QuickActionButton icon={Upload}        label="Import Catalog"   description="Bulk import from CSV or JSON"     />
                <QuickActionButton icon={Bot}           label="Run AI Research"  description="Start a batch repair job"         onClick={() => onNavigate('ai-operations')}  />
                <QuickActionButton icon={ShoppingCart}  label="View Orders"      description="Manage customer orders"           onClick={() => onNavigate('orders')}         />
                <QuickActionButton icon={Warehouse}     label="Manage Inventory" description="Stock levels and adjustments"    onClick={() => onNavigate('products')}       />
                <QuickActionButton icon={Layers}        label="Manage Brands"    description="Brand catalog management"        />
              </div>
            </SectionCard>

            {/* Recent Activity */}
            <SectionCard title="Recent Activity">
              {loading && !data ? (
                <div className="px-4 py-2 space-y-3">
                  {[0,1,2,3].map(i => <div key={i} className="h-10 bg-gray-800 rounded animate-pulse" />)}
                </div>
              ) : activity.length === 0 ? (
                <p className="px-4 py-6 font-inter text-sm text-gray-600 text-center">No recent activity.</p>
              ) : (
                <div className="px-4 divide-y divide-gray-800/50">
                  {activity.map(item => <ActivityItem key={item.id} item={item} />)}
                </div>
              )}
            </SectionCard>

            {/* System Status */}
            <SectionCard title="System Status">
              {loading && !data ? (
                <div className="px-5 py-2 space-y-2.5">
                  {[0,1,2,3,4].map(i => <div key={i} className="h-6 bg-gray-800 rounded animate-pulse" />)}
                </div>
              ) : (
                <>
                  <div className="px-5 py-2">
                    {sysStatus.map(s => <SystemStatusRow key={s.service} name={s.service} status={s.status} />)}
                  </div>
                  <div className="px-5 py-3 border-t border-gray-800">
                    <p className="font-inter text-xs text-gray-600">
                      Last checked <span className="text-gray-500">{lastRefresh.toLocaleTimeString()}</span>
                    </p>
                  </div>
                </>
              )}
            </SectionCard>

          </div>
        </div>

        {/* ── Footer strip ──────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-800/50">
          <p className="font-inter text-xs text-gray-700">Gaming Gear Admin Platform · PIM v1.0</p>
          <div className="flex items-center gap-4">
            <span className="font-inter text-xs text-gray-700">
              DB: <span className={sysStatus.find(s => s.service === 'Database')?.status === 'operational' ? 'text-green-600' : 'text-yellow-600'}>
                {sysStatus.find(s => s.service === 'Database')?.status === 'operational' ? 'Connected' : 'Degraded'}
              </span>
            </span>
            <span className="font-inter text-xs text-gray-700">AI: <span className="text-green-600">Online</span></span>
          </div>
        </div>

      </div>
    </div>
  );
}
