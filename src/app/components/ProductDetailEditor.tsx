/**
 * ProductDetailEditor — Phase 2 Enterprise PIM Interface
 *
 * Full-page product editor with:
 *   • Top header: identity, badges, primary actions
 *   • Left sidebar: vertical tab navigation (9 tabs)
 *   • Main content: tab panels (dense, information-rich)
 *   • Right sidebar: sticky summary + quick actions
 *
 * All data is placeholder. No Supabase calls in this phase.
 * Each tab is an isolated sub-component for clean future wiring.
 */
import { useState } from 'react';
import {
  ArrowLeft, Save, X, RefreshCw, CheckCircle, XCircle,
  AlertTriangle, Clock, Image as ImageIcon, Database, Zap,
  FileText, ShieldCheck, Globe, History, Code2, Info,
  Plus, Trash2, GripVertical, ExternalLink, Copy,
  ChevronDown, ChevronRight, Download, Eye, EyeOff,
  Search, Filter, Star, Tag, Package, MoreHorizontal,
} from 'lucide-react';

// ─── Shared types ─────────────────────────────────────────────────────────────

type VerificationStatus = 'verified' | 'needs_review' | 'rejected' | 'unverified';
type TabId =
  | 'general' | 'images' | 'specs' | 'features'
  | 'descriptions' | 'ai' | 'sources' | 'history' | 'raw';

interface ProductDetailEditorProps {
  productId: string;
  onBack: () => void;
}

// ─── Placeholder product ──────────────────────────────────────────────────────

const PLACEHOLDER_PRODUCT = {
  id:                   'prod_001',
  name:                 'Logitech G Pro X Superlight 2',
  brand:                'Logitech',
  category:             'Mice',
  sku:                  'LGT-GPX2-BLK',
  price:                159.99,
  sale_price:           139.99,
  stock:                248,
  is_active:            true,
  verification_status:  'needs_review' as VerificationStatus,
  overall_confidence:   74,
  image_confidence:     88,
  spec_confidence:      70,
  description_confidence: 65,
  source_confidence:    82,
  feature_confidence:   62,
  last_repair_at:       '2026-06-20T14:32:00Z',
  repair_notes:         'Description updated from Logitech official page. 12 specs replaced. 3 images added.',
  category_mismatch:    false,
  duplicate_image:      false,
  repair_attempts:      3,
  created_at:           '2026-01-10T09:00:00Z',
  updated_at:           '2026-06-20T14:32:00Z',
  image_url:            'https://resource.logitech.com/w_692,c_lpad,ar_4:3,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/mice/pro-x-superlight-2/gallery/pro-x-superlight-2-top-view-black.png',
  source_url:           'https://www.logitechg.com/en-us/products/gaming-mice/pro-x-superlight-2.910-006628.html',
  source_domain:        'logitechg.com',
  description:          "The Logitech G Pro X Superlight 2 is Logitech's lightest gaming mouse, engineered with LIGHTFORCE hybrid optical-mechanical switches and HERO 2 sensor. At just 60 grams, it delivers unmatched precision for esports athletes.",
  specs_count:          18,
  images_count:         5,
  features_count:       6,
  sources_count:        3,
};

const PLACEHOLDER_SPECS = [
  { id: '1', group: 'Performance', key: 'Sensor',        value: 'HERO 2',       unit: '',    ai_generated: true,  confidence: 95 },
  { id: '2', group: 'Performance', key: 'Max DPI',       value: '32000',        unit: 'DPI', ai_generated: true,  confidence: 92 },
  { id: '3', group: 'Performance', key: 'Polling Rate',  value: '2000',         unit: 'Hz',  ai_generated: true,  confidence: 90 },
  { id: '4', group: 'Performance', key: 'Acceleration',  value: '40',           unit: 'G',   ai_generated: false, confidence: 88 },
  { id: '5', group: 'Performance', key: 'Max Speed',     value: '500',          unit: 'IPS', ai_generated: true,  confidence: 85 },
  { id: '6', group: 'Physical',    key: 'Weight',        value: '60',           unit: 'g',   ai_generated: true,  confidence: 97 },
  { id: '7', group: 'Physical',    key: 'Length',        value: '125.9',        unit: 'mm',  ai_generated: true,  confidence: 94 },
  { id: '8', group: 'Physical',    key: 'Width',         value: '63.5',         unit: 'mm',  ai_generated: true,  confidence: 94 },
  { id: '9', group: 'Physical',    key: 'Height',        value: '40.0',         unit: 'mm',  ai_generated: true,  confidence: 94 },
  { id: '10',group: 'Connectivity',key: 'Connection',    value: 'LIGHTSPEED Wireless / USB-C', unit: '', ai_generated: true, confidence: 95 },
  { id: '11',group: 'Connectivity',key: 'Range',        value: '10',            unit: 'm',   ai_generated: true,  confidence: 80 },
  { id: '12',group: 'Power',       key: 'Battery Life',  value: '95',           unit: 'hrs', ai_generated: true,  confidence: 88 },
  { id: '13',group: 'Compatibility',key: 'OS Support',  value: 'Windows / macOS / Chrome OS', unit: '', ai_generated: false, confidence: 75 },
  { id: '14',group: 'Warranty',    key: 'Warranty',      value: '2',            unit: 'years',ai_generated: false,confidence: 100},
];

const PLACEHOLDER_FEATURES = [
  { id: '1', text: '60g ultralight design for fatigue-free extended gaming sessions', ai_generated: true,  confidence: 91, approved: true  },
  { id: '2', text: 'LIGHTFORCE hybrid optical-mechanical switches with 0.2ms response', ai_generated: true, confidence: 88, approved: true  },
  { id: '3', text: 'HERO 2 sensor with 32,000 DPI and zero smoothing',               ai_generated: true,  confidence: 93, approved: true  },
  { id: '4', text: '2000Hz polling rate for maximum precision',                       ai_generated: true,  confidence: 86, approved: false },
  { id: '5', text: 'Up to 95 hours battery life on a single charge',                 ai_generated: false, confidence: 95, approved: true  },
  { id: '6', text: 'PTFE feet for smooth, consistent glide on any surface',          ai_generated: true,  confidence: 78, approved: false },
];

const PLACEHOLDER_IMAGES = [
  { id: '1', url: 'https://resource.logitech.com/w_692,c_lpad,ar_4:3,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/mice/pro-x-superlight-2/gallery/pro-x-superlight-2-top-view-black.png', classification: 'Top',      is_primary: true,  source: 'logitechg.com' },
  { id: '2', url: 'https://resource.logitech.com/w_692,c_lpad,ar_4:3,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/mice/pro-x-superlight-2/gallery/pro-x-superlight-2-side-view-black.png',  classification: 'Side',     is_primary: false, source: 'logitechg.com' },
  { id: '3', url: 'https://resource.logitech.com/w_692,c_lpad,ar_4:3,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/mice/pro-x-superlight-2/gallery/pro-x-superlight-2-bottom-view-black.png',classification: 'Bottom',    is_primary: false, source: 'logitechg.com' },
  { id: '4', url: 'https://images.unsplash.com/photo-1628832307345-7404b47f1751?w=400', classification: 'Lifestyle', is_primary: false, source: 'unsplash.com' },
];

const PLACEHOLDER_SOURCES = [
  { id: '1', type: 'Manufacturer', domain: 'logitechg.com',      tier: 1, confidence: 96, status: 'verified',    evidence_count: 14, quote: 'The G Pro X Superlight 2 is engineered for esports athletes.', url: 'https://www.logitechg.com/en-us/products/gaming-mice/pro-x-superlight-2.910-006628.html', last_crawl: '2026-06-20' },
  { id: '2', type: 'Retailer',     domain: 'amazon.com',          tier: 3, confidence: 70, status: 'partial',     evidence_count: 6,  quote: 'HERO 2 sensor with 32,000 max DPI.',                           url: 'https://amazon.com/dp/B0BKZHB8JF', last_crawl: '2026-06-15' },
  { id: '3', type: 'Review',       domain: 'rtings.com',          tier: 2, confidence: 85, status: 'verified',    evidence_count: 8,  quote: 'Excellent sensor performance with near-zero jitter.',           url: 'https://www.rtings.com/mouse/reviews/logitech/g-pro-x-superlight-2', last_crawl: '2026-06-18' },
];

const PLACEHOLDER_HISTORY = [
  { id: '1', type: 'ai_research',    ts: '2026-06-20T14:32:00Z', actor: 'System (CrewAI)', note: '12 specs updated, 3 images added, description replaced. Confidence: 74%' },
  { id: '2', type: 'manual_edit',    ts: '2026-06-18T10:15:00Z', actor: 'admin@store.com', note: 'Corrected OS compatibility spec manually.' },
  { id: '3', type: 'ai_research',    ts: '2026-06-10T08:00:00Z', actor: 'System (CrewAI)', note: 'Initial AI repair run. Confidence: 58%' },
  { id: '4', type: 'verification',   ts: '2026-06-10T09:30:00Z', actor: 'admin@store.com', note: 'Flagged for review. Several specs unverified.' },
  { id: '5', type: 'created',        ts: '2026-01-10T09:00:00Z', actor: 'admin@store.com', note: 'Product created.' },
];

// ─── Shared UI helpers ────────────────────────────────────────────────────────

function VerificationBadge({ status }: { status: VerificationStatus }) {
  const cfg = {
    verified:     { label: 'Verified',     cls: 'bg-green-900/40 text-green-400 border-green-700/50',   icon: CheckCircle   },
    needs_review: { label: 'Needs Review', cls: 'bg-yellow-900/40 text-yellow-400 border-yellow-700/50', icon: AlertTriangle },
    rejected:     { label: 'Rejected',     cls: 'bg-red-900/40 text-red-400 border-red-700/50',          icon: XCircle      },
    unverified:   { label: 'Unverified',   cls: 'bg-gray-800 text-gray-500 border-gray-700',            icon: Clock        },
  }[status];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-inter text-xs ${cfg.cls}`}>
      <Icon className="w-3 h-3" />{cfg.label}
    </span>
  );
}

function ConfidencePill({ value, size = 'sm' }: { value: number; size?: 'sm' | 'lg' }) {
  const color = value >= 85 ? 'text-green-400' : value >= 60 ? 'text-yellow-400' : 'text-red-400';
  const bg    = value >= 85 ? 'bg-green-900/30 border-green-800/40' : value >= 60 ? 'bg-yellow-900/30 border-yellow-800/40' : 'bg-red-900/30 border-red-800/40';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded border font-rajdhani font-bold border ${bg} ${color} ${size === 'lg' ? 'text-base' : 'text-xs'}`}>
      {value}%
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="font-inter text-[10px] text-gray-600 uppercase tracking-widest mb-2">{children}</p>;
}

function Field({ label, children, editable = false }: { label: string; children: React.ReactNode; editable?: boolean }) {
  return (
    <div>
      <label className="block font-inter text-xs text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder }: { value: string; onChange?: (v: string) => void; placeholder?: string }) {
  return (
    <input value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder}
      className="w-full px-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white placeholder-gray-700 focus:outline-none focus:border-gray-600 transition-colors" />
  );
}

function ReadOnly({ value }: { value: string }) {
  return <p className="font-inter text-sm text-gray-400">{value || '—'}</p>;
}

// ─── Tab: General ─────────────────────────────────────────────────────────────

