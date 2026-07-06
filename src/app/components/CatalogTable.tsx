/**
 * CatalogTable — Phase 1 Products page.
 *
 * Replaces the card-grid ProductManagement with a professional data table.
 * Columns: Product, Brand, Category, Verification Status, Confidence,
 *          Issues, Last Updated, Actions.
 * Supports bulk selection, bulk repair trigger, bulk verify, CSV export.
 *
 * Product editing opens ProductDetailEditor (tabbed, Phase 1 structure).
 * All data comes from Supabase. No localStorage.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Search, Filter, RefreshCw, Plus, ArrowLeft,
  CheckCircle, AlertTriangle, XCircle, Clock,
  MoreHorizontal, Wrench, ChevronDown, ChevronUp,
  Download, Trash2,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { supabase } from '../../lib/supabase';
import { ProductDetailEditor } from './ProductDetailEditor';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface CatalogProduct {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  price: number;
  stock: number;
  is_active: boolean;
  image_url: string | null;
  source_url: string | null;
  verification_status: 'unverified' | 'verified' | 'needs_review' | 'rejected';
  overall_confidence: number;
  repair_status: string | null;
  last_repair_at: string | null;
  updated_at: string;
  created_at: string;
  // joined counts
  specs_count: number;
  images_count: number;
  features_count: number;
}

interface CatalogTableProps {
  onBack: () => void;
}

type SortField = 'name' | 'overall_confidence' | 'updated_at' | 'verification_status';
type SortDir   = 'asc' | 'desc';

// ─── Helpers ───────────────────────────────────────────────────────────────────

function VerificationBadge({ status }: { status: CatalogProduct['verification_status'] }) {
  const cfg = {
    verified:     { label: 'Verified',      cls: 'bg-green-900/30 text-green-400 border-green-800/50',  icon: CheckCircle  },
    needs_review: { label: 'Needs Review',  cls: 'bg-yellow-900/30 text-yellow-400 border-yellow-800/50', icon: AlertTriangle },
    rejected:     { label: 'Rejected',      cls: 'bg-red-900/30 text-red-400 border-red-800/50',         icon: XCircle      },
    unverified:   { label: 'Unverified',    cls: 'bg-gray-800 text-gray-500 border-gray-700',            icon: Clock        },
  }[status];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-inter ${cfg.cls}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 85 ? 'bg-green-500' : value >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 bg-gray-800 rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="font-rajdhani text-xs text-gray-400 w-7 text-right">{value}%</span>
    </div>
  );
}

function IssueCount({ product }: { product: CatalogProduct }) {
  const issues: string[] = [];
  if (!product.source_url)            issues.push('no source');
  if (product.specs_count < 3)        issues.push('few specs');
  if (product.images_count < 2)       issues.push('few images');
  if (product.features_count < 2)     issues.push('few features');
  if (!product.image_url || product.image_url.includes('unsplash.com')) issues.push('generic image');

  if (issues.length === 0) return <span className="text-gray-600 font-inter text-xs">—</span>;
  return (
    <span title={issues.join(', ')} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-900/30 text-orange-400 border border-orange-800/40 text-[11px] font-inter cursor-default">
      <AlertTriangle className="w-3 h-3" />
      {issues.length}
    </span>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────────

export function CatalogTable({ onBack }: CatalogTableProps) {
  const [products,   setProducts]   = useState<CatalogProduct[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [searchQuery,setSearchQuery]= useState('');
  const [filterStatus, setFilterStatus] = useState<CatalogProduct['verification_status'] | ''>('');
  const [filterCat,  setFilterCat]  = useState('');
  const [sortField,  setSortField]  = useState<SortField>('updated_at');
  const [sortDir,    setSortDir]    = useState<SortDir>('desc');
  const [selected,   setSelected]   = useState<Set<string>>(new Set());
  const [editingId,  setEditingId]  = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [prodsRes, specsRes, imgsRes, featsRes] = await Promise.all([
      supabase.from('products').select('id,name,brand,category,price,stock,is_active,image_url,source_url,verification_status,overall_confidence,repair_status,last_repair_at,updated_at,created_at').order('updated_at', { ascending: false }),
      supabase.from('product_specs').select('product_id'),
      supabase.from('product_images').select('product_id'),
      supabase.from('product_features').select('product_id'),
    ]);

    const rows = (prodsRes.data ?? []) as CatalogProduct[];
    const sc = new Map<string, number>(); for (const s of specsRes.data  ?? []) sc.set(s.product_id, (sc.get(s.product_id) ?? 0) + 1);
    const ic = new Map<string, number>(); for (const i of imgsRes.data   ?? []) ic.set(i.product_id, (ic.get(i.product_id) ?? 0) + 1);
    const fc = new Map<string, number>(); for (const f of featsRes.data  ?? []) fc.set(f.product_id, (fc.get(f.product_id) ?? 0) + 1);

    setProducts(rows.map(p => ({
      ...p,
      overall_confidence: p.overall_confidence ?? 0,
      verification_status: (p.verification_status ?? 'unverified') as CatalogProduct['verification_status'],
      specs_count:    sc.get(p.id) ?? 0,
      images_count:   ic.get(p.id) ?? 0,
      features_count: fc.get(p.id) ?? 0,
    })));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Filtering & sorting ──────────────────────────────────────────────────────

  const allCats = [...new Set(products.map(p => p.category).filter(Boolean))].sort() as string[];

  const filtered = products
    .filter(p => {
      if (filterStatus && p.verification_status !== filterStatus) return false;
      if (filterCat    && p.category !== filterCat) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !(p.brand ?? '').toLowerCase().includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'name')                return dir * a.name.localeCompare(b.name);
      if (sortField === 'overall_confidence')  return dir * (a.overall_confidence - b.overall_confidence);
      if (sortField === 'updated_at')          return dir * (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime());
      if (sortField === 'verification_status') return dir * a.verification_status.localeCompare(b.verification_status);
      return 0;
    });

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const SortIcon = ({ field }: { field: SortField }) =>
    sortField === field
      ? (sortDir === 'asc' ? <ChevronUp className="w-3 h-3 inline ml-1" /> : <ChevronDown className="w-3 h-3 inline ml-1" />)
      : null;

  // ── Selection helpers ────────────────────────────────────────────────────────

  const toggleAll  = () => setSelected(s => s.size === filtered.length ? new Set() : new Set(filtered.map(p => p.id)));
  const toggle     = (id: string) => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const clearSelect= () => setSelected(new Set());

  // ── Bulk actions ─────────────────────────────────────────────────────────────

  const bulkVerify = async () => {
    if (!selected.size) return;
    const { error } = await supabase.from('products').update({ verification_status: 'verified', verified_at: new Date().toISOString() }).in('id', Array.from(selected));
    if (error) { toast.error('Bulk verify failed'); return; }
    toast.success(`${selected.size} products marked verified`);
    clearSelect(); load();
  };

  const exportCsv = () => {
    const rows = filtered.filter(p => selected.size === 0 || selected.has(p.id));
    const csv  = ['id,name,brand,category,confidence,status,updated_at',
      ...rows.map(p => `${p.id},"${p.name}","${p.brand ?? ''}","${p.category ?? ''}",${p.overall_confidence},${p.verification_status},${p.updated_at}`)
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `catalog-export-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  };

  // ── Detail editor ────────────────────────────────────────────────────────────

  if (editingId) {
    return (
      <ProductDetailEditor
        productId={editingId}
        onBack={() => { setEditingId(null); load(); }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="text-gray-500 hover:text-white transition-colors font-inter text-sm">← Back</button>
            <div className="w-px h-4 bg-gray-700" />
            <h1 className="font-orbitron text-2xl text-white">Products</h1>
            <span className="font-inter text-xs text-gray-600">{filtered.length} of {products.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={loading} className="p-2 rounded-lg bg-[#111] border border-gray-800 text-gray-500 hover:text-white transition-all">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={exportCsv} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111] border border-gray-800 text-gray-400 hover:text-white font-inter text-sm transition-all">
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap gap-3 items-center mb-4">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-600" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search products or brands…"
              className="w-full pl-9 pr-3 py-2 bg-[#111] border border-gray-800 rounded-lg font-inter text-sm text-white placeholder-gray-700 focus:outline-none focus:border-gray-600"
            />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)}
            className="px-3 py-2 bg-[#111] border border-gray-800 rounded-lg font-inter text-sm text-gray-400 focus:outline-none focus:border-gray-600">
            <option value="">All Statuses</option>
            <option value="verified">Verified</option>
            <option value="needs_review">Needs Review</option>
            <option value="rejected">Rejected</option>
            <option value="unverified">Unverified</option>
          </select>
          <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
            className="px-3 py-2 bg-[#111] border border-gray-800 rounded-lg font-inter text-sm text-gray-400 focus:outline-none focus:border-gray-600">
            <option value="">All Categories</option>
            {allCats.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {/* Bulk action strip */}
          {selected.size > 0 && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="font-inter text-xs text-gray-500">{selected.size} selected</span>
              <button onClick={bulkVerify}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-900/30 text-green-400 border border-green-800/50 hover:bg-green-900/60 font-inter text-xs transition-all">
                <CheckCircle className="w-3.5 h-3.5" /> Verify
              </button>
              <button onClick={exportCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 font-inter text-xs transition-all">
                <Download className="w-3.5 h-3.5" /> Export
              </button>
              <button onClick={clearSelect} className="text-gray-600 hover:text-gray-400 font-inter text-xs">Clear</button>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="px-4 py-3 w-10">
                    <input type="checkbox"
                      checked={selected.size === filtered.length && filtered.length > 0}
                      onChange={toggleAll}
                      className="accent-cyan-500 w-3.5 h-3.5" />
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => toggleSort('name')} className="font-rajdhani text-xs text-gray-500 uppercase tracking-wide hover:text-white transition-colors">
                      Product <SortIcon field="name" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left font-rajdhani text-xs text-gray-500 uppercase tracking-wide">Brand</th>
                  <th className="px-4 py-3 text-left font-rajdhani text-xs text-gray-500 uppercase tracking-wide">Category</th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => toggleSort('verification_status')} className="font-rajdhani text-xs text-gray-500 uppercase tracking-wide hover:text-white transition-colors">
                      Status <SortIcon field="verification_status" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => toggleSort('overall_confidence')} className="font-rajdhani text-xs text-gray-500 uppercase tracking-wide hover:text-white transition-colors">
                      Confidence <SortIcon field="overall_confidence" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left font-rajdhani text-xs text-gray-500 uppercase tracking-wide">Issues</th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => toggleSort('updated_at')} className="font-rajdhani text-xs text-gray-500 uppercase tracking-wide hover:text-white transition-colors">
                      Updated <SortIcon field="updated_at" />
                    </button>
                  </th>
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} className="py-16 text-center">
                    <RefreshCw className="w-5 h-5 text-gray-700 animate-spin mx-auto mb-2" />
                    <p className="font-inter text-sm text-gray-600">Loading catalog…</p>
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={9} className="py-16 text-center">
                    <p className="font-inter text-sm text-gray-600">No products match your filters.</p>
                  </td></tr>
                ) : filtered.map(product => (
                  <tr key={product.id} className="border-b border-gray-800/50 hover:bg-[#1a1a1a]/60 transition-colors">
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selected.has(product.id)} onChange={() => toggle(product.id)} className="accent-cyan-500 w-3.5 h-3.5" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name}
                            className="w-8 h-8 rounded-lg object-contain bg-gray-800 flex-shrink-0"
                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-gray-800 flex-shrink-0" />
                        )}
                        <button onClick={() => setEditingId(product.id)}
                          className="font-inter text-sm text-white hover:text-cyan-400 transition-colors text-left truncate max-w-[180px]">
                          {product.name}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-inter text-sm text-gray-400">{product.brand ?? '—'}</td>
                    <td className="px-4 py-3 font-inter text-sm text-gray-400">{product.category ?? '—'}</td>
                    <td className="px-4 py-3"><VerificationBadge status={product.verification_status} /></td>
                    <td className="px-4 py-3"><ConfidenceBar value={product.overall_confidence} /></td>
                    <td className="px-4 py-3"><IssueCount product={product} /></td>
                    <td className="px-4 py-3 font-inter text-xs text-gray-600 whitespace-nowrap">
                      {new Date(product.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => setEditingId(product.id)}
                        className="p-1.5 rounded bg-gray-800 text-gray-500 hover:text-white hover:bg-gray-700 transition-all">
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
