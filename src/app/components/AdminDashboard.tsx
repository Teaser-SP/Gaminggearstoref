import { useState, useEffect } from 'react';
import {
  Shield, Package, Tag, ShoppingCart, Users, Mail,
  Database, Settings, Activity, LogOut, BarChart3, TrendingUp,
  Calendar, Lock, RefreshCw, Bot, Wrench, Zap
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { destroyAdminSession, validateAdminSession } from '../utils/adminSecurity';
import { getAllProducts } from '../utils/api';
import { supabase } from '../../lib/supabase';
import { migrateFullCatalog } from '../../utils/migrateCatalog';
import { repairCatalog } from '../../utils/repairMigration';
import { generateMissingSpecs } from '../../utils/generateMissingSpecs';

interface AdminDashboardProps {
  onLogout: () => void;
  onNavigate: (section: AdminSection) => void;
}

export type AdminSection =
  | 'dashboard'
  | 'products'
  | 'coupons'
  | 'orders'
  | 'users'
  | 'emails'
  | 'database'
  | 'settings'
  | 'logs'
  | 'calendar'
  | 'security'
  | 'ai-discovery'
  | 'product-verification'
  | 'repair-engine'
  | 'batch-repair';

export function AdminDashboard({ onLogout, onNavigate }: AdminDashboardProps) {
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalUsers: 0,
    totalProducts: 0,
    activeCoupons: 0,
    totalRevenue: 0,
    pendingOrders: 0,
  });
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    // Validate session on mount
    if (!validateAdminSession()) {
      toast.error('Session expired. Please login again.', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
        },
      });
      onLogout();
      return;
    }

    loadStats();

    // Auto-refresh stats every 5 seconds if enabled
    if (autoRefresh) {
      const interval = setInterval(() => {
        if (validateAdminSession()) {
          loadStats();
        } else {
          onLogout();
        }
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadStats = async () => {
    // Run all Supabase count queries in parallel.
    // Active coupons remain localStorage-based until coupons are migrated to Supabase.
    const [
      ordersResult,
      usersResult,
      revenueResult,
      pendingResult,
      productsResult,
    ] = await Promise.allSettled([
      // Total order count
      supabase.from('orders').select('*', { count: 'exact', head: true }),
      // Registered user count
      supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
      // Total revenue: SUM(final_amount)
      supabase.from('orders').select('final_amount'),
      // Pending orders count
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      // Product count via existing loader (handles specs/images join)
      getAllProducts(),
    ]);

    const totalOrders =
      ordersResult.status === 'fulfilled' ? (ordersResult.value.count ?? 0) : 0;

    const totalUsers =
      usersResult.status === 'fulfilled' ? (usersResult.value.count ?? 0) : 0;

    const totalRevenue =
      revenueResult.status === 'fulfilled' && revenueResult.value.data
        ? revenueResult.value.data.reduce(
            (sum: number, row: { final_amount: string | number }) =>
              sum + Number(row.final_amount),
            0,
          )
        : 0;

    const pendingOrders =
      pendingResult.status === 'fulfilled' ? (pendingResult.value.count ?? 0) : 0;

    const totalProducts =
      productsResult.status === 'fulfilled' ? productsResult.value.length : 0;

    // Coupons still localStorage-based — migrated in a later phase
    const coupons = JSON.parse(localStorage.getItem('coupons') || '[]');
    const activeCoupons = coupons.filter((c: any) => c.active).length;

    setStats({ totalOrders, totalUsers, totalProducts, activeCoupons, totalRevenue, pendingOrders });
  };

  const handleLogout = () => {
    destroyAdminSession();
    toast.success('Admin logged out successfully', {
      style: {
        background: '#ff0000',
        color: '#fff',
        fontWeight: 'bold',
        border: 'none',
      },
    });
    onLogout();
  };

  const menuItems = [
    { id: 'products' as AdminSection, icon: Package, label: 'Products', description: 'Manage inventory', color: 'from-blue-600 to-cyan-500' },
    { id: 'coupons' as AdminSection, icon: Tag, label: 'Coupons', description: 'Discount codes', color: 'from-purple-600 to-pink-500' },
    { id: 'orders' as AdminSection, icon: ShoppingCart, label: 'Orders', description: 'View all orders', color: 'from-green-600 to-emerald-500' },
    { id: 'users' as AdminSection, icon: Users, label: 'Users', description: 'Manage customers', color: 'from-orange-600 to-yellow-500' },
    { id: 'ai-discovery' as AdminSection, icon: Bot, label: 'AI Discovery', description: 'Auto product finder', color: 'from-purple-600 to-pink-600' },
    { id: 'product-verification' as AdminSection, icon: Shield, label: 'Data Quality', description: 'Verify product data', color: 'from-cyan-600 to-teal-500' },
    { id: 'repair-engine' as AdminSection, icon: Wrench, label: 'Repair Engine', description: 'Auto-heal catalog', color: 'from-orange-600 to-red-500' },
    { id: 'batch-repair' as AdminSection, icon: Zap, label: 'Batch Repair', description: 'Export → ChatGPT → Import', color: 'from-cyan-600 to-green-500' },
    { id: 'calendar' as AdminSection, icon: Calendar, label: 'Calendar', description: 'Order scheduling', color: 'from-cyan-600 to-blue-500' },
    { id: 'security' as AdminSection, icon: Lock, label: 'Security', description: 'Firewall & logs', color: 'from-red-600 to-rose-500' },
    { id: 'emails' as AdminSection, icon: Mail, label: 'Messages', description: 'Contact messages', color: 'from-pink-600 to-rose-500' },
    { id: 'database' as AdminSection, icon: Database, label: 'Database', description: 'Data management', color: 'from-indigo-600 to-violet-500' },
    { id: 'settings' as AdminSection, icon: Settings, label: 'Settings', description: 'Site config', color: 'from-gray-600 to-slate-500' },
    { id: 'logs' as AdminSection, icon: Activity, label: 'Logs', description: 'Activity history', color: 'from-teal-600 to-cyan-500' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Shield className="w-10 h-10 text-red-600 animate-pulse" />
              <h1 className="font-orbitron text-3xl sm:text-4xl text-white">Admin Control Panel</h1>
            </div>
            <p className="text-gray-400 font-inter">Complete system management and oversight</p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setAutoRefresh(!autoRefresh);
                toast.success(`Auto-refresh ${!autoRefresh ? 'enabled' : 'disabled'}`, {
                  style: {
                    background: '#00ffff',
                    color: '#000',
                    fontWeight: 'bold',
                  },
                });
              }}
              className={`px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 active:scale-95 flex items-center gap-2 ${
                autoRefresh 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : 'bg-gray-600 hover:bg-gray-700 text-white'
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
              {autoRefresh ? 'Auto-Refresh ON' : 'Auto-Refresh OFF'}
            </button>
            <button
              onClick={async () => {
                toast.info('Running catalog migration... check console for progress.');
                try {
                  await migrateFullCatalog();
                  toast.success('Catalog migration complete! Check console for results.');
                } catch (err: any) {
                  toast.error(`Migration failed: ${err.message}`);
                }
              }}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-purple-700 active:scale-95 flex items-center gap-2"
            >
              Run Catalog Migration
            </button>
            <button
              onClick={async () => {
                toast.info('Running repair migration... check console for progress.');
                try {
                  await repairCatalog();
                  toast.success('Repair migration complete! Check console for results.');
                } catch (err: any) {
                  toast.error(`Repair failed: ${err.message}`);
                }
              }}
              className="bg-yellow-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-yellow-700 active:scale-95 flex items-center gap-2"
            >
              Repair Specs & Images
            </button>
            <button
              onClick={async () => {
                toast.info('Generating missing specs... check console for progress.');
                try {
                  await generateMissingSpecs();
                  toast.success('Spec generation complete! Check console for results.');
                } catch (err: any) {
                  toast.error(`Spec generation failed: ${err.message}`);
                }
              }}
              className="bg-green-700 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-green-800 active:scale-95 flex items-center gap-2"
            >
              Generate Missing Specs
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-red-700 active:scale-95 flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-gradient-to-br from-cyan-600 to-blue-600 rounded-xl p-6 shadow-[0_0_20px_rgba(0,255,255,0.3)]">
            <div className="flex items-center justify-between mb-2">
              <BarChart3 className="w-8 h-8 text-white" />
              <TrendingUp className="w-5 h-5 text-green-300" />
            </div>
            <h3 className="font-rajdhani text-4xl text-white mb-1">{stats.totalOrders}</h3>
            <p className="text-cyan-100 font-inter text-sm">Total Orders</p>
          </div>

          <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl p-6 shadow-[0_0_20px_rgba(168,85,247,0.3)]">
            <div className="flex items-center justify-between mb-2">
              <Users className="w-8 h-8 text-white" />
              <TrendingUp className="w-5 h-5 text-green-300" />
            </div>
            <h3 className="font-rajdhani text-4xl text-white mb-1">{stats.totalUsers}</h3>
            <p className="text-purple-100 font-inter text-sm">Registered Users</p>
          </div>

          <div className="bg-gradient-to-br from-orange-600 to-red-600 rounded-xl p-6 shadow-[0_0_20px_rgba(255,100,0,0.3)]">
            <div className="flex items-center justify-between mb-2">
              <Package className="w-8 h-8 text-white" />
              <Activity className="w-5 h-5 text-green-300" />
            </div>
            <h3 className="font-rajdhani text-4xl text-white mb-1">{stats.totalProducts}</h3>
            <p className="text-orange-100 font-inter text-sm">Products Listed</p>
          </div>

          <div className="bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl p-6 shadow-[0_0_20px_rgba(34,197,94,0.3)]">
            <div className="flex items-center justify-between mb-2">
              <Tag className="w-8 h-8 text-white" />
              <Activity className="w-5 h-5 text-yellow-300" />
            </div>
            <h3 className="font-rajdhani text-4xl text-white mb-1">{stats.activeCoupons}</h3>
            <p className="text-green-100 font-inter text-sm">Active Coupons</p>
          </div>
        </div>

        {/* Revenue and Quick Stats */}
        <div className="bg-[#1a1a1a] rounded-xl p-6 border border-cyan-400 shadow-[0_0_20px_rgba(0,255,255,0.2)] mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="font-rajdhani text-2xl text-cyan-400 mb-1">Total Revenue</h2>
              <p className="font-orbitron text-4xl text-white">${stats.totalRevenue.toFixed(2)}</p>
            </div>
            <div className="flex gap-4">
              <div className="text-center">
                <p className="text-gray-400 font-inter text-sm mb-1">Pending Orders</p>
                <p className="font-rajdhani text-2xl text-yellow-400">{stats.pendingOrders}</p>
              </div>
              <div className="text-center">
                <p className="text-gray-400 font-inter text-sm mb-1">Completed</p>
                <p className="font-rajdhani text-2xl text-green-400">{stats.totalOrders - stats.pendingOrders}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Management Sections */}
        <div className="bg-[#1a1a1a] rounded-xl p-6 border border-red-600 shadow-[0_0_20px_rgba(255,0,0,0.2)]">
          <h2 className="font-rajdhani text-2xl text-red-400 mb-6">Management Sections</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`bg-gradient-to-br ${item.color} rounded-xl p-6 text-left transition-all duration-300 hover:scale-105 hover:shadow-[0_0_25px_rgba(255,255,255,0.3)] active:scale-95 group`}
              >
                <item.icon className="w-10 h-10 text-white mb-3 group-hover:scale-110 transition-transform" />
                <h3 className="font-rajdhani text-xl text-white mb-1">{item.label}</h3>
                <p className="text-gray-200 font-inter text-sm opacity-90">{item.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 bg-[#1a1a1a] rounded-xl p-6 border border-yellow-600 shadow-[0_0_20px_rgba(255,255,0,0.1)]">
          <h2 className="font-rajdhani text-xl text-yellow-400 mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('ai-discovery')}
              className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:from-purple-700 hover:to-pink-700 active:scale-95 flex items-center gap-2"
            >
              <Bot className="w-5 h-5" />
              🤖 AI Discovery
            </button>
            <button
              onClick={() => onNavigate('products')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-blue-700 active:scale-95"
            >
              + Add Product
            </button>
            <button
              onClick={() => onNavigate('coupons')}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-purple-700 active:scale-95"
            >
              + Create Coupon
            </button>
            <button
              onClick={() => onNavigate('orders')}
              className="bg-green-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-green-700 active:scale-95"
            >
              View Orders
            </button>
            <button
              onClick={() => onNavigate('database')}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-indigo-700 active:scale-95"
            >
              Export Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}