import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, AlertTriangle, RefreshCw, ExternalLink, Search, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

const SUPABASE_URL = "https://estallwaietqisfobttt.supabase.co/rest/v1";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk";

const sbHeaders = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};

// Priority categories for data quality correction
const PRIORITY_CATEGORIES = ['Processors', 'Graphics Cards', 'Keyboards', 'Mice', 'Headsets', 'Webcams', 'Capture Cards', 'Stream Decks', 'Microphones'];

// Known real source URLs for products — maps product name (lowercase) to verified URL
const KNOWN_SOURCES: Record<string, { url: string; domain: string }> = {
  'rog azoth': { url: 'https://rog.asus.com/keyboards/keyboards/75-tkl/rog-azoth-model/', domain: 'rog.asus.com' },
  'logitech g pro x tkl': { url: 'https://www.logitechg.com/en-us/products/gaming-keyboards/pro-x-tkl-gaming-keyboard.html', domain: 'logitechg.com' },
  'asus rog gladius iii': { url: 'https://rog.asus.com/mice-mouse-pads/mice/ambidextrous/rog-gladius-iii-model/', domain: 'rog.asus.com' },
  'razer deathadder v3 pro': { url: 'https://www.razer.com/gaming-mice/Razer-DeathAdder-V3-Pro/RZ01-04630100-R3U1', domain: 'razer.com' },
  'corsair k70 rgb pro': { url: 'https://www.corsair.com/us/en/p/keyboards/ch-9109410-na/k70-rgb-pro-mechanical-gaming-keyboard-ch-9109410-na', domain: 'corsair.com' },
  'logitech g502 x plus': { url: 'https://www.logitechg.com/en-us/products/gaming-mice/g502-x-plus-wireless-gaming-mouse.910-006162.html', domain: 'logitechg.com' },
  'hyperx cloud alpha wireless': { url: 'https://www.hyperx.com/products/hyperx-cloud-alpha-wireless-gaming-headset', domain: 'hyperx.com' },
  'samsung odyssey g9': { url: 'https://www.samsung.com/us/televisions-home-theater/monitors/gaming/49-odyssey-g9-gaming-monitor-ls49ag950nnxza/', domain: 'samsung.com' },
  'secretlab titan evo 2024': { url: 'https://secretlab.co/collections/titan-series', domain: 'secretlab.co' },
  'flexispot e7 pro plus': { url: 'https://www.flexispot.com/standing-desk/e7-pro-plus', domain: 'flexispot.com' },
  'razer gigantus v2': { url: 'https://www.razer.com/gaming-mouse-mats/Razer-Gigantus-V2/RZ02-03330300-R3M1', domain: 'razer.com' },
  'elgato facecam pro': { url: 'https://www.elgato.com/us/en/p/facecam-pro', domain: 'elgato.com' },
  'nvidia rtx 4090': { url: 'https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4090/', domain: 'nvidia.com' },
  'amd radeon rx 7900 xtx': { url: 'https://www.amd.com/en/products/graphics/amd-radeon-rx-7900xtx', domain: 'amd.com' },
  'intel core i9-14900k': { url: 'https://www.intel.com/content/www/us/en/products/sku/236773/intel-core-i914900k-processor-36m-cache-up-to-6-00-ghz/specifications.html', domain: 'intel.com' },
  'amd ryzen 9 7950x': { url: 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-9-7950x.html', domain: 'amd.com' },
  'elgato stream deck mk.2': { url: 'https://www.elgato.com/us/en/p/stream-deck-mk2-black', domain: 'elgato.com' },
  'elgato hd60 x': { url: 'https://www.elgato.com/us/en/p/hd60-x', domain: 'elgato.com' },
  'hyperx quadcast s': { url: 'https://www.hyperx.com/products/hyperx-quadcast-s-rgb-usb-microphone', domain: 'hyperx.com' },
  'sony inzone m9 ii': { url: 'https://www.sony.com/en/articles/inzone-m9-ii-gaming-monitor', domain: 'sony.com' },
  'sony ps vr2': { url: 'https://www.playstation.com/en-us/ps-vr2/', domain: 'playstation.com' },
  'meta quest 3': { url: 'https://www.meta.com/quest/quest-3/', domain: 'meta.com' },
  'steelseries arctis nova pro': { url: 'https://steelseries.com/gaming-headsets/arctis-nova-pro-wireless', domain: 'steelseries.com' },
  'razer blackshark v2 pro': { url: 'https://www.razer.com/gaming-headsets/Razer-BlackShark-V2-Pro/RZ04-03830200-R3U1', domain: 'razer.com' },
};

// Flag patterns for data quality issues
function detectFlags(product: VerificationProduct): string[] {
  const flags: string[] = [];

  if (!product.image_url || product.image_url.includes('unsplash.com')) {
    flags.push('generic-image');
  }
  if (!product.source_url) {
    flags.push('no-source-url');
  }
  if ((product.specs_count ?? 0) === 0) {
    flags.push('missing-specs');
  }
  if ((product.images_count ?? 0) === 0) {
    flags.push('no-images');
  }
  if (!product.description || product.description.length < 50) {
    flags.push('short-description');
  }
  if (product.rating === 0) {
    flags.push('no-rating');
  }

  return flags;
}

interface VerificationProduct {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  image_url: string | null;
  source_url: string | null;
  source_domain: string | null;
  verification_status: 'unverified' | 'verified' | 'rejected' | 'needs_review';
  verified_at: string | null;
  description: string | null;
  rating: number;
  specs_count?: number;
  images_count?: number;
  flags?: string[];
}

interface ProductVerificationProps {
  onBack: () => void;
  onOpenRepairEngine?: () => void;
}

const STATUS_COLORS = {
  unverified: 'bg-gray-800 text-gray-400 border-gray-600',
  verified: 'bg-green-900/30 text-green-400 border-green-600',
  rejected: 'bg-red-900/30 text-red-400 border-red-600',
  needs_review: 'bg-yellow-900/30 text-yellow-400 border-yellow-600',
};

const FLAG_LABELS: Record<string, string> = {
  'generic-image': 'Generic image (Unsplash)',
  'no-source-url': 'No source URL',
  'missing-specs': 'Missing specs',
  'no-images': 'No images',
  'short-description': 'Short description',
  'no-rating': 'No rating',
};

export function ProductVerification({ onBack, onOpenRepairEngine }: ProductVerificationProps) {
  const [products, setProducts] = useState<VerificationProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterFlag, setFilterFlag] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const [productsRes, specsRes, imagesRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/products?select=id,name,brand,category,image_url,source_url,source_domain,verification_status,verified_at,description,rating&order=category.asc,name.asc`, { headers: sbHeaders }),
        fetch(`${SUPABASE_URL}/product_specs?select=product_id`, { headers: sbHeaders }),
        fetch(`${SUPABASE_URL}/product_images?select=product_id`, { headers: sbHeaders }),
      ]);

      const prods: VerificationProduct[] = productsRes.ok ? await productsRes.json() : [];
      const specs: { product_id: string }[] = specsRes.ok ? await specsRes.json() : [];
      const images: { product_id: string }[] = imagesRes.ok ? await imagesRes.json() : [];

      const specCounts = new Map<string, number>();
      for (const s of specs) specCounts.set(s.product_id, (specCounts.get(s.product_id) ?? 0) + 1);

      const imageCounts = new Map<string, number>();
      for (const i of images) imageCounts.set(i.product_id, (imageCounts.get(i.product_id) ?? 0) + 1);

      const enriched = prods.map(p => {
        const nameKey = p.name?.toLowerCase().trim() ?? '';
        const knownSource = KNOWN_SOURCES[nameKey];
        return {
          ...p,
          source_url: p.source_url || knownSource?.url || null,
          source_domain: p.source_domain || knownSource?.domain || null,
          specs_count: specCounts.get(p.id) ?? 0,
          images_count: imageCounts.get(p.id) ?? 0,
          flags: detectFlags({
            ...p,
            source_url: p.source_url || knownSource?.url || null,
            specs_count: specCounts.get(p.id) ?? 0,
            images_count: imageCounts.get(p.id) ?? 0,
          }),
        };
      });

      setProducts(enriched);
    } catch (err) {
      console.error('Failed to load products for verification:', err);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const patchProduct = async (id: string, updates: Record<string, any>) => {
    setSaving(id);
    try {
      const res = await fetch(`${SUPABASE_URL}/products?id=eq.${id}`, {
        method: 'PATCH',
        headers: sbHeaders,
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error(await res.text());
      setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates, flags: detectFlags({ ...p, ...updates }) } : p));
      toast.success('Product updated');
    } catch (err: any) {
      toast.error(`Update failed: ${err.message}`);
    } finally {
      setSaving(null);
    }
  };

  const setStatus = (id: string, status: VerificationProduct['verification_status']) => {
    patchProduct(id, {
      verification_status: status,
      verified_at: status === 'verified' ? new Date().toISOString() : null,
    });
  };

  const applyKnownSource = (id: string, name: string) => {
    const key = name.toLowerCase().trim();
    const src = KNOWN_SOURCES[key];
    if (!src) { toast.error('No known source URL for this product'); return; }
    patchProduct(id, { source_url: src.url, source_domain: src.domain });
  };

  const bulkSetStatus = async (status: VerificationProduct['verification_status']) => {
    if (selectedIds.size === 0) { toast.error('No products selected'); return; }
    setSaving('bulk');
    // Single PATCH using PostgREST `in` filter — one request regardless of selection size
    const ids = Array.from(selectedIds);
    const inFilter = `id=in.(${ids.join(',')})`;
    try {
      const res = await fetch(`${SUPABASE_URL}/products?${inFilter}`, {
        method: 'PATCH',
        headers: sbHeaders,
        body: JSON.stringify({ verification_status: status, verified_at: status === 'verified' ? new Date().toISOString() : null }),
      });
      if (res.ok) {
        setProducts(prev => prev.map(p => selectedIds.has(p.id) ? { ...p, verification_status: status, flags: detectFlags({ ...p, verification_status: status }) } : p));
        toast.success(`Updated ${ids.length} products to ${status}`);
      } else {
        const err = await res.text();
        toast.error(`Bulk update failed: ${err}`);
      }
    } catch (e) {
      toast.error(`Bulk update error: ${String(e)}`);
    } finally {
      setSelectedIds(new Set());
      setSaving(null);
    }
  };

  const categories = Array.from(new Set(products.map(p => p.category).filter(Boolean))).sort() as string[];

  const filtered = products.filter(p => {
    if (filterStatus && p.verification_status !== filterStatus) return false;
    if (filterCategory && p.category !== filterCategory) return false;
    if (filterFlag && !(p.flags ?? []).includes(filterFlag)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return p.name?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
    }
    return true;
  });

  // Stats
  const stats = {
    total: products.length,
    verified: products.filter(p => p.verification_status === 'verified').length,
    unverified: products.filter(p => p.verification_status === 'unverified').length,
    needsReview: products.filter(p => p.verification_status === 'needs_review').length,
    rejected: products.filter(p => p.verification_status === 'rejected').length,
    noSource: products.filter(p => !p.source_url).length,
    noSpecs: products.filter(p => (p.specs_count ?? 0) === 0).length,
    genericImage: products.filter(p => p.image_url?.includes('unsplash.com')).length,
    priority: products.filter(p => PRIORITY_CATEGORIES.includes(p.category ?? '')).length,
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(p => p.id)));
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 px-3 sm:py-8 sm:px-4">
      <div className="container mx-auto max-w-7xl">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-orbitron text-3xl text-white mb-1 flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-cyan-400" />
              Product Verification
            </h1>
            <p className="text-gray-400 font-inter text-sm">Audit and verify catalog data quality</p>
          </div>
          <div className="flex gap-2">
            <button onClick={loadProducts} className="bg-gray-700 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold flex items-center gap-2 hover:bg-gray-600 active:scale-95 transition-all">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            {onOpenRepairEngine && (
              <button onClick={onOpenRepairEngine} className="bg-orange-700 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold flex items-center gap-2 hover:bg-orange-600 active:scale-95 transition-all">
                ⚡ Repair Engine
              </button>
            )}
            <button onClick={onBack} className="bg-gray-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold hover:bg-gray-700 active:scale-95 transition-all">
              Back
            </button>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 mb-6">
          {[
            { label: 'Total', value: stats.total, color: 'border-blue-500 text-blue-400' },
            { label: 'Verified', value: stats.verified, color: 'border-green-500 text-green-400' },
            { label: 'Unverified', value: stats.unverified, color: 'border-gray-500 text-gray-400' },
            { label: 'Needs Review', value: stats.needsReview, color: 'border-yellow-500 text-yellow-400' },
            { label: 'Priority', value: stats.priority, color: 'border-purple-500 text-purple-400' },
          ].map(s => (
            <div key={s.label} className={`bg-[#1a1a1a] border rounded-lg p-3 ${s.color.split(' ')[0]}`}>
              <p className="text-gray-400 font-inter text-xs mb-1">{s.label}</p>
              <p className={`font-rajdhani text-2xl ${s.color.split(' ')[1]}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Issue summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          {[
            { label: 'No Source URL', value: stats.noSource, flag: 'no-source-url', color: 'text-orange-400 border-orange-600' },
            { label: 'Missing Specs', value: stats.noSpecs, flag: 'missing-specs', color: 'text-red-400 border-red-600' },
            { label: 'Generic Images', value: stats.genericImage, flag: 'generic-image', color: 'text-yellow-400 border-yellow-600' },
          ].map(s => (
            <button
              key={s.label}
              onClick={() => setFilterFlag(filterFlag === s.flag ? '' : s.flag)}
              className={`bg-[#1a1a1a] border rounded-lg p-3 text-left flex justify-between items-center hover:bg-[#222] transition-all ${filterFlag === s.flag ? s.color : 'border-gray-700'}`}
            >
              <span className="text-gray-300 font-inter text-sm">{s.label}</span>
              <span className={`font-rajdhani text-xl ${s.color.split(' ')[0]}`}>{s.value}</span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-[#1a1a1a] border border-cyan-400/30 rounded-xl p-4 mb-6">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2 flex-1 min-w-48">
              <Search className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="bg-[#333] text-white rounded-lg px-3 py-2 font-inter text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
            </div>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-[#333] text-white rounded-lg px-3 py-2 font-inter text-sm focus:outline-none focus:ring-1 focus:ring-cyan-400">
              <option value="">All Statuses</option>
              <option value="unverified">Unverified</option>
              <option value="verified">Verified</option>
              <option value="needs_review">Needs Review</option>
              <option value="rejected">Rejected</option>
            </select>
            <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="bg-[#333] text-white rounded-lg px-3 py-2 font-inter text-sm focus:outline-none focus:ring-1 focus:ring-cyan-400">
              <option value="">All Categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {(filterStatus || filterCategory || filterFlag || searchQuery) && (
              <button onClick={() => { setFilterStatus(''); setFilterCategory(''); setFilterFlag(''); setSearchQuery(''); }} className="text-gray-400 hover:text-white font-inter text-sm flex items-center gap-1">
                <XCircle className="w-4 h-4" /> Clear
              </button>
            )}
          </div>
        </div>

        {/* Bulk actions */}
        {selectedIds.size > 0 && (
          <div className="bg-[#1a1a1a] border border-purple-500/50 rounded-xl p-3 mb-4 flex flex-wrap gap-2 items-center">
            <span className="text-purple-400 font-rajdhani font-semibold">{selectedIds.size} selected</span>
            <button onClick={() => bulkSetStatus('verified')} disabled={saving === 'bulk'} className="bg-green-700 text-white px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm hover:bg-green-600 active:scale-95 transition-all disabled:opacity-50">
              ✓ Approve All
            </button>
            <button onClick={() => bulkSetStatus('needs_review')} disabled={saving === 'bulk'} className="bg-yellow-700 text-white px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm hover:bg-yellow-600 active:scale-95 transition-all disabled:opacity-50">
              ⚠ Flag Review
            </button>
            <button onClick={() => bulkSetStatus('rejected')} disabled={saving === 'bulk'} className="bg-red-700 text-white px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm hover:bg-red-600 active:scale-95 transition-all disabled:opacity-50">
              ✗ Reject All
            </button>
            <button onClick={() => setSelectedIds(new Set())} className="text-gray-400 hover:text-white font-inter text-sm ml-auto">Clear selection</button>
          </div>
        )}

        {/* Table */}
        <div className="bg-[#1a1a1a] border border-red-600/40 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-gray-800 flex items-center gap-3">
            <h2 className="font-rajdhani text-xl text-red-400">Products ({filtered.length})</h2>
            {filterFlag && <span className="text-xs bg-yellow-900/40 text-yellow-400 border border-yellow-600 rounded px-2 py-0.5">{FLAG_LABELS[filterFlag]}</span>}
          </div>

          {loading ? (
            <div className="text-center py-16">
              <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-gray-400 font-inter">Loading products...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <Filter className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 font-inter">No products match current filters</p>
            </div>
          ) : (
            <div>
              {/* Header row */}
              <div className="grid grid-cols-[2rem_1fr_1fr_1fr_5rem_4rem_6rem_8rem] gap-2 px-4 py-2 border-b border-gray-800 text-xs text-gray-500 font-inter uppercase tracking-wide">
                <input type="checkbox" className="accent-cyan-400" checked={selectedIds.size === filtered.length && filtered.length > 0} onChange={toggleSelectAll} />
                <span>Product</span>
                <span>Brand</span>
                <span>Category</span>
                <span>Specs</span>
                <span>Imgs</span>
                <span>Status</span>
                <span>Actions</span>
              </div>

              {filtered.map(product => {
                const isPriority = PRIORITY_CATEGORIES.includes(product.category ?? '');
                const isExpanded = expandedId === product.id;
                const isSaving = saving === product.id;

                return (
                  <div key={product.id} className={`border-b border-gray-800 last:border-0 ${isPriority ? 'bg-purple-950/10' : ''}`}>
                    {/* Main row */}
                    <div className="grid grid-cols-[2rem_1fr_1fr_1fr_5rem_4rem_6rem_8rem] gap-2 px-4 py-3 items-center hover:bg-[#222] transition-colors">
                      <input type="checkbox" className="accent-cyan-400" checked={selectedIds.has(product.id)} onChange={() => toggleSelect(product.id)} />

                      {/* Name + flags */}
                      <div>
                        <p className="text-white font-inter text-sm font-medium leading-tight">{product.name}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {isPriority && <span className="text-[10px] bg-purple-900/50 text-purple-400 rounded px-1">priority</span>}
                          {(product.flags ?? []).slice(0, 2).map(f => (
                            <span key={f} className="text-[10px] bg-orange-900/30 text-orange-400 rounded px-1">{f}</span>
                          ))}
                          {(product.flags?.length ?? 0) > 2 && (
                            <span className="text-[10px] text-gray-500">+{(product.flags?.length ?? 0) - 2}</span>
                          )}
                        </div>
                      </div>

                      <p className="text-gray-300 font-inter text-sm truncate">{product.brand ?? '—'}</p>
                      <p className="text-gray-300 font-inter text-sm truncate">{product.category ?? '—'}</p>
                      <p className={`font-rajdhani text-sm text-center ${(product.specs_count ?? 0) === 0 ? 'text-red-400' : 'text-green-400'}`}>{product.specs_count ?? 0}</p>
                      <p className={`font-rajdhani text-sm text-center ${(product.images_count ?? 0) === 0 ? 'text-red-400' : 'text-green-400'}`}>{product.images_count ?? 0}</p>

                      <span className={`text-xs font-inter px-2 py-1 rounded border text-center ${STATUS_COLORS[product.verification_status] ?? STATUS_COLORS.unverified}`}>
                        {product.verification_status.replace('_', ' ')}
                      </span>

                      {/* Action buttons */}
                      <div className="flex gap-1">
                        <button
                          onClick={() => setStatus(product.id, 'verified')}
                          disabled={isSaving}
                          title="Approve"
                          className="p-1.5 rounded bg-green-900/30 text-green-400 hover:bg-green-900/60 active:scale-95 transition-all disabled:opacity-40"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setStatus(product.id, 'needs_review')}
                          disabled={isSaving}
                          title="Flag for review"
                          className="p-1.5 rounded bg-yellow-900/30 text-yellow-400 hover:bg-yellow-900/60 active:scale-95 transition-all disabled:opacity-40"
                        >
                          <AlertTriangle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setStatus(product.id, 'rejected')}
                          disabled={isSaving}
                          title="Reject"
                          className="p-1.5 rounded bg-red-900/30 text-red-400 hover:bg-red-900/60 active:scale-95 transition-all disabled:opacity-40"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : product.id)}
                          title="Expand"
                          className="p-1.5 rounded bg-gray-800 text-gray-400 hover:bg-gray-700 active:scale-95 transition-all"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Expanded detail */}
                    {isExpanded && (
                      <div className="px-6 pb-4 bg-[#111] border-t border-gray-800">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                          {/* Image preview */}
                          <div>
                            <p className="text-gray-500 font-inter text-xs mb-2 uppercase tracking-wide">Image</p>
                            {product.image_url ? (
                              <img src={product.image_url} alt={product.name ?? ''} className="w-full max-w-[200px] h-32 object-contain rounded-lg bg-gray-800 p-2" onError={e => { (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="128"><rect fill="%23333"/><text x="50%" y="50%" fill="%23888" text-anchor="middle" dy=".3em" font-size="12">No image</text></svg>'; }} />
                            ) : <div className="w-[200px] h-32 bg-gray-800 rounded-lg flex items-center justify-center text-gray-600 font-inter text-sm">No image</div>}
                            {product.image_url?.includes('unsplash.com') && (
                              <p className="text-orange-400 font-inter text-xs mt-1">⚠ Generic Unsplash image</p>
                            )}
                          </div>

                          {/* Source URL */}
                          <div>
                            <p className="text-gray-500 font-inter text-xs mb-2 uppercase tracking-wide">Source URL</p>
                            {product.source_url ? (
                              <a href={product.source_url} target="_blank" rel="noopener noreferrer" className="text-cyan-400 font-inter text-xs flex items-center gap-1 hover:underline break-all">
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                {product.source_domain ?? product.source_url}
                              </a>
                            ) : (
                              <p className="text-red-400 font-inter text-xs">No source URL</p>
                            )}
                            {!product.source_url && KNOWN_SOURCES[product.name?.toLowerCase().trim() ?? ''] && (
                              <button onClick={() => applyKnownSource(product.id, product.name ?? '')} disabled={isSaving} className="mt-2 bg-cyan-700 text-white px-2 py-1 rounded font-inter text-xs hover:bg-cyan-600 active:scale-95 transition-all disabled:opacity-50">
                                Apply known source
                              </button>
                            )}
                          </div>

                          {/* Description excerpt */}
                          <div>
                            <p className="text-gray-500 font-inter text-xs mb-2 uppercase tracking-wide">Description</p>
                            <p className="text-gray-300 font-inter text-xs leading-relaxed line-clamp-4">{product.description ?? 'No description'}</p>
                          </div>

                          {/* All flags */}
                          {(product.flags ?? []).length > 0 && (
                            <div className="col-span-full">
                              <p className="text-gray-500 font-inter text-xs mb-2 uppercase tracking-wide">Issues</p>
                              <div className="flex flex-wrap gap-2">
                                {(product.flags ?? []).map(f => (
                                  <span key={f} className="text-xs bg-orange-900/30 text-orange-300 border border-orange-700/50 rounded px-2 py-1">{FLAG_LABELS[f] ?? f}</span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Quick status actions */}
                          <div className="col-span-full flex gap-2 flex-wrap">
                            <button onClick={() => setStatus(product.id, 'verified')} disabled={isSaving} className="bg-green-700 text-white px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm hover:bg-green-600 active:scale-95 transition-all disabled:opacity-50">✓ Approve</button>
                            <button onClick={() => setStatus(product.id, 'needs_review')} disabled={isSaving} className="bg-yellow-700 text-white px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm hover:bg-yellow-600 active:scale-95 transition-all disabled:opacity-50">⚠ Needs Review</button>
                            <button onClick={() => setStatus(product.id, 'rejected')} disabled={isSaving} className="bg-red-700 text-white px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm hover:bg-red-600 active:scale-95 transition-all disabled:opacity-50">✗ Reject</button>
                            {product.source_url && (
                              <a href={product.source_url} target="_blank" rel="noopener noreferrer" className="bg-cyan-700 text-white px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm hover:bg-cyan-600 active:scale-95 transition-all flex items-center gap-1">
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
        </div>
      </div>
    </div>
  );
}