function TabGeneral() {
  const p = PLACEHOLDER_PRODUCT;
  const [name,      setName]      = useState(p.name);
  const [brand,     setBrand]     = useState(p.brand);
  const [category,  setCategory]  = useState(p.category);
  const [sku,       setSku]       = useState(p.sku);
  const [price,     setPrice]     = useState(String(p.price));
  const [salePrice, setSalePrice] = useState(String(p.sale_price));
  const [stock,     setStock]     = useState(String(p.stock));
  const [active,    setActive]    = useState(p.is_active);

  return (
    <div className="space-y-6">
      <div>
        <SectionLabel>Identity</SectionLabel>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <Field label="Product Name">
              <TextInput value={name} onChange={setName} />
            </Field>
          </div>
          <Field label="Brand"><TextInput value={brand ?? ''} onChange={setBrand} /></Field>
          <Field label="Category"><TextInput value={category ?? ''} onChange={setCategory} /></Field>
          <Field label="SKU / Model Number"><TextInput value={sku} onChange={setSku} /></Field>
        </div>
      </div>

      <div>
        <SectionLabel>Pricing & Inventory</SectionLabel>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Field label="Price ($)">
            <input type="number" value={price} onChange={e => setPrice(e.target.value)} min="0" step="0.01"
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-gray-600" />
          </Field>
          <Field label="Sale Price ($)">
            <input type="number" value={salePrice} onChange={e => setSalePrice(e.target.value)} min="0" step="0.01"
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-gray-600" />
          </Field>
          <Field label="Stock">
            <input type="number" value={stock} onChange={e => setStock(e.target.value)} min="0"
              className="w-full px-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-gray-600" />
          </Field>
        </div>
      </div>

      <div>
        <SectionLabel>Visibility</SectionLabel>
        <div className="flex items-center justify-between bg-[#1a1a1a] border border-gray-800 rounded-lg px-4 py-3">
          <div>
            <p className="font-inter text-sm text-white">Visible in storefront</p>
            <p className="font-inter text-xs text-gray-600 mt-0.5">Product appears in catalog and search results</p>
          </div>
          <button onClick={() => setActive(v => !v)}
            className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors ${active ? 'bg-cyan-600' : 'bg-gray-700'}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${active ? 'translate-x-5' : ''}`} />
          </button>
        </div>
      </div>

      <div>
        <SectionLabel>Record Info</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Created"><ReadOnly value={new Date(p.created_at).toLocaleString()} /></Field>
          <Field label="Updated"><ReadOnly value={new Date(p.updated_at).toLocaleString()} /></Field>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Images ──────────────────────────────────────────────────────────────

const IMAGE_CLASSIFICATIONS = ['Primary','Front','Rear','Top','Bottom','Side','Packaging','Lifestyle','RGB On','RGB Off','Accessories','Manual','Unknown'];

function TabImages() {
  const [images, setImages] = useState(PLACEHOLDER_IMAGES);
  const [addUrl, setAddUrl] = useState('');

  const setPrimary = (id: string) => setImages(prev => prev.map(i => ({ ...i, is_primary: i.id === id })));
  const remove     = (id: string) => setImages(prev => prev.filter(i => i.id !== id));
  const setClass   = (id: string, cls: string) => setImages(prev => prev.map(i => i.id === id ? { ...i, classification: cls } : i));

  return (
    <div className="space-y-4">
      {/* Primary image hero */}
      {images.find(i => i.is_primary) && (
        <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-4 flex gap-4">
          <img src={images.find(i => i.is_primary)!.url} alt="Primary"
            className="w-24 h-24 object-contain rounded-lg bg-[#111] border border-gray-800 flex-shrink-0"
            onError={e => { (e.target as HTMLImageElement).style.display='none'; }} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Star className="w-3.5 h-3.5 text-yellow-400" />
              <span className="font-inter text-xs text-yellow-400">Primary Image</span>
            </div>
            <p className="font-inter text-xs text-gray-500 truncate">{images.find(i => i.is_primary)!.url}</p>
            <p className="font-inter text-xs text-gray-600 mt-1">Source: {images.find(i => i.is_primary)!.source}</p>
          </div>
        </div>
      )}

      {/* Gallery grid */}
      <div>
        <SectionLabel>Gallery ({images.length})</SectionLabel>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {images.map(img => (
            <div key={img.id} className={`relative rounded-xl overflow-hidden border ${img.is_primary ? 'border-yellow-700/50' : 'border-gray-800'} bg-[#1a1a1a] group`}>
              <div className="aspect-square bg-[#111] flex items-center justify-center overflow-hidden">
                <img src={img.url} alt={img.classification}
                  className="w-full h-full object-contain p-2"
                  onError={e => { (e.target as HTMLImageElement).style.opacity='0.2'; }} />
              </div>
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                <div className="flex justify-between items-start">
                  {!img.is_primary && (
                    <button onClick={() => setPrimary(img.id)} title="Set as primary"
                      className="p-1 rounded bg-yellow-700/80 text-yellow-300 hover:bg-yellow-600">
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                  {img.is_primary && <span className="text-[10px] text-yellow-400 font-inter bg-yellow-900/50 px-1.5 py-0.5 rounded">Primary</span>}
                  <button onClick={() => remove(img.id)} className="p-1 rounded bg-red-900/80 text-red-300 hover:bg-red-700 ml-auto">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <a href={img.url} target="_blank" rel="noopener noreferrer"
                  className="self-center p-1.5 rounded bg-black/60 text-gray-300 hover:text-white">
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              {/* Classification badge */}
              <div className="px-2 py-1.5 border-t border-gray-800">
                <select value={img.classification} onChange={e => setClass(img.id, e.target.value)}
                  className="w-full bg-transparent font-inter text-[11px] text-gray-400 focus:outline-none">
                  {IMAGE_CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          ))}

          {/* Add image tile */}
          <div className="rounded-xl border-2 border-dashed border-gray-800 aspect-square flex flex-col items-center justify-center gap-2 p-3 hover:border-gray-600 transition-colors">
            <Plus className="w-5 h-5 text-gray-600" />
            <input value={addUrl} onChange={e => setAddUrl(e.target.value)}
              placeholder="Paste image URL…"
              className="w-full text-[10px] font-inter text-gray-500 bg-transparent border-none focus:outline-none text-center placeholder-gray-700" />
            {addUrl && (
              <button onClick={() => {
                setImages(prev => [...prev, { id: String(Date.now()), url: addUrl, classification: 'Unknown', is_primary: false, source: 'manual' }]);
                setAddUrl('');
              }} className="text-[10px] font-inter text-cyan-400 hover:text-cyan-300">Add</button>
            )}
          </div>
        </div>
      </div>
      <p className="font-inter text-xs text-gray-700">Drag-to-reorder and upload support coming in Phase 3.</p>
    </div>
  );
}

// ─── Tab: Specifications ──────────────────────────────────────────────────────

function TabSpecs() {
  const [specs,      setSpecs]     = useState(PLACEHOLDER_SPECS);
  const [editingId,  setEditingId] = useState<string | null>(null);
  const [editKey,    setEditKey]   = useState('');
  const [editValue,  setEditValue] = useState('');
  const [editUnit,   setEditUnit]  = useState('');
  const [newKey,     setNewKey]    = useState('');
  const [newValue,   setNewValue]  = useState('');
  const [newGroup,   setNewGroup]  = useState('Other');

  const groups = [...new Set(specs.map(s => s.group))];

  const startEdit = (s: typeof PLACEHOLDER_SPECS[0]) => {
    setEditingId(s.id); setEditKey(s.key); setEditValue(s.value); setEditUnit(s.unit);
  };
  const saveEdit = (id: string) => {
    setSpecs(prev => prev.map(s => s.id === id ? { ...s, key: editKey, value: editValue, unit: editUnit, ai_generated: false } : s));
    setEditingId(null);
  };
  const deleteSpec = (id: string) => setSpecs(prev => prev.filter(s => s.id !== id));
  const addSpec    = () => {
    if (!newKey.trim() || !newValue.trim()) return;
    setSpecs(prev => [...prev, { id: String(Date.now()), group: newGroup, key: newKey, value: newValue, unit: '', ai_generated: false, confidence: 100 }]);
    setNewKey(''); setNewValue('');
  };

  return (
    <div className="space-y-5">
      {groups.map(group => (
        <div key={group}>
          <SectionLabel>{group}</SectionLabel>
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden">
            {specs.filter(s => s.group === group).map((spec, i, arr) => (
              <div key={spec.id} className={`flex items-center gap-3 px-4 py-2.5 ${i < arr.length - 1 ? 'border-b border-gray-800/50' : ''} group hover:bg-[#222]/50 transition-colors`}>
                {editingId === spec.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input value={editKey}   onChange={e => setEditKey(e.target.value)}   className="w-36 px-2 py-1 bg-[#111] border border-gray-700 rounded text-xs text-white font-inter focus:outline-none focus:border-cyan-700" />
                    <input value={editValue} onChange={e => setEditValue(e.target.value)} className="flex-1 px-2 py-1 bg-[#111] border border-gray-700 rounded text-xs text-white font-inter focus:outline-none focus:border-cyan-700" />
                    <input value={editUnit}  onChange={e => setEditUnit(e.target.value)}  className="w-16 px-2 py-1 bg-[#111] border border-gray-700 rounded text-xs text-white font-inter focus:outline-none focus:border-cyan-700" placeholder="unit" />
                    <button onClick={() => saveEdit(spec.id)} className="text-cyan-400 hover:text-cyan-300 font-inter text-xs">Save</button>
                    <button onClick={() => setEditingId(null)} className="text-gray-600 hover:text-gray-400 font-inter text-xs">Cancel</button>
                  </div>
                ) : (
                  <>
                    <GripVertical className="w-3.5 h-3.5 text-gray-800 group-hover:text-gray-600 flex-shrink-0 cursor-grab" />
                    <span className="font-inter text-xs text-gray-500 w-40 flex-shrink-0">{spec.key}</span>
                    <span className="font-inter text-sm text-white flex-1">{spec.value}{spec.unit ? ` ${spec.unit}` : ''}</span>
                    {spec.ai_generated
                      ? <span className="font-inter text-[9px] px-1.5 py-0.5 rounded bg-purple-900/30 text-purple-400 border border-purple-800/40 flex-shrink-0">AI</span>
                      : <span className="font-inter text-[9px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-600 border border-gray-700 flex-shrink-0">Manual</span>
                    }
                    <span className={`font-rajdhani text-xs flex-shrink-0 w-8 text-right ${spec.confidence >= 85 ? 'text-green-400' : spec.confidence >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{spec.confidence}%</span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => startEdit(spec)} className="p-1 rounded text-gray-600 hover:text-gray-300 hover:bg-gray-800 transition-colors"><MoreHorizontal className="w-3.5 h-3.5" /></button>
                      <button onClick={() => deleteSpec(spec.id)} className="p-1 rounded text-gray-700 hover:text-red-400 hover:bg-red-900/20 transition-colors"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Add spec row */}
      <div>
        <SectionLabel>Add Specification</SectionLabel>
        <div className="flex gap-2 items-end">
          <div className="flex-shrink-0">
            <select value={newGroup} onChange={e => setNewGroup(e.target.value)}
              className="px-2 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-xs text-gray-400 focus:outline-none">
              {['Performance','Connectivity','Power','Physical','Dimensions','Compatibility','Warranty','Package Contents','Other'].map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
          <input value={newKey}   onChange={e => setNewKey(e.target.value)}   placeholder="Field name" className="flex-1 px-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white placeholder-gray-700 focus:outline-none focus:border-gray-600" />
          <input value={newValue} onChange={e => setNewValue(e.target.value)} placeholder="Value"      className="flex-1 px-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white placeholder-gray-700 focus:outline-none focus:border-gray-600" />
          <button onClick={addSpec} className="px-3 py-2 rounded-lg bg-cyan-800/50 text-cyan-400 hover:bg-cyan-800 font-rajdhani font-semibold text-sm transition-all flex-shrink-0">
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Features ────────────────────────────────────────────────────────────

function TabFeatures() {
  const [features, setFeatures] = useState(PLACEHOLDER_FEATURES);
  const [newText,  setNewText]  = useState('');
  const [editId,   setEditId]   = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const add = () => {
    if (!newText.trim()) return;
    setFeatures(prev => [...prev, { id: String(Date.now()), text: newText.trim(), ai_generated: false, confidence: 100, approved: false }]);
    setNewText('');
  };
  const remove  = (id: string) => setFeatures(prev => prev.filter(f => f.id !== id));
  const approve = (id: string) => setFeatures(prev => prev.map(f => f.id === id ? { ...f, approved: true  } : f));
  const reject  = (id: string) => setFeatures(prev => prev.filter(f => f.id !== id));
  const saveEdit= (id: string) => {
    setFeatures(prev => prev.map(f => f.id === id ? { ...f, text: editText, ai_generated: false } : f));
    setEditId(null);
  };

  return (
    <div className="space-y-3 max-w-2xl">
      {features.map(f => (
        <div key={f.id} className={`flex items-start gap-3 px-4 py-3 rounded-xl border ${f.approved ? 'bg-[#1a1a1a] border-gray-800' : 'bg-yellow-900/10 border-yellow-800/30'} group`}>
          <GripVertical className="w-4 h-4 text-gray-700 mt-0.5 flex-shrink-0 cursor-grab group-hover:text-gray-500" />
          <div className="flex-1 min-w-0">
            {editId === f.id ? (
              <div className="flex gap-2">
                <input value={editText} onChange={e => setEditText(e.target.value)}
                  className="flex-1 px-2 py-1 bg-[#111] border border-gray-700 rounded text-sm text-white font-inter focus:outline-none" />
                <button onClick={() => saveEdit(f.id)} className="text-cyan-400 text-xs font-inter">Save</button>
                <button onClick={() => setEditId(null)} className="text-gray-600 text-xs font-inter">Cancel</button>
              </div>
            ) : (
              <p className="font-inter text-sm text-white leading-snug">{f.text}</p>
            )}
            <div className="flex items-center gap-2 mt-1.5">
              {f.ai_generated
                ? <span className="font-inter text-[9px] px-1.5 py-0.5 rounded bg-purple-900/30 text-purple-400 border border-purple-800/40">AI Generated</span>
                : <span className="font-inter text-[9px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-600 border border-gray-700">Manual</span>
              }
              {!f.approved && <span className="font-inter text-[9px] px-1.5 py-0.5 rounded bg-yellow-900/30 text-yellow-400 border border-yellow-800/40">Pending Review</span>}
              <span className={`font-rajdhani text-xs ${f.confidence >= 85 ? 'text-green-400' : 'text-yellow-400'}`}>{f.confidence}%</span>
            </div>
          </div>
          <div className="flex gap-1 flex-shrink-0">
            {!f.approved && (
              <button onClick={() => approve(f.id)} title="Approve" className="p-1.5 rounded bg-green-900/30 text-green-400 hover:bg-green-900/60 transition-all"><CheckCircle className="w-3.5 h-3.5" /></button>
            )}
            <button onClick={() => { setEditId(f.id); setEditText(f.text); }} className="p-1.5 rounded bg-gray-800 text-gray-500 hover:text-white hover:bg-gray-700 transition-all opacity-0 group-hover:opacity-100">
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => remove(f.id)} className="p-1.5 rounded bg-red-900/20 text-red-500 hover:bg-red-900/50 transition-all opacity-0 group-hover:opacity-100"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      ))}
      <div className="flex gap-2 pt-1">
        <input value={newText} onChange={e => setNewText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()}
          placeholder="Add a feature…"
          className="flex-1 px-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white placeholder-gray-700 focus:outline-none focus:border-gray-600" />
        <button onClick={add} className="px-3 py-2 rounded-lg bg-cyan-800/50 text-cyan-400 hover:bg-cyan-800 transition-all">
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Tab: Descriptions ────────────────────────────────────────────────────────

function TabDescriptions() {
  const [desc,     setDesc]     = useState(PLACEHOLDER_PRODUCT.description);
  const [approved, setApproved] = useState(false);

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <SectionLabel>Description</SectionLabel>
          <div className="flex items-center gap-2">
            <span className="font-inter text-[9px] px-1.5 py-0.5 rounded bg-purple-900/30 text-purple-400 border border-purple-800/40">AI Generated</span>
            {!approved && <span className="font-inter text-[9px] px-1.5 py-0.5 rounded bg-yellow-900/30 text-yellow-400 border border-yellow-800/40">Pending Review</span>}
          </div>
        </div>
        <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={6}
          className="w-full px-3 py-2.5 bg-[#1a1a1a] border border-gray-800 rounded-xl font-inter text-sm text-white leading-relaxed focus:outline-none focus:border-gray-600 resize-y" />
        <div className="flex items-center justify-between mt-1">
          <p className="font-inter text-xs text-gray-600">{desc.length} characters</p>
          <div className="flex gap-2">
            <span className="font-inter text-xs text-gray-600">Last AI Research: {new Date(PLACEHOLDER_PRODUCT.last_repair_at).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={() => setApproved(true)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-900/30 text-green-400 border border-green-800/50 hover:bg-green-900/60 font-rajdhani font-semibold text-sm transition-all">
          <CheckCircle className="w-4 h-4" /> Approve
        </button>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-900/30 text-purple-400 border border-purple-800/50 hover:bg-purple-900/60 font-rajdhani font-semibold text-sm transition-all">
          <RefreshCw className="w-4 h-4" /> Regenerate
        </button>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-900/30 text-red-400 border border-red-800/50 hover:bg-red-900/60 font-rajdhani font-semibold text-sm transition-all">
          <XCircle className="w-4 h-4" /> Reject
        </button>
      </div>
    </div>
  );
}

// ─── Tab: AI Verification ─────────────────────────────────────────────────────

function TabAI() {
  const p = PLACEHOLDER_PRODUCT;

  const qaIssues = [
    { severity: 'critical', message: 'Source URL is a retailer page, not the manufacturer.' },
    { severity: 'major',    message: 'DPI value not confirmed by manufacturer specification sheet.' },
    { severity: 'minor',    message: 'Battery life claim differs slightly between sources (95h vs 90h).' },
    { severity: 'minor',    message: 'Weight verified but Dimensions not cross-referenced.' },
  ];

  const severityColor = { critical: 'bg-red-900/30 text-red-400 border-red-800/50', major: 'bg-orange-900/30 text-orange-400 border-orange-800/50', minor: 'bg-yellow-900/30 text-yellow-400 border-yellow-800/50' };

  return (
    <div className="space-y-5 max-w-2xl">
      {/* Status row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-3">
          <SectionLabel>Status</SectionLabel>
          <VerificationBadge status={p.verification_status as VerificationStatus} />
        </div>
        <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-3">
          <SectionLabel>Overall Confidence</SectionLabel>
          <p className={`font-rajdhani font-bold text-2xl ${p.overall_confidence >= 85 ? 'text-green-400' : p.overall_confidence >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{p.overall_confidence}%</p>
        </div>
        <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-3">
          <SectionLabel>Repair Attempts</SectionLabel>
          <p className="font-rajdhani font-bold text-2xl text-gray-300">{p.repair_attempts}</p>
        </div>
      </div>

      {/* Confidence breakdown */}
      <div>
        <SectionLabel>Confidence Breakdown</SectionLabel>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            { label: 'Image',       value: p.image_confidence       },
            { label: 'Spec',        value: p.spec_confidence        },
            { label: 'Description', value: p.description_confidence },
            { label: 'Source',      value: p.source_confidence      },
            { label: 'Features',    value: p.feature_confidence     },
          ].map(({ label, value }) => {
            const color = value >= 85 ? 'text-green-400' : value >= 60 ? 'text-yellow-400' : 'text-red-400';
            const bg    = value >= 85 ? 'border-green-800/40 bg-green-900/10' : value >= 60 ? 'border-yellow-800/40 bg-yellow-900/10' : 'border-red-800/40 bg-red-900/10';
            return (
              <div key={label} className={`rounded-lg border p-3 ${bg}`}>
                <p className="font-inter text-[10px] text-gray-500 mb-0.5">{label}</p>
                <p className={`font-rajdhani font-bold text-lg ${color}`}>{value}%</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI metadata */}
      <div>
        <SectionLabel>Research Metadata</SectionLabel>
        <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl divide-y divide-gray-800/50">
          {[
            ['Research Date',    new Date(p.last_repair_at).toLocaleString()],
            ['AI Engine',        'CrewAI v1 / MockProvider v0.0.0'],
            ['Model',            'placeholder (connect in Phase 3)'],
            ['Prompt Version',   'v1.2.0'],
            ['High Tier Sources','1 of 3'],
            ['Review Required',  'Yes'],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between px-4 py-2.5">
              <span className="font-inter text-xs text-gray-500">{label}</span>
              <span className="font-inter text-xs text-gray-300">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* QA Issues */}
      <div>
        <SectionLabel>QA Issues ({qaIssues.length})</SectionLabel>
        <div className="space-y-2">
          {qaIssues.map((issue, i) => (
            <div key={i} className={`flex items-start gap-3 px-3 py-2.5 rounded-lg border ${severityColor[issue.severity as keyof typeof severityColor]}`}>
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <span className="font-inter text-[9px] uppercase tracking-wide mr-2 opacity-70">{issue.severity}</span>
                <span className="font-inter text-xs">{issue.message}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-900/30 text-purple-400 border border-purple-800/50 hover:bg-purple-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95">
          <RefreshCw className="w-4 h-4" /> Run AI Again
        </button>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-900/30 text-green-400 border border-green-800/50 hover:bg-green-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95">
          <CheckCircle className="w-4 h-4" /> Approve
        </button>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-yellow-900/30 text-yellow-400 border border-yellow-800/50 hover:bg-yellow-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95">
          <Clock className="w-4 h-4" /> Mark Reviewed
        </button>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-900/30 text-red-400 border border-red-800/50 hover:bg-red-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95">
          <XCircle className="w-4 h-4" /> Reject
        </button>
      </div>
    </div>
  );
}

// ─── Tab: Sources ─────────────────────────────────────────────────────────────

function TabSources() {
  const [filter, setFilter] = useState('');
  const filtered = PLACEHOLDER_SOURCES.filter(s => !filter || s.type.toLowerCase() === filter.toLowerCase());
  const tierColor = (t: number) => t === 1 ? 'text-green-400' : t === 2 ? 'text-yellow-400' : 'text-orange-400';

  return (
    <div className="space-y-3">
      {/* Filter row */}
      <div className="flex gap-2 flex-wrap">
        {['', 'Manufacturer', 'Retailer', 'Review', 'Support', 'Community', 'Manual'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg font-inter text-xs transition-all ${filter === f ? 'bg-cyan-800/50 text-cyan-400 border border-cyan-700/50' : 'bg-[#1a1a1a] text-gray-500 border border-gray-800 hover:text-gray-300'}`}>
            {f || 'All'}
          </button>
        ))}
      </div>

      {/* Sources table */}
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              {['Type','Domain','Tier','Confidence','Status','Evidence','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-rajdhani text-xs text-gray-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(src => (
              <tr key={src.id} className="border-b border-gray-800/50 hover:bg-[#222]/40 transition-colors">
                <td className="px-4 py-3">
                  <span className="font-inter text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded">{src.type}</span>
                </td>
                <td className="px-4 py-3 font-inter text-sm text-gray-300">{src.domain}</td>
                <td className="px-4 py-3">
                  <span className={`font-rajdhani font-bold text-sm ${tierColor(src.tier)}`}>T{src.tier}</span>
                </td>
                <td className="px-4 py-3"><ConfidencePill value={src.confidence} /></td>
                <td className="px-4 py-3">
                  <span className={`font-inter text-xs px-2 py-0.5 rounded border ${src.status === 'verified' ? 'bg-green-900/30 text-green-400 border-green-800/40' : 'bg-yellow-900/30 text-yellow-400 border-yellow-800/40'}`}>
                    {src.status}
                  </span>
                </td>
                <td className="px-4 py-3 font-inter text-sm text-gray-400">{src.evidence_count}</td>
                <td className="px-4 py-3">
                  <a href={src.url} target="_blank" rel="noopener noreferrer"
                    className="p-1.5 rounded bg-gray-800 text-gray-500 hover:text-white hover:bg-gray-700 transition-all inline-flex">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Supporting quotes */}
      <div>
        <SectionLabel>Supporting Quotes</SectionLabel>
        {PLACEHOLDER_SOURCES.filter(s => !filter || s.type.toLowerCase() === filter.toLowerCase()).map(src => (
          <div key={src.id} className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-4 mb-2">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="font-inter text-sm text-gray-300 italic">"{src.quote}"</p>
                <p className="font-inter text-xs text-gray-600 mt-1.5">{src.domain} · Last crawled {src.last_crawl}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tab: History ─────────────────────────────────────────────────────────────

function TabHistory() {
  const typeIcon = {
    created:       { icon: Plus,        color: 'text-cyan-400',   bg: 'bg-cyan-900/30'   },
    ai_research:   { icon: RefreshCw,   color: 'text-purple-400', bg: 'bg-purple-900/30' },
    manual_edit:   { icon: FileText,    color: 'text-blue-400',   bg: 'bg-blue-900/30'   },
    verification:  { icon: ShieldCheck, color: 'text-yellow-400', bg: 'bg-yellow-900/30' },
    approved:      { icon: CheckCircle, color: 'text-green-400',  bg: 'bg-green-900/30'  },
    rejected:      { icon: XCircle,     color: 'text-red-400',    bg: 'bg-red-900/30'    },
  };

  return (
    <div className="relative max-w-lg">
      <div className="absolute left-5 top-0 bottom-0 w-px bg-gray-800" />
      <div className="space-y-4">
        {PLACEHOLDER_HISTORY.map(event => {
          const cfg = typeIcon[event.type as keyof typeof typeIcon] ?? typeIcon.manual_edit;
          const Icon = cfg.icon;
          return (
            <div key={event.id} className="relative pl-12">
              <div className={`absolute left-3 w-5 h-5 rounded-full flex items-center justify-center ${cfg.bg} border border-gray-800`}>
                <Icon className={`w-2.5 h-2.5 ${cfg.color}`} />
              </div>
              <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl px-4 py-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-rajdhani font-semibold text-sm text-white capitalize">{event.type.replace('_', ' ')}</span>
                  <span className="font-inter text-xs text-gray-600">{new Date(event.ts).toLocaleString()}</span>
                </div>
                <p className="font-inter text-xs text-gray-400 leading-relaxed">{event.note}</p>
                <p className="font-inter text-[10px] text-gray-700 mt-1">{event.actor}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Tab: Raw AI Data ─────────────────────────────────────────────────────────

const RAW_SECTIONS = [
  {
    label: 'Latest ProductResearchResult',
    data: {
      sourceUrl: 'https://www.logitechg.com/en-us/products/gaming-mice/pro-x-superlight-2.910-006628.html',
      sourceDomain: 'logitechg.com',
      description: 'The G Pro X Superlight 2 is engineered for esports athletes...',
      images: ['https://resource.logitech.com/…/pro-x-superlight-2-top-view-black.png'],
      specs: { Sensor: 'HERO 2', 'Max DPI': '32000', Weight: '60g' },
      features: ['60g ultralight design', 'HERO 2 sensor', 'LIGHTFORCE switches'],
      confidence: { image: 88, spec: 70, description: 65, source: 82, feature: 62 },
      warnings: ['Source page is a retailer, not manufacturer'],
      reviewRequired: true,
    },
  },
  {
    label: 'EvidenceGraph',
    data: {
      nodes: [
        { id: 'n1', type: 'source', label: 'Logitech Official', url: 'logitechg.com', confidence: 96 },
        { id: 'n2', type: 'claim',  label: 'Weight: 60g',       confidence: 97 },
        { id: 'n3', type: 'claim',  label: 'HERO 2 Sensor',     confidence: 95 },
      ],
      edges: [
        { from: 'n1', to: 'n2', relation: 'supports', confidence: 97 },
        { from: 'n1', to: 'n3', relation: 'supports', confidence: 95 },
      ],
    },
  },
  {
    label: 'QA Output',
    data: {
      passed: false,
      critical: 1, major: 1, minor: 2,
      issues: [
        { severity: 'critical', field: 'source_url',    message: 'Not a manufacturer page' },
        { severity: 'major',    field: 'spec.max_dpi',  message: 'Unconfirmed by spec sheet' },
        { severity: 'minor',    field: 'spec.battery',  message: 'Value discrepancy across sources' },
        { severity: 'minor',    field: 'spec.dimensions',message: 'Not cross-referenced' },
      ],
    },
  },
  {
    label: 'Category Intelligence',
    data: {
      category: 'Mice',
      requiredFields: ['DPI', 'Sensor', 'Polling Rate', 'Weight', 'Connection'],
      optionalFields: ['Battery Life', 'RGB', 'Programmable Buttons'],
      missingRequired: [],
      missingOptional: ['RGB', 'Programmable Buttons'],
      categoryMatchScore: 92,
    },
  },
];

function TabRaw() {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['Latest ProductResearchResult']));
  const [search,   setSearch]   = useState('');
  const [copied,   setCopied]   = useState(false);

  const toggle = (label: string) => setExpanded(prev => {
    const n = new Set(prev); n.has(label) ? n.delete(label) : n.add(label); return n;
  });

  const copyAll = () => {
    const all = Object.fromEntries(RAW_SECTIONS.map(s => [s.label, s.data]));
    navigator.clipboard.writeText(JSON.stringify(all, null, 2));
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const highlight = (json: string) => {
    if (!search) return json;
    return json.replace(new RegExp(`(${search})`, 'gi'), '<mark class="bg-yellow-500/30 text-yellow-300">$1</mark>');
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-600" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search JSON…"
            className="w-full pl-9 pr-3 py-2 bg-[#1a1a1a] border border-gray-800 rounded-lg font-inter text-sm text-white placeholder-gray-700 focus:outline-none focus:border-gray-600" />
        </div>
        <button onClick={copyAll}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1a1a1a] border border-gray-800 text-gray-400 hover:text-white font-inter text-sm transition-all">
          <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy All'}
        </button>
      </div>

      {RAW_SECTIONS.map(section => {
        const json = JSON.stringify(section.data, null, 2);
        const open = expanded.has(section.label);
        return (
          <div key={section.label} className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden">
            <button onClick={() => toggle(section.label)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#222]/50 transition-colors">
              <span className="font-rajdhani font-semibold text-sm text-white">{section.label}</span>
              <div className="flex items-center gap-2">
                <span className="font-inter text-xs text-gray-600">{json.split('\n').length} lines</span>
                {open ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
              </div>
            </button>
            {open && (
              <div className="border-t border-gray-800 relative">
                <button onClick={() => { navigator.clipboard.writeText(json); }}
                  className="absolute top-2 right-2 p-1.5 rounded bg-gray-800 text-gray-500 hover:text-white transition-colors z-10">
                  <Copy className="w-3 h-3" />
                </button>
                <pre className="px-4 py-3 overflow-x-auto font-mono text-xs text-gray-300 leading-relaxed max-h-72 overflow-y-auto"
                  dangerouslySetInnerHTML={{ __html: highlight(json) }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Left sidebar nav ─────────────────────────────────────────────────────────

const SIDEBAR_TABS: { id: TabId; label: string; icon: React.ElementType; badge?: string }[] = [
  { id: 'general',      label: 'General',         icon: Info       },
  { id: 'images',       label: 'Images',           icon: ImageIcon, badge: '5' },
  { id: 'specs',        label: 'Specifications',   icon: Database,  badge: '14' },
  { id: 'features',     label: 'Features',         icon: Zap,       badge: '6' },
  { id: 'descriptions', label: 'Descriptions',     icon: FileText   },
  { id: 'ai',           label: 'AI Verification',  icon: ShieldCheck },
  { id: 'sources',      label: 'Sources',           icon: Globe,     badge: '3' },
  { id: 'history',      label: 'History',           icon: History    },
  { id: 'raw',          label: 'Raw AI Data',       icon: Code2      },
];

// ─── Right panel ──────────────────────────────────────────────────────────────

function RightPanel({ onApprove, onReject }: { onApprove: () => void; onReject: () => void }) {
  const p = PLACEHOLDER_PRODUCT;
  return (
    <div className="space-y-4">
      {/* Primary image */}
      <div className="rounded-xl overflow-hidden border border-gray-800 bg-[#1a1a1a]">
        <img src={p.image_url} alt={p.name}
          className="w-full aspect-square object-contain p-4 bg-[#111]"
          onError={e => { (e.target as HTMLImageElement).style.opacity = '0.2'; }} />
      </div>

      {/* Status + confidence */}
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-3 space-y-2">
        <VerificationBadge status={p.verification_status as VerificationStatus} />
        <div className="flex items-center justify-between">
          <span className="font-inter text-xs text-gray-500">Confidence</span>
          <ConfidencePill value={p.overall_confidence} />
        </div>
      </div>

      {/* Counts */}
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl divide-y divide-gray-800/50">
        {[
          { label: 'Specifications', value: p.specs_count    },
          { label: 'Features',       value: p.features_count },
          { label: 'Images',         value: p.images_count   },
          { label: 'Sources',        value: p.sources_count  },
        ].map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between px-3 py-2.5">
            <span className="font-inter text-xs text-gray-500">{label}</span>
            <span className="font-rajdhani font-bold text-sm text-white">{value}</span>
          </div>
        ))}
      </div>

      {/* Research info */}
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl px-3 py-3 space-y-1">
        <p className="font-inter text-[10px] text-gray-600 uppercase tracking-wide mb-1.5">Last Research</p>
        <p className="font-inter text-xs text-gray-400">{new Date(p.last_repair_at).toLocaleDateString()}</p>
        <p className="font-inter text-[10px] text-gray-600">{p.repair_attempts} repair attempts</p>
      </div>

      {/* Quick actions */}
      <div className="space-y-2">
        <button className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-purple-900/30 text-purple-400 border border-purple-800/50 hover:bg-purple-900/60 font-rajdhani font-semibold text-sm transition-all">
          <RefreshCw className="w-3.5 h-3.5" /> Run AI
        </button>
        <button onClick={onApprove} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-green-900/30 text-green-400 border border-green-800/50 hover:bg-green-900/60 font-rajdhani font-semibold text-sm transition-all">
          <CheckCircle className="w-3.5 h-3.5" /> Approve
        </button>
        <button onClick={onReject} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-900/30 text-red-400 border border-red-800/50 hover:bg-red-900/60 font-rajdhani font-semibold text-sm transition-all">
          <XCircle className="w-3.5 h-3.5" /> Reject
        </button>
        <button className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 font-rajdhani font-semibold text-sm transition-all">
          <Download className="w-3.5 h-3.5" /> Export JSON
        </button>
      </div>
    </div>
  );
}

// ─── Root component ───────────────────────────────────────────────────────────

export function ProductDetailEditor({ productId, onBack }: ProductDetailEditorProps) {
  const [activeTab, setActiveTab] = useState<TabId>('general');
  const p = PLACEHOLDER_PRODUCT;

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col">

      {/* ── Top header ────────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-20 bg-[#0a0a0a]/95 backdrop-blur border-b border-gray-800 px-4 sm:px-6 py-3">
        <div className="max-w-screen-2xl mx-auto flex items-center gap-3 flex-wrap">
          {/* Back + identity */}
          <button onClick={onBack} className="text-gray-600 hover:text-white transition-colors flex-shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-orbitron text-base text-white truncate">{p.name}</h1>
              {p.brand    && <span className="font-inter text-xs text-gray-500 hidden sm:inline">{p.brand}</span>}
              {p.brand    && <span className="text-gray-700 hidden sm:inline">·</span>}
              {p.category && <span className="font-inter text-xs text-gray-500 hidden sm:inline">{p.category}</span>}
            </div>
          </div>
          {/* Badges */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <VerificationBadge status={p.verification_status as VerificationStatus} />
            <ConfidencePill value={p.overall_confidence} />
          </div>
          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-900/30 text-purple-400 border border-purple-800/50 hover:bg-purple-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95">
              <RefreshCw className="w-3.5 h-3.5" /> Run AI
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-900/30 text-green-400 border border-green-800/50 hover:bg-green-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95">
              <CheckCircle className="w-3.5 h-3.5" /> Approve
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-900/30 text-red-400 border border-red-800/50 hover:bg-red-900/60 font-rajdhani font-semibold text-sm transition-all active:scale-95">
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-800/50 text-white font-rajdhani font-semibold text-sm transition-all active:scale-95 hover:bg-cyan-700">
              <Save className="w-3.5 h-3.5" /> Save
            </button>
            <button onClick={onBack} className="p-1.5 rounded-lg bg-gray-800 text-gray-500 hover:text-white hover:bg-gray-700 transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Body: sidebar + content + right panel ─────────────────────────── */}
      <div className="flex-1 flex max-w-screen-2xl mx-auto w-full px-4 sm:px-6 py-4 gap-4 min-h-0">

        {/* Left sidebar */}
        <aside className="w-44 flex-shrink-0 hidden lg:block">
          <nav className="sticky top-20 space-y-0.5">
            {SIDEBAR_TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#1a1a1a] text-white border border-gray-700'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-[#111]'
                }`}>
                <tab.icon className={`w-4 h-4 flex-shrink-0 ${activeTab === tab.id ? 'text-cyan-400' : 'text-gray-600'}`} />
                <span className="font-inter text-sm flex-1 truncate">{tab.label}</span>
                {tab.badge && (
                  <span className="font-inter text-[10px] text-gray-600 bg-gray-800 px-1.5 py-0.5 rounded flex-shrink-0">{tab.badge}</span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Mobile tab bar */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#0a0a0a] border-t border-gray-800 flex overflow-x-auto z-20 px-2 py-1">
          {SIDEBAR_TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded flex-shrink-0 transition-all ${activeTab === tab.id ? 'text-cyan-400' : 'text-gray-600'}`}>
              <tab.icon className="w-4 h-4" />
              <span className="font-inter text-[9px] whitespace-nowrap">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Main content */}
        <main className="flex-1 min-w-0 pb-16 lg:pb-0">
          {/* Tab title */}
          <div className="mb-4">
            <h2 className="font-rajdhani font-bold text-base text-white">
              {SIDEBAR_TABS.find(t => t.id === activeTab)?.label}
            </h2>
          </div>
          {/* Tab content */}
          {activeTab === 'general'      && <TabGeneral />}
          {activeTab === 'images'       && <TabImages />}
          {activeTab === 'specs'        && <TabSpecs />}
          {activeTab === 'features'     && <TabFeatures />}
          {activeTab === 'descriptions' && <TabDescriptions />}
          {activeTab === 'ai'           && <TabAI />}
          {activeTab === 'sources'      && <TabSources />}
          {activeTab === 'history'      && <TabHistory />}
          {activeTab === 'raw'          && <TabRaw />}
        </main>

        {/* Right panel */}
        <aside className="w-52 flex-shrink-0 hidden xl:block">
          <div className="sticky top-20">
            <RightPanel onApprove={() => {}} onReject={() => {}} />
          </div>
        </aside>
      </div>
    </div>
  );
}
