import { useState, useEffect } from 'react';
import { Database, Download, Trash2, RefreshCw, HardDrive, Users, Package, ShoppingCart, Tag } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { getAllProducts } from '../utils/api';

const API_BASE = "https://estallwaietqisfobttt.supabase.co/rest/v1";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk";
const sbHeaders = { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` };

async function fetchCount(table: string): Promise<number> {
  try {
    const res = await fetch(`${API_BASE}/${table}?select=id`, {
      headers: { ...sbHeaders, Prefer: "count=exact", "Range-Unit": "items", Range: "0-0" },
    });
    const countHeader = res.headers.get("content-range");
    if (countHeader) {
      const total = countHeader.split("/")[1];
      if (total && total !== "*") return parseInt(total, 10);
    }
    const data = await res.json();
    return Array.isArray(data) ? data.length : 0;
  } catch {
    return 0;
  }
}

interface DatabaseManagementProps {
  onBack: () => void;
}

interface SupabaseCounts {
  products: number;
  brands: number;
  categories: number;
  product_specs: number;
  product_images: number;
}

export function DatabaseManagement({ onBack }: DatabaseManagementProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [isLoadingCounts, setIsLoadingCounts] = useState(true);
  const [supabaseCounts, setSupabaseCounts] = useState<SupabaseCounts>({
    products: 0, brands: 0, categories: 0, product_specs: 0, product_images: 0,
  });

  useEffect(() => {
    loadSupabaseCounts();
  }, []);

  const loadSupabaseCounts = async () => {
    setIsLoadingCounts(true);
    const [products, brands, categories, product_specs, product_images] = await Promise.all([
      fetchCount("products"),
      fetchCount("brands"),
      fetchCount("categories"),
      fetchCount("product_specs"),
      fetchCount("product_images"),
    ]);
    setSupabaseCounts({ products, brands, categories, product_specs, product_images });
    setIsLoadingCounts(false);
  };

  const exportAllData = async () => {
    setIsExporting(true);
    try {
      const products = await getAllProducts();
      const allData = {
        users: JSON.parse(localStorage.getItem('users') || '[]'),
        products,
        orders: JSON.parse(localStorage.getItem('orders') || '[]'),
        coupons: JSON.parse(localStorage.getItem('coupons') || '[]'),
        logs: JSON.parse(localStorage.getItem('adminLogs') || '[]'),
        cart: JSON.parse(localStorage.getItem('cart') || '[]'),
        exportDate: new Date().toISOString(),
      };
      const dataStr = JSON.stringify(allData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `database-backup-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Database exported successfully!', { style: { background: '#00ff00', color: '#000', fontWeight: 'bold', border: 'none' } });
    } catch (error) {
      toast.error('Error exporting database', { style: { background: '#ff0000', color: '#fff', fontWeight: 'bold', border: 'none' } });
    } finally {
      setIsExporting(false);
    }
  };

  const clearAllData = () => {
    if (window.confirm('⚠️ WARNING: This will delete all localStorage data (users, orders, coupons, logs, cart). Products are stored in Supabase and will NOT be deleted. Are you absolutely sure?')) {
      if (window.confirm('This is your final warning. Click OK to permanently delete localStorage data.')) {
        localStorage.removeItem('users');
        localStorage.removeItem('orders');
        localStorage.removeItem('coupons');
        localStorage.removeItem('adminLogs');
        localStorage.removeItem('cart');
        toast.success('localStorage data cleared', { style: { background: '#ff0000', color: '#fff', fontWeight: 'bold', border: 'none' } });
      }
    }
  };

  const clearSpecificData = (type: string) => {
    if (window.confirm(`Are you sure you want to clear all ${type} data?`)) {
      localStorage.removeItem(type);
      toast.success(`${type} data cleared`, { style: { background: '#00ff00', color: '#000', fontWeight: 'bold', border: 'none' } });
    }
  };

  const getDataCount = (key: string) => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(data) ? data.length : 0;
    } catch {
      return 0;
    }
  };

  const getDataSize = (key: string) => {
    const data = localStorage.getItem(key);
    if (!data) return '0 KB';
    return (new Blob([data]).size / 1024).toFixed(2) + ' KB';
  };

  const localDatabases = [
    { key: 'users', label: 'Users', icon: Users, color: 'from-purple-600 to-pink-600', source: 'localStorage' },
    { key: 'orders', label: 'Orders', icon: ShoppingCart, color: 'from-green-600 to-emerald-600', source: 'localStorage' },
    { key: 'coupons', label: 'Coupons', icon: Tag, color: 'from-orange-600 to-red-600', source: 'localStorage' },
    { key: 'adminLogs', label: 'Activity Logs', icon: Database, color: 'from-teal-600 to-cyan-600', source: 'localStorage' },
  ];

  const totalLocalRecords = localDatabases.reduce((acc, db) => acc + getDataCount(db.key), 0);
  const totalSupabaseRecords = supabaseCounts.products + supabaseCounts.brands + supabaseCounts.categories + supabaseCounts.product_specs + supabaseCounts.product_images;

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-8 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="bg-red-600 text-white p-3 rounded-lg hover:bg-red-700 transition-colors">←</button>
            <div>
              <h1 className="font-orbitron text-3xl text-white flex items-center gap-3">
                <Database className="w-10 h-10 text-indigo-500" />
                Database Management
              </h1>
              <p className="text-gray-400 font-inter text-sm mt-1">Manage and export all system data</p>
            </div>
          </div>
          <button
            onClick={loadSupabaseCounts}
            disabled={isLoadingCounts}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold flex items-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingCounts ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Supabase Tables */}
        <div className="bg-[#1a1a1a] rounded-xl p-6 border border-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.3)] mb-8">
          <h2 className="font-rajdhani text-2xl text-indigo-400 mb-6 flex items-center gap-2">
            <Package className="w-6 h-6" />
            Supabase PostgreSQL Tables
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {(Object.entries(supabaseCounts) as [keyof SupabaseCounts, number][]).map(([table, count]) => (
              <div key={table} className="bg-[#2a2a2a] rounded-lg p-4 border border-indigo-800">
                <p className="text-gray-400 font-inter text-xs mb-1 capitalize">{table.replace(/_/g, ' ')}</p>
                <p className="font-rajdhani text-2xl text-indigo-300">
                  {isLoadingCounts ? '—' : count}
                </p>
                <p className="text-gray-500 font-inter text-xs mt-1">rows</p>
              </div>
            ))}
          </div>
        </div>

        {/* Global Actions */}
        <div className="bg-gradient-to-br from-indigo-900/40 to-purple-900/40 rounded-xl p-6 border border-indigo-500 shadow-[0_0_30px_rgba(99,102,241,0.3)] mb-8">
          <h2 className="font-rajdhani text-2xl text-white mb-4 flex items-center gap-2">
            <HardDrive className="w-6 h-6 text-indigo-400" />
            Global Database Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={exportAllData}
              disabled={isExporting}
              className="bg-gradient-to-r from-green-600 to-emerald-600 text-white py-4 px-6 rounded-lg font-rajdhani font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(0,255,0,0.5)] flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-6 h-6" />
              {isExporting ? 'Exporting...' : 'Export All Data'}
            </button>
            <button
              onClick={clearAllData}
              className="bg-gradient-to-r from-red-600 to-rose-600 text-white py-4 px-6 rounded-lg font-rajdhani font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,0,0,0.5)] flex items-center justify-center gap-3"
            >
              <Trash2 className="w-6 h-6" />
              Clear localStorage Data
            </button>
          </div>
          <p className="text-gray-500 font-inter text-xs mt-3">
            Note: Products, brands, categories, specs and images are stored in Supabase and are not affected by clear operations.
          </p>
        </div>

        {/* localStorage Tables */}
        <div className="bg-[#1a1a1a] rounded-xl p-6 border border-cyan-600 shadow-[0_0_20px_rgba(0,255,255,0.2)]">
          <h2 className="font-rajdhani text-2xl text-cyan-400 mb-6">localStorage Tables</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {localDatabases.map((db) => (
              <div key={db.key} className={`bg-gradient-to-br ${db.color} rounded-xl p-6 shadow-[0_0_15px_rgba(255,255,255,0.1)] hover:shadow-[0_0_25px_rgba(255,255,255,0.2)] transition-all`}>
                <div className="flex items-center justify-between mb-4">
                  <db.icon className="w-10 h-10 text-white" />
                </div>
                <h3 className="font-orbitron text-xl text-white mb-2">{db.label}</h3>
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-white/80 font-inter text-sm">Records:</span>
                    <span className="font-rajdhani text-xl text-white">{getDataCount(db.key)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-white/80 font-inter text-sm">Size:</span>
                    <span className="font-rajdhani text-lg text-white">{getDataSize(db.key)}</span>
                  </div>
                </div>
                <button
                  onClick={() => clearSpecificData(db.key)}
                  className="w-full bg-black/30 text-white py-2 px-4 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-black/50 flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear {db.label}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Storage Info */}
        <div className="mt-6 bg-[#1a1a1a] rounded-xl p-6 border border-yellow-600 shadow-[0_0_20px_rgba(255,255,0,0.1)]">
          <h2 className="font-rajdhani text-xl text-yellow-400 mb-4">Storage Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#2a2a2a] rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Supabase Records</p>
              <p className="font-rajdhani text-2xl text-indigo-300">
                {isLoadingCounts ? '—' : totalSupabaseRecords}
              </p>
            </div>
            <div className="bg-[#2a2a2a] rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">localStorage Records</p>
              <p className="font-rajdhani text-2xl text-cyan-300">{totalLocalRecords}</p>
            </div>
            <div className="bg-[#2a2a2a] rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Storage Type</p>
              <p className="font-rajdhani text-sm text-white">Supabase PostgreSQL<br/><span className="text-gray-400">+ localStorage</span></p>
            </div>
            <div className="bg-[#2a2a2a] rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Status</p>
              <p className="font-rajdhani text-lg text-green-400">Active</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
