import { useState, useEffect } from 'react';
import {
  Shield, Package, Tag, ShoppingCart, Users, Mail,
  Database, Settings, Activity, LogOut, BarChart3, TrendingUp,
  Calendar, Lock, RefreshCw, Bot, Zap, ChevronRight,
  CheckCircle, AlertTriangle, Wrench, BarChart2,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { destroyAdminSession, validateAdminSession } from '../utils/adminSecurity';
import { supabase } from '../../lib/supabase';
import { DashboardPage } from './DashboardPage';

interface AdminDashboardProps {
  onLogout: () => void;
  onNavigate: (section: AdminSection) => void;
}

export type AdminSection =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'coupons'
  | 'orders'
  | 'users'
  | 'emails'
  | 'database'
  | 'settings'
  | 'logs'
  | 'calendar'
  | 'security'
  | 'ai-operations'
  | 'batch-repair';

// ─── Navigation structure ──────────────────────────────────────────────────────

const NAV_GROUPS = [
  {
    label: 'Catalog',
    items: [
      { id: 'products'   as AdminSection, icon: Package,  label: 'Products',   description: 'Manage & review catalog' },
      { id: 'categories' as AdminSection, icon: Tag,      label: 'Categories', description: 'Category definitions' },
    ],
  },
  {
    label: 'AI Operations',
    items: [
      { id: 'ai-operations' as AdminSection, icon: Bot,     label: 'AI Operations', description: 'Jobs, health & settings' },
      { id: 'batch-repair'  as AdminSection, icon: Zap,     label: 'Manual Repair',  description: 'Export → ChatGPT → Import' },
    ],
  },
  {
    label: 'Commerce',
    items: [
      { id: 'orders'  as AdminSection, icon: ShoppingCart, label: 'Orders',  description: 'View & manage orders' },
      { id: 'coupons' as AdminSection, icon: Tag,          label: 'Coupons', description: 'Discount codes' },
    ],
  },
  {
    label: 'Users',
    items: [
      { id: 'users' as AdminSection, icon: Users, label: 'Users', description: 'Customer accounts' },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'database' as AdminSection, icon: Database,  label: 'Database',  description: 'Data management' },
      { id: 'logs'     as AdminSection, icon: Activity,  label: 'Logs',      description: 'Activity history' },
      { id: 'security' as AdminSection, icon: Lock,      label: 'Security',  description: 'Firewall & logs' },
      { id: 'settings' as AdminSection, icon: Settings,  label: 'Settings',  description: 'Site config' },
      { id: 'calendar' as AdminSection, icon: Calendar,  label: 'Calendar',  description: 'Order scheduling' },
      { id: 'emails'   as AdminSection, icon: Mail,      label: 'Emails',    description: 'Contact messages' },
    ],
  },
] as const;

// ─── Component ─────────────────────────────────────────────────────────────────

export function AdminDashboard({ onLogout, onNavigate }: AdminDashboardProps) {
  const [stats, setStats] = useState({
    // Business KPIs
    totalOrders:   0,
    totalUsers:    0,
    totalProducts: 0,
    totalRevenue:  0,
    pendingOrders: 0,
    // AI catalog KPIs
    productsVerified: 0,
    productsNeedingReview: 0,
    avgConfidence: 0,
    pendingRepairs: 0,
  });
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!validateAdminSession()) {
      toast.error('Session expired. Please login again.');
      onLogout();
      return;
    }
    loadStats();
    if (autoRefresh) {
      const interval = setInterval(() => {
        if (validateAdminSession()) loadStats();
        else onLogout();
      }, 30_000); // 30s — reduced from 5s to lower DB load
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadStats = async () => {
    setLoading(true);
    const [
      ordersResult,
      usersResult,
      revenueResult,
      pendingResult,
      catalogResult,
    ] = await Promise.allSettled([
      supabase.from('orders').select('*', { count: 'exact', head: true }),
      supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('final_amount'),
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      // Fetch AI quality stats in one query
      supabase.from('products').select('verification_status, overall_confidence, repair_status'),
    ]);

    const totalOrders  = ordersResult.status  === 'fulfilled' ? (ordersResult.value.count  ?? 0) : 0;
    const totalUsers   = usersResult.status   === 'fulfilled' ? (usersResult.value.count   ?? 0) : 0;
    const pendingOrders= pendingResult.status === 'fulfilled' ? (pendingResult.value.count ?? 0) : 0;
    const totalRevenue = revenueResult.status === 'fulfilled' && revenueResult.value.data
      ? revenueResult.value.data.reduce((s: number, r: { final_amount: string | number }) => s + Number(r.final_amount), 0)
      : 0;

    // AI KPIs from products table
    let totalProducts = 0, productsVerified = 0, productsNeedingReview = 0;
    let confidenceSum = 0, pendingRepairs = 0;
    if (catalogResult.status === 'fulfilled' && catalogResult.value.data) {
      const rows = catalogResult.value.data as { verification_status: string; overall_confidence: number; repair_status: string }[];
      totalProducts         = rows.length;
      productsVerified      = rows.filter(r => r.verification_status === 'verified').length;
      productsNeedingReview = rows.filter(r => r.verification_status === 'needs_review').length;
      pendingRepairs        = rows.filter(r => r.repair_status === 'pending' || r.repair_status === 'failed').length;
      confidenceSum         = rows.reduce((s, r) => s + (r.overall_confidence ?? 0), 0);
    }
    const avgConfidence = totalProducts > 0 ? Math.round(confidenceSum / totalProducts) : 0;

    setStats({ totalOrders, totalUsers, totalProducts, totalRevenue, pendingOrders,
               productsVerified, productsNeedingReview, avgConfidence, pendingRepairs });
    setLoading(false);
  };

  const handleLogout = () => {
    destroyAdminSession();
    toast.success('Logged out.');
    onLogout();
  };

  // ─── KPI card helper ────────────────────────────────────────────────────────

  const KpiCard = ({
    label, value, sub, icon: Icon, gradient, shadow,
  }: { label: string; value: string | number; sub?: string; icon: React.ElementType; gradient: string; shadow: string }) => (
    <div className={`bg-gradient-to-br ${gradient} rounded-xl p-5 shadow-[${shadow}]`}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-white/80 font-inter text-sm">{label}</p>
        <Icon className="w-5 h-5 text-white/60" />
      </div>
      <p className="font-rajdhani text-3xl text-white font-bold">{loading ? '—' : value}</p>
      {sub && <p className="text-white/50 font-inter text-xs mt-0.5">{sub}</p>}
    </div>
  );

  return (
    <DashboardPage onNavigate={onNavigate} />
  );

  // ── Legacy render kept for reference — replaced by DashboardPage ──────────
  // eslint-disable-next-line no-unreachable
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-red-500" />
            <div>
              <h1 className="font-orbitron text-2xl sm:text-3xl text-white">Admin Panel</h1>
              <p className="text-gray-500 font-inter text-xs mt-0.5">AI-Powered Catalog Management</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setAutoRefresh(v => !v); }}
              title={autoRefresh ? 'Auto-refresh on (30s)' : 'Auto-refresh off'}
              className={`p-2 rounded-lg transition-all ${autoRefresh ? 'bg-green-900/40 text-green-400' : 'bg-gray-800 text-gray-500'}`}
            >
              <RefreshCw className={`w-4 h-4 ${autoRefresh && loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>

        {/* ── Business KPIs ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <KpiCard label="Total Orders"   value={stats.totalOrders}   icon={ShoppingCart} gradient="from-cyan-700 to-blue-700"    shadow="0_0_20px_rgba(0,200,255,0.2)" />
          <KpiCard label="Registered Users" value={stats.totalUsers} icon={Users}        gradient="from-purple-700 to-pink-700"  shadow="0_0_20px_rgba(168,85,247,0.2)" />
          <KpiCard label="Products"       value={stats.totalProducts} icon={Package}     gradient="from-orange-700 to-red-700"   shadow="0_0_20px_rgba(255,100,0,0.2)" />
          <KpiCard label="Revenue"        value={`$${stats.totalRevenue.toFixed(0)}`} sub={`${stats.pendingOrders} pending`} icon={BarChart3} gradient="from-green-700 to-emerald-700" shadow="0_0_20px_rgba(34,197,94,0.2)" />
        </div>

        {/* ── AI Catalog KPIs ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <div className="bg-[#111] border border-green-800/40 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <p className="text-gray-500 font-inter text-xs">Verified</p>
            </div>
            <p className={`font-rajdhani text-2xl font-bold text-green-400`}>{loading ? '—' : stats.productsVerified}</p>
          </div>
          <div className="bg-[#111] border border-yellow-800/40 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
              <p className="text-gray-500 font-inter text-xs">Needs Review</p>
            </div>
            <p className="font-rajdhani text-2xl font-bold text-yellow-400">{loading ? '—' : stats.productsNeedingReview}</p>
          </div>
          <div className="bg-[#111] border border-cyan-800/40 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <BarChart2 className="w-4 h-4 text-cyan-400" />
              <p className="text-gray-500 font-inter text-xs">Avg Confidence</p>
            </div>
            <p className={`font-rajdhani text-2xl font-bold ${stats.avgConfidence >= 85 ? 'text-green-400' : stats.avgConfidence >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
              {loading ? '—' : `${stats.avgConfidence}%`}
            </p>
          </div>
          <div className="bg-[#111] border border-orange-800/40 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Wrench className="w-4 h-4 text-orange-400" />
              <p className="text-gray-500 font-inter text-xs">Pending Repairs</p>
            </div>
            <p className="font-rajdhani text-2xl font-bold text-orange-400">{loading ? '—' : stats.pendingRepairs}</p>
          </div>
        </div>

        {/* ── Navigation groups ────────────────────────────────────────────── */}
        <div className="space-y-6">
          {NAV_GROUPS.map(group => (
            <div key={group.label}>
              <p className="font-inter text-xs text-gray-600 uppercase tracking-widest mb-3 px-1">{group.label}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                {group.items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className="flex items-center gap-3 px-4 py-3 bg-[#111] border border-gray-800 rounded-xl hover:border-gray-600 hover:bg-[#1a1a1a] transition-all text-left group"
                  >
                    <item.icon className="w-5 h-5 text-gray-400 group-hover:text-white flex-shrink-0 transition-colors" />
                    <div className="flex-1 min-w-0">
                      <p className="font-rajdhani font-semibold text-sm text-white">{item.label}</p>
                      <p className="font-inter text-xs text-gray-600 truncate">{item.description}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-700 group-hover:text-gray-400 flex-shrink-0 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
