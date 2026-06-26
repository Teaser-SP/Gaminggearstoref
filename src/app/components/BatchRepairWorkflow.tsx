/**
 * Batch Repair Workflow
 *
 * 100% free, zero-API-cost product repair loop:
 *
 *   1. Admin clicks "Export Repair Queue"
 *      → Downloads / copies a JSON list of products needing repair
 *      → Also copies a ready-to-paste ChatGPT prompt
 *
 *   2. Admin pastes that JSON into ChatGPT (free tier), receives repaired JSON
 *
 *   3. Admin clicks "Import Repair Results", pastes the JSON
 *      → Component validates the payload
 *      → Writes to: products, product_images, product_specs
 *      → Recalculates confidence scores
 *      → Sets verification_status (verified / needs_review / rejected)
 *      → Logs every repair to product_repair_log
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Download, Upload, Copy, Check, AlertTriangle, CheckCircle, XCircle,
  RefreshCw, ChevronDown, ChevronUp, FileJson, Zap, Info, ExternalLink,
  Image, Database, FileText, Globe, Tag, Filter, Search, BarChart2,
  ArrowRight, ClipboardPaste, Eye, Trash2
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import {
  SUPABASE_URL, sbHeaders,
  computeImageConfidence, computeSpecConfidence,
  computeDescriptionConfidence, computeSourceConfidence,
  computeOverallConfidence, deriveVerificationStatus,
  detectCategoryMismatch,
} from '../utils/repairEngine';

// ─── Types ────────────────────────────────────────────────────────────────────

interface QueueProduct {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  verification_status: string;
  repair_status: string;
  overall_confidence: number;
  image_url: string | null;
  source_url: string | null;
  description: string | null;
  specs_count: number;
  images_count: number;
  features_count: number;
  issues: string[];
}

// A category is "complete" when every product satisfies all five criteria.
const COMPLETENESS_THRESHOLDS = {
  images:   3,
  specs:    8,
  features: 4,
} as const;

function isProductComplete(p: QueueProduct): boolean {
  return (
    p.images_count   >= COMPLETENESS_THRESHOLDS.images   &&
    p.specs_count    >= COMPLETENESS_THRESHOLDS.specs     &&
    p.features_count >= COMPLETENESS_THRESHOLDS.features  &&
    !!p.source_url                                         &&
    p.verification_status === 'verified'
  );
}

interface CategoryStats {
  category: string;
  total: number;
  verified: number;
  needsReview: number;
  rejected: number;
  unverified: number;
  avgConfidence: number;
  completeCount: number;
  completionStatus: 'complete' | 'in-progress' | 'needs-repair';
}

const PRIORITY_REPAIR_CATEGORIES = [
  'Processors', 'Graphics Cards', 'Motherboards', 'RAM', 'Storage',
  'Mice', 'Keyboards', 'Headsets', 'Monitors', 'Microphones',
];

// The shape ChatGPT should return for each product
export interface RepairPayloadItem {
  id: string;
  source_url: string;
  source_domain: string;
  description: string;
  images: string[];             // 3–8 absolute https:// URLs
  features: string[];           // 4–8 plain-text product strengths
  specs: Record<string, string>; // { "Sensor": "HERO 25K", "DPI": "100–25600" }
}

interface ApplyResult {
  id: string;
  name: string;
  success: boolean;
  changes: string[];
  overall_confidence: number;
  verification_status: string;
  error?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const GENERIC_IMAGE_HOSTS = ['unsplash.com', 'picsum.photos', 'placeholder.com', 'via.placeholder', 'loremflickr'];

function detectIssues(p: Partial<QueueProduct & { image_url: string | null; source_url: string | null; description: string | null; specs_count: number; images_count: number }>): string[] {
  const issues: string[] = [];
  if (!p.image_url || GENERIC_IMAGE_HOSTS.some(h => p.image_url!.includes(h))) issues.push('generic-image');
  if (!p.source_url) issues.push('no-source-url');
  if ((p.specs_count ?? 0) === 0) issues.push('no-specs');
  if ((p.images_count ?? 0) <= 1) issues.push('single-image');
  if (!p.description || p.description.length < 80) issues.push('short-description');
  return issues;
}

function issueLabel(issue: string): string {
  const map: Record<string, string> = {
    'generic-image': '🖼 Generic image',
    'no-source-url': '🔗 No source URL',
    'no-specs': '📋 No specs',
    'single-image': '📷 Single image',
    'short-description': '📝 Short description',
  };
  return map[issue] ?? issue;
}

// ─── ChatGPT prompt template ─────────────────────────────────────────────────

function buildPrompt(items: QueueProduct[]): string {
  const listJson = JSON.stringify(
    items.map(p => ({ id: p.id, name: p.name, brand: p.brand, category: p.category })),
    null,
    2,
  );

  return `You are a product data specialist for a gaming gear e-commerce platform.

For each product below, search your knowledge for the OFFICIAL manufacturer product page and return accurate, marketplace-quality data.

PRODUCTS TO REPAIR:
${listJson}

Return a JSON ARRAY where each element matches this exact schema:
{
  "id": "<same id from input — copy exactly>",
  "source_url": "https://www.example.com/product-page",
  "source_domain": "example.com",
  "description": "Plain text description, 2-4 sentences. No markdown.",
  "images": [
    "https://cdn.example.com/image1.jpg",
    "https://cdn.example.com/image2.jpg",
    "https://cdn.example.com/image3.jpg"
  ],
  "features": [
    "First key product strength as a plain sentence",
    "Second key product strength",
    "Third key product strength",
    "Fourth key product strength",
    "Fifth key product strength"
  ],
  "specs": {
    "Spec Name": "Plain text value only"
  }
}

EXAMPLE features array for AMD Radeon RX 7900 XTX:
"features": [
  "24GB GDDR6 memory",
  "AMD RDNA 3 architecture",
  "2nd generation ray tracing",
  "DisplayPort 2.1 support",
  "Designed for 4K gaming"
]

STRICT OUTPUT RULES — VIOLATIONS WILL CAUSE IMPORT TO FAIL:
1. Return VALID JSON ONLY. No text before or after the JSON array.
2. Do NOT use Markdown anywhere in the output.
3. Do NOT use [text](url) link syntax anywhere — not in descriptions, not in spec values, not in features.
4. Do NOT wrap URLs in square brackets. URLs must be plain strings: "https://..." not "[https://...](...)"
5. All string values must be plain text. No asterisks, no backticks, no pound signs, no angle brackets.
6. source_url and all image URLs must be plain https:// strings, nothing else.
7. description must be plain sentences only — no links, no formatting characters.
8. spec values must be plain text only — e.g. "RDNA 3" not "AMD](https://...) RDNA 3"
9. Include 6-12 real technical specs per product (cores, clock speed, weight, DPI, etc.)
10. Do NOT include marketing copy as specs ("Premium Build Quality" is not a spec)
11. Images must be real CDN URLs from the manufacturer (not Google Images, not Unsplash, not Wikipedia)
12. features must be an array of 4-8 plain strings — actual product strengths, no bullet symbols, no numbers, no URLs
13. Do NOT add explanations, apologies, or any prose outside the JSON array`;
}

// ─── Markdown link detection ──────────────────────────────────────────────────

// Patterns that indicate ChatGPT injected markdown link syntax into values.
// These corrupt descriptions and spec values and must be caught before DB writes.
const MARKDOWN_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\]\(https?:\/\//,  label: '](https:// — markdown link in value' },
  { pattern: /\[https?:\/\//,    label: '[https:// — bracketed URL' },
  { pattern: /\[http/,           label: '[http — bracketed URL' },
  { pattern: /markdown link/i,   label: 'literal "markdown link" text' },
];

interface MarkdownViolation {
  productId: string;
  field: string;
  snippet: string;
  label: string;
}

function detectMarkdownLinks(items: RepairPayloadItem[]): MarkdownViolation[] {
  const violations: MarkdownViolation[] = [];

  for (const item of items) {
    const check = (field: string, value: string) => {
      for (const { pattern, label } of MARKDOWN_PATTERNS) {
        if (pattern.test(value)) {
          violations.push({
            productId: item.id,
            field,
            snippet: value.slice(0, 120),
            label,
          });
          break; // one violation per field is enough
        }
      }
    };

    check('source_url', item.source_url ?? '');
    check('description', item.description ?? '');

    (item.images ?? []).forEach((url, i) => check(`images[${i}]`, url));

    (item.features ?? []).forEach((f, i) => check(`features[${i}]`, f));

    Object.entries(item.specs ?? {}).forEach(([key, val]) => {
      check(`specs["${key}"]`, String(val));
    });
  }

  return violations;
}

// ─── Confidence scorer (client-side, mirrors repairEngine.ts) ────────────────

function computeFeatureConfidence(features: string[]): number {
  const n = features.length;
  if (n === 0)        return 0;
  if (n <= 3)         return 50;
  if (n <= 5)         return 90;
  return 100;
}

function scoreRepairPayload(
  category: string | null,
  payload: RepairPayloadItem,
): { image: number; spec: number; description: number; source: number; feature: number; overall: number } {
  const specValues = Object.values(payload.specs);

  const image       = computeImageConfidence({ image_url: payload.images[0] ?? null, images_count: payload.images.length });
  const spec        = computeSpecConfidence({ category, specs_count: specValues.length }, specValues);
  const description = computeDescriptionConfidence({ description: payload.description });
  const source      = computeSourceConfidence({ source_url: payload.source_url, source_domain: payload.source_domain });
  const feature     = computeFeatureConfidence(payload.features ?? []);

  // Rebalanced weights to include feature dimension.
  // repairEngine.ts computeOverallConfidence uses fixed weights (image 0.3, spec 0.3,
  // description 0.2, source 0.2) — we compute overall locally here so the new
  // feature weight doesn't affect the existing DB confidence scoring for other flows.
  const overall = Math.round(
    image * 0.25 + spec * 0.25 + description * 0.20 + source * 0.15 + feature * 0.15,
  );

  return { image, spec, description, source, feature, overall };
}

// ─── DB writes ────────────────────────────────────────────────────────────────

async function applyRepairItem(
  product: QueueProduct,
  payload: RepairPayloadItem,
): Promise<ApplyResult> {
  const changes: string[] = [];
  const specValues = Object.values(payload.specs);
  const scores = scoreRepairPayload(product.category, payload);
  const verificationStatus = deriveVerificationStatus(scores.overall);
  const now = new Date().toISOString();

  // ── 1. Update products ────────────────────────────────────────────────────
  const productPatch: Record<string, unknown> = {
    source_url:             payload.source_url     || null,
    source_domain:          payload.source_domain  || null,
    extracted_source_url:   payload.source_url     || null,
    extracted_description:  payload.description    || null,
    extracted_images:       payload.images,
    extracted_specs:        payload.specs,
    last_repair_at:         now,
    repair_status:          'repaired',
    repair_notes:           changes.join('; ') || 'Batch repair via ChatGPT workflow',
    image_confidence:        scores.image,
    spec_confidence:         scores.spec,
    description_confidence:  scores.description,
    source_confidence:       scores.source,
    feature_confidence:      scores.feature,
    overall_confidence:      scores.overall,
    verification_status:     verificationStatus,
  };

  if (payload.description && payload.description.length > 60 &&
      payload.description.length > (product.description?.length ?? 0)) {
    productPatch.description = payload.description;
    changes.push('description updated from official source');
  }

  if (payload.images.length > 0) {
    productPatch.image_url = payload.images[0];
    changes.push(`primary image set: ${payload.images[0].slice(0, 70)}…`);
  }

  if (payload.source_url && !product.source_url) {
    changes.push(`source URL set: ${payload.source_url}`);
  }

  const productsRes = await fetch(`${SUPABASE_URL}/products?id=eq.${product.id}`, {
    method: 'PATCH',
    headers: sbHeaders,
    body: JSON.stringify(productPatch),
  });

  if (!productsRes.ok) {
    const err = await productsRes.text();
    return { id: product.id, name: product.name, success: false, changes, overall_confidence: 0, verification_status: 'rejected', error: `products PATCH failed: ${err}` };
  }

  // ── 2. Replace product_images ─────────────────────────────────────────────
  if (payload.images.length > 0) {
    // Step A: delete all existing rows for this product.
    // Requires a DELETE RLS policy on product_images — without it this returns 403
    // and the subsequent INSERT will accumulate duplicates instead of replacing.
    const deleteRes = await fetch(
      `${SUPABASE_URL}/product_images?product_id=eq.${product.id}`,
      { method: 'DELETE', headers: sbHeaders },
    );

    if (!deleteRes.ok) {
      const deleteErr = await deleteRes.text();
      // Surface the error instead of silently continuing into INSERT
      return {
        id: product.id,
        name: product.name,
        success: false,
        changes,
        overall_confidence: 0,
        verification_status: 'rejected',
        error: `product_images DELETE failed (${deleteRes.status}): ${deleteErr}. Add a DELETE RLS policy to product_images.`,
      };
    }

    // Step B: deduplicate URLs so a repeated repair or duplicate ChatGPT output
    // never produces multiple rows with the same image_url.
    const uniqueUrls = Array.from(new Set(payload.images)).slice(0, 8);

    // Step C: build rows — only index 0 gets is_primary=true, display_order is 0-based.
    const imageRows = uniqueUrls.map((imageUrl, i) => ({
      product_id:    product.id,
      image_url:     imageUrl,
      is_primary:    i === 0,
      display_order: i,
    }));

    const insertRes = await fetch(`${SUPABASE_URL}/product_images`, {
      method: 'POST',
      headers: sbHeaders,
      body: JSON.stringify(imageRows),
    });

    if (!insertRes.ok) {
      const insertErr = await insertRes.text();
      return {
        id: product.id,
        name: product.name,
        success: false,
        changes,
        overall_confidence: 0,
        verification_status: 'rejected',
        error: `product_images INSERT failed (${insertRes.status}): ${insertErr}`,
      };
    }

    changes.push(`${imageRows.length} image(s) written to product_images`);
  }

  // ── 3. Replace product_specs ──────────────────────────────────────────────
  const specEntries = Object.entries(payload.specs).filter(
    ([k, v]) => k.trim().length > 0 && v.trim().length > 0,
  );

  if (specEntries.length > 0) {
    // Delete existing specs
    await fetch(`${SUPABASE_URL}/product_specs?product_id=eq.${product.id}`, {
      method: 'DELETE',
      headers: sbHeaders,
    });

    // Insert new specs
    const specRows = specEntries.map(([key, value], i) => ({
      product_id:    product.id,
      spec_key:      key,
      spec_value:    value,
      display_order: i,
    }));

    await fetch(`${SUPABASE_URL}/product_specs`, {
      method: 'POST',
      headers: sbHeaders,
      body: JSON.stringify(specRows),
    });

    changes.push(`${specRows.length} specs written to product_specs`);
  }

  // ── 4. Replace product_features ──────────────────────────────────────────
  const uniqueFeatures = Array.from(
    new Set((payload.features ?? []).filter(f => typeof f === 'string' && f.trim().length > 0)),
  ).slice(0, 8);

  if (uniqueFeatures.length > 0) {
    const featDeleteRes = await fetch(
      `${SUPABASE_URL}/product_features?product_id=eq.${product.id}`,
      { method: 'DELETE', headers: sbHeaders },
    );

    if (!featDeleteRes.ok) {
      const featDeleteErr = await featDeleteRes.text();
      return {
        id: product.id,
        name: product.name,
        success: false,
        changes,
        overall_confidence: 0,
        verification_status: 'rejected',
        error: `product_features DELETE failed (${featDeleteRes.status}): ${featDeleteErr}. Add a DELETE RLS policy to product_features.`,
      };
    }

    const featureRows = uniqueFeatures.map((feature_text, i) => ({
      product_id:    product.id,
      feature_text,
      display_order: i,
    }));

    const featInsertRes = await fetch(`${SUPABASE_URL}/product_features`, {
      method: 'POST',
      headers: sbHeaders,
      body: JSON.stringify(featureRows),
    });

    if (!featInsertRes.ok) {
      const featInsertErr = await featInsertRes.text();
      return {
        id: product.id,
        name: product.name,
        success: false,
        changes,
        overall_confidence: 0,
        verification_status: 'rejected',
        error: `product_features INSERT failed (${featInsertRes.status}): ${featInsertErr}`,
      };
    }

    changes.push(`${featureRows.length} features written to product_features`);
  }

  // ── 5. Repair log ─────────────────────────────────────────────────────────
  await fetch(`${SUPABASE_URL}/product_repair_log`, {
    method: 'POST',
    headers: sbHeaders,
    body: JSON.stringify({
      product_id:    product.id,
      repair_type:   'full',
      repair_action: 'replaced',
      new_value:     JSON.stringify({ source_url: payload.source_url, images: payload.images.length, specs: specEntries.length, features: uniqueFeatures.length }),
      confidence:    scores.overall,
      notes:         `Batch repair via ChatGPT workflow. ${changes.join('; ')}`,
      repaired_at:   now,
    }),
  }).catch(() => {}); // non-fatal

  // Log feature repair separately for granular audit trail
  if (uniqueFeatures.length > 0) {
    await fetch(`${SUPABASE_URL}/product_repair_log`, {
      method: 'POST',
      headers: sbHeaders,
      body: JSON.stringify({
        product_id:    product.id,
        repair_type:   'feature',
        repair_action: 'replaced',
        new_value:     JSON.stringify(uniqueFeatures),
        confidence:    scores.feature,
        notes:         `${uniqueFeatures.length} features replaced via batch repair`,
        repaired_at:   now,
      }),
    }).catch(() => {}); // non-fatal
  }

  return {
    id: product.id,
    name: product.name,
    success: true,
    changes,
    overall_confidence: scores.overall,
    verification_status: verificationStatus,
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StepBadge({ n, active, done }: { n: number; active: boolean; done: boolean }) {
  return (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-rajdhani font-bold text-sm flex-shrink-0
      ${done ? 'bg-green-600 text-white' : active ? 'bg-cyan-600 text-white' : 'bg-gray-800 text-gray-500'}`}>
      {done ? <Check className="w-4 h-4" /> : n}
    </div>
  );
}

function ConfidencePill({ score }: { score: number }) {
  const color = score >= 85 ? 'bg-green-900/40 text-green-400 border-green-700/50'
              : score >= 60 ? 'bg-yellow-900/40 text-yellow-400 border-yellow-700/50'
              : 'bg-red-900/40 text-red-400 border-red-700/50';
  return (
    <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-rajdhani font-bold ${color}`}>
      {score.toFixed(0)}%
    </span>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface BatchRepairWorkflowProps {
  onBack: () => void;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function BatchRepairWorkflow({ onBack }: BatchRepairWorkflowProps) {
  const [products, setProducts]         = useState<QueueProduct[]>([]);
  const [loading, setLoading]           = useState(true);
  const [searchQuery, setSearchQuery]   = useState('');
  const [filterCat, setFilterCat]       = useState('');
  const [filterIssue, setFilterIssue]   = useState('pending-repair');
  const [selected, setSelected]         = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId]     = useState<string | null>(null);

  // Export state
  const [exportMode, setExportMode]     = useState<'selected' | 'category' | 'all'>('selected');
  const [exportCategory, setExportCategory] = useState('');
  const [batchSize, setBatchSize]       = useState(10);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedJson, setCopiedJson]     = useState(false);

  // Import state
  const [importJson, setImportJson]     = useState('');
  const [parseError, setParseError]     = useState<string | null>(null);
  const [parsed, setParsed]             = useState<RepairPayloadItem[] | null>(null);
  const [previewing, setPreviewing]     = useState(false);

  // Apply state
  const [applying, setApplying]         = useState(false);
  const [applyResults, setApplyResults] = useState<ApplyResult[] | null>(null);
  const [applyProgress, setApplyProgress] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Load products ───────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [prodsRes, specsRes, imgsRes, featsRes] = await Promise.all([
        fetch(
          `${SUPABASE_URL}/products?select=id,name,brand,category,verification_status,repair_status,overall_confidence,image_url,source_url,description&order=overall_confidence.asc,name.asc&limit=500`,
          { headers: sbHeaders },
        ),
        fetch(`${SUPABASE_URL}/product_specs?select=product_id`,    { headers: sbHeaders }),
        fetch(`${SUPABASE_URL}/product_images?select=product_id`,   { headers: sbHeaders }),
        fetch(`${SUPABASE_URL}/product_features?select=product_id`, { headers: sbHeaders }),
      ]);

      const raw: QueueProduct[]              = prodsRes.ok  ? await prodsRes.json()  : [];
      const specs: { product_id: string }[]  = specsRes.ok  ? await specsRes.json()  : [];
      const imgs:  { product_id: string }[]  = imgsRes.ok   ? await imgsRes.json()   : [];
      const feats: { product_id: string }[]  = featsRes.ok  ? await featsRes.json()  : [];

      const sc = new Map<string, number>();
      for (const s of specs) sc.set(s.product_id, (sc.get(s.product_id) ?? 0) + 1);

      const ic = new Map<string, number>();
      for (const i of imgs) ic.set(i.product_id, (ic.get(i.product_id) ?? 0) + 1);

      const fc = new Map<string, number>();
      for (const f of feats) fc.set(f.product_id, (fc.get(f.product_id) ?? 0) + 1);

      setProducts(raw.map(p => ({
        ...p,
        specs_count:    sc.get(p.id) ?? 0,
        images_count:   ic.get(p.id) ?? 0,
        features_count: fc.get(p.id) ?? 0,
        issues: detectIssues({ ...p, specs_count: sc.get(p.id) ?? 0, images_count: ic.get(p.id) ?? 0 }),
      })));
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Filters ─────────────────────────────────────────────────────────────────

  const allCats = [...new Set(products.map(p => p.category).filter(Boolean))].sort() as string[];

  const filtered = products.filter(p => {
    if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !(p.brand ?? '').toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterCat && p.category !== filterCat) return false;
    if (filterIssue === 'pending-repair') return p.repair_status !== 'repaired';
    if (filterIssue === 'repaired')       return p.repair_status === 'repaired';
    if (filterIssue === 'failed')         return p.repair_status === 'failed';
    if (filterIssue === 'no-source')      return !p.source_url;
    if (filterIssue === 'no-specs')       return p.specs_count === 0;
    if (filterIssue === 'generic-image')  return p.image_url?.includes('unsplash.com') ?? true;
    // filterIssue === '' → All Products
    return true;
  });

  // ── Selection helpers ────────────────────────────────────────────────────────

  const toggleSelect = (id: string) =>
    setSelected(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });

  const selectAll    = () => setSelected(new Set(filtered.map(p => p.id)));
  const clearSelect  = () => setSelected(new Set());

  // ── Export queue builder ─────────────────────────────────────────────────────

  const buildExportItems = (): QueueProduct[] => {
    if (exportMode === 'selected') {
      // Fall back to the filtered list when nothing is checked so the
      // Copy JSON / Copy Prompt buttons are never permanently disabled.
      const sel = products.filter(p => selected.has(p.id));
      return (sel.length > 0 ? sel : filtered).slice(0, batchSize);
    }
    if (exportMode === 'category') return products.filter(p => p.category === exportCategory).slice(0, batchSize);
    return filtered.slice(0, batchSize);
  };

  const exportItems = buildExportItems();

  const exportJson = JSON.stringify(
    exportItems.map(p => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      verification_status: p.verification_status,
      overall_confidence: p.overall_confidence,
      issues: p.issues,
    })),
    null,
    2,
  );

  const promptText = buildPrompt(exportItems);

  const copyToClipboard = async (text: string, type: 'prompt' | 'json') => {
    await navigator.clipboard.writeText(text);
    if (type === 'prompt') { setCopiedPrompt(true); setTimeout(() => setCopiedPrompt(false), 2000); }
    else { setCopiedJson(true); setTimeout(() => setCopiedJson(false), 2000); }
    toast.success(`${type === 'prompt' ? 'ChatGPT prompt' : 'Product JSON'} copied to clipboard!`);
  };

  const downloadJson = () => {
    const blob = new Blob([exportJson], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `repair-queue-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // ── Import & parse ───────────────────────────────────────────────────────────

  const parseImport = () => {
    setParseError(null);
    setParsed(null);
    if (!importJson.trim()) { setParseError('Paste the JSON from ChatGPT first.'); return; }

    try {
      const raw = JSON.parse(importJson);
      const items: RepairPayloadItem[] = Array.isArray(raw) ? raw : [raw];

      // ── Shape validation ────────────────────────────────────────────────
      const errors: string[] = [];
      items.forEach((item, i) => {
        const label = item.id ? `(${item.id.slice(0, 8)}…)` : `${i}`;
        if (!item.id)                        errors.push(`Item ${i}: missing id`);
        if (!item.source_url)                errors.push(`Item ${i} ${label}: missing source_url`);
        if (!Array.isArray(item.images))     errors.push(`Item ${i} ${label}: images must be an array`);
        if (typeof item.specs !== 'object')  errors.push(`Item ${i} ${label}: specs must be an object`);
        if (!item.description)               errors.push(`Item ${i} ${label}: missing description`);

        // features validation
        if (!Array.isArray(item.features)) {
          errors.push(`Invalid features array detected. Item ${i} ${label}: features must be an array`);
        } else {
          const nonStrings = item.features.filter(f => typeof f !== 'string');
          if (nonStrings.length > 0)
            errors.push(`Invalid features array detected. Item ${i} ${label}: all features must be strings (found ${nonStrings.length} non-string entries)`);
          if (item.features.length < 4)
            errors.push(`Invalid features array detected. Item ${i} ${label}: features must have at least 4 entries (got ${item.features.length})`);
          if (item.features.length > 8)
            errors.push(`Invalid features array detected. Item ${i} ${label}: features must have at most 8 entries (got ${item.features.length})`);
        }
      });

      if (errors.length > 0) {
        setParseError(errors.join('\n'));
        return;
      }

      // ── Markdown link validation ────────────────────────────────────────
      const violations = detectMarkdownLinks(items);
      if (violations.length > 0) {
        const lines = [
          'Invalid markdown links detected. Please regenerate the repair JSON.',
          '',
          'The following fields contain [text](url) or bracketed URL syntax that',
          'would corrupt the database. Copy the ChatGPT prompt again, paste it into',
          'a fresh ChatGPT conversation, and ensure the response contains no markdown.',
          '',
          ...violations.map(v =>
            `• ${v.productId.slice(0, 8)}… | ${v.field}: "${v.snippet}…" (${v.label})`
          ),
        ];
        setParseError(lines.join('\n'));
        return;
      }

      setParsed(items);
      setPreviewing(true);
    } catch (e) {
      setParseError(`Invalid JSON: ${String(e)}`);
    }
  };

  // ── Apply repairs ────────────────────────────────────────────────────────────

  const applyRepairs = async () => {
    if (!parsed || parsed.length === 0) return;
    setApplying(true);
    setApplyResults(null);
    setApplyProgress(0);

    const results: ApplyResult[] = [];

    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i];
      const product = products.find(p => p.id === item.id);

      if (!product) {
        results.push({ id: item.id, name: item.id, success: false, changes: [], overall_confidence: 0, verification_status: 'rejected', error: 'Product not found in current catalog' });
        continue;
      }

      const result = await applyRepairItem(product, item);
      results.push(result);
      setApplyProgress(Math.round(((i + 1) / parsed.length) * 100));

      // Small delay to avoid Supabase rate limits
      if (i < parsed.length - 1) await new Promise(r => setTimeout(r, 150));
    }

    setApplyResults(results);
    setApplying(false);
    await load();

    const succeeded = results.filter(r => r.success).length;
    toast.success(`Applied ${succeeded}/${parsed.length} repairs`);
  };

  // ── Stats ────────────────────────────────────────────────────────────────────

  const needsRepair = products.filter(p => p.verification_status !== 'verified').length;
  const repaired    = products.filter(p => p.repair_status === 'repaired').length;
  const avgConf     = products.length > 0
    ? (products.reduce((s, p) => s + (p.overall_confidence ?? 0), 0) / products.length).toFixed(1)
    : '0';

  // Compute per-category stats from the already-loaded products list — no extra fetch.
  const categoryStats: CategoryStats[] = (() => {
    const catMap = new Map<string, QueueProduct[]>();
    for (const p of products) {
      const cat = p.category ?? 'Uncategorised';
      if (!catMap.has(cat)) catMap.set(cat, []);
      catMap.get(cat)!.push(p);
    }

    return [...catMap.entries()]
      .map(([category, ps]): CategoryStats => {
        const total       = ps.length;
        const verified    = ps.filter(p => p.verification_status === 'verified').length;
        const needsReview = ps.filter(p => p.verification_status === 'needs_review').length;
        const rejected    = ps.filter(p => p.verification_status === 'rejected').length;
        const unverified  = ps.filter(p => p.verification_status === 'unverified').length;
        const avgConf     = total > 0
          ? Math.round(ps.reduce((s, p) => s + (p.overall_confidence ?? 0), 0) / total)
          : 0;
        const completeCount = ps.filter(isProductComplete).length;
        const completionStatus: CategoryStats['completionStatus'] =
          completeCount === total && total > 0 ? 'complete'
          : completeCount > 0                  ? 'in-progress'
          :                                      'needs-repair';

        return { category, total, verified, needsReview, rejected, unverified, avgConfidence: avgConf, completeCount, completionStatus };
      })
      .sort((a, b) => a.avgConfidence - b.avgConfidence); // lowest confidence first
  })();

  // "Repair Next Category" picks the lowest-confidence incomplete priority category.
  const repairNextCategory = () => {
    const incomplete = categoryStats.filter(c => c.completionStatus !== 'complete');
    // Prefer categories in the priority list, otherwise take lowest confidence overall
    const priority = incomplete.filter(c => PRIORITY_REPAIR_CATEGORIES.includes(c.category));
    const target   = priority.length > 0 ? priority[0] : incomplete[0];
    if (!target) { toast.info('All categories are complete!'); return; }
    setExportMode('category');
    setExportCategory(target.category);
    setFilterCat(target.category);
    // Scroll to export section
    document.getElementById('export-section')?.scrollIntoView({ behavior: 'smooth' });
    toast.success(`Category set to: ${target.category}`);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">

      {/* Header */}
      <div className="sticky top-0 z-30 bg-[#0a0a0a]/95 backdrop-blur border-b border-gray-800 px-6 py-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="text-gray-400 hover:text-white font-inter text-sm transition-colors">← Back</button>
            <div className="w-px h-4 bg-gray-700" />
            <Zap className="w-5 h-5 text-cyan-400" />
            <h1 className="font-rajdhani font-bold text-xl">Batch Repair Workflow</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-inter bg-green-900/30 text-green-400 border border-green-700/40">FREE — No API costs</span>
          </div>
          <button onClick={load} disabled={loading} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 font-inter text-sm disabled:opacity-40 transition-all">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="max-w-screen-2xl mx-auto px-6 py-6 space-y-6">

        {/* ── Workflow diagram ─────────────────────────────────────────────── */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-5">
          <h2 className="font-rajdhani font-bold text-sm text-gray-400 uppercase tracking-wide mb-4">How It Works</h2>
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { n: 1, label: 'Export Queue', sub: 'Select products → copy JSON', icon: Download, color: 'text-cyan-400' },
              { n: 2, label: 'Paste to ChatGPT', sub: 'Free tier works fine', icon: ClipboardPaste, color: 'text-purple-400' },
              { n: 3, label: 'Receive Results', sub: 'ChatGPT returns filled JSON', icon: FileJson, color: 'text-yellow-400' },
              { n: 4, label: 'Import Results', sub: 'Paste JSON here', icon: Upload, color: 'text-orange-400' },
              { n: 5, label: 'Auto-Apply', sub: 'DB updates + scoring', icon: CheckCircle, color: 'text-green-400' },
            ].map(({ n, label, sub, icon: Icon, color }, idx, arr) => (
              <div key={n} className="flex items-center gap-2">
                <div className="flex flex-col items-center bg-[#0d0d0d] border border-gray-800 rounded-lg p-3 min-w-[110px]">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="font-rajdhani font-bold text-xs text-gray-500">Step {n}</span>
                    <Icon className={`w-3.5 h-3.5 ${color}`} />
                  </div>
                  <p className={`font-rajdhani font-semibold text-sm ${color}`}>{label}</p>
                  <p className="font-inter text-[10px] text-gray-600 text-center mt-0.5">{sub}</p>
                </div>
                {idx < arr.length - 1 && <ArrowRight className="w-4 h-4 text-gray-700 flex-shrink-0" />}
              </div>
            ))}
          </div>
        </div>

        {/* ── Quick stats ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Products', value: products.length, color: 'text-white' },
            { label: 'Needs Repair',   value: needsRepair, color: 'text-red-400' },
            { label: 'Repaired',       value: repaired, color: 'text-cyan-400' },
            { label: 'Avg Confidence', value: `${avgConf}%`, color: parseFloat(avgConf) >= 85 ? 'text-green-400' : parseFloat(avgConf) >= 60 ? 'text-yellow-400' : 'text-red-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-[#111] border border-gray-800 rounded-xl p-4">
              <p className="font-inter text-xs text-gray-500 mb-1">{label}</p>
              <p className={`font-rajdhani font-bold text-2xl ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* CATEGORY PROGRESS DASHBOARD */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <BarChart2 className="w-4 h-4 text-cyan-400" />
              <h2 className="font-rajdhani font-bold text-base text-white">Category Progress</h2>
              <span className="font-inter text-[10px] text-gray-500">
                Complete when every product has ≥{COMPLETENESS_THRESHOLDS.images} images · ≥{COMPLETENESS_THRESHOLDS.specs} specs · ≥{COMPLETENESS_THRESHOLDS.features} features · source URL · verified
              </span>
            </div>
            <button
              onClick={repairNextCategory}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white font-rajdhani font-semibold text-sm transition-all disabled:opacity-40"
            >
              <Zap className="w-3.5 h-3.5" /> Repair Next Category
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-10">
              <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin" />
            </div>
          ) : (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {categoryStats.map(cs => {
                const pct = cs.total > 0 ? Math.round((cs.completeCount / cs.total) * 100) : 0;
                const statusCfg = {
                  'complete':     { label: 'Complete',     bar: 'bg-green-500',  badge: 'bg-green-900/40 text-green-400 border-green-700/40',  border: 'border-green-800/40' },
                  'in-progress':  { label: 'In Progress',  bar: 'bg-yellow-500', badge: 'bg-yellow-900/40 text-yellow-400 border-yellow-700/40', border: 'border-yellow-800/30' },
                  'needs-repair': { label: 'Needs Repair', bar: 'bg-red-500',    badge: 'bg-red-900/40 text-red-400 border-red-700/40',          border: 'border-red-900/30' },
                }[cs.completionStatus];

                const isPriority = PRIORITY_REPAIR_CATEGORIES.includes(cs.category);

                return (
                  <button
                    key={cs.category}
                    onClick={() => {
                      setExportMode('category');
                      setExportCategory(cs.category);
                      setFilterCat(cs.category);
                      document.getElementById('export-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`text-left p-4 rounded-xl border bg-[#0d0d0d] ${statusCfg.border} hover:brightness-125 transition-all`}
                  >
                    {/* Header row */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-rajdhani font-bold text-sm text-white">{cs.category}</p>
                          {isPriority && (
                            <span className="text-[9px] font-inter px-1 py-px rounded bg-cyan-900/40 text-cyan-400 border border-cyan-700/40">priority</span>
                          )}
                        </div>
                        <p className="font-inter text-[10px] text-gray-500 mt-0.5">{cs.total} products</p>
                      </div>
                      <span className={`text-[9px] font-inter px-1.5 py-0.5 rounded border ${statusCfg.badge} shrink-0`}>
                        {statusCfg.label}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="mb-2.5">
                      <div className="flex justify-between mb-1">
                        <span className="font-inter text-[10px] text-gray-500">Complete</span>
                        <span className="font-inter text-[10px] text-gray-400">{cs.completeCount}/{cs.total}</span>
                      </div>
                      <div className="bg-gray-800 rounded-full h-1.5 overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-700 ${statusCfg.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    {/* Confidence bar */}
                    <div className="mb-3">
                      <div className="flex justify-between mb-1">
                        <span className="font-inter text-[10px] text-gray-500">Avg confidence</span>
                        <span className={`font-rajdhani font-bold text-xs ${cs.avgConfidence >= 85 ? 'text-green-400' : cs.avgConfidence >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                          {cs.avgConfidence}%
                        </span>
                      </div>
                      <div className="bg-gray-800 rounded-full h-1 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cs.avgConfidence >= 85 ? 'bg-green-500' : cs.avgConfidence >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${cs.avgConfidence}%` }}
                        />
                      </div>
                    </div>

                    {/* Status breakdown */}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] font-inter">
                      <span className="text-green-400">✓ {cs.verified} verified</span>
                      <span className="text-yellow-400">⚠ {cs.needsReview} review</span>
                      <span className="text-red-400">✗ {cs.rejected} rejected</span>
                      <span className="text-gray-500">○ {cs.unverified} unverified</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* STEP 1 & 2 — EXPORT */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div id="export-section" className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-800">
            <StepBadge n={1} active done={false} />
            <div>
              <h2 className="font-rajdhani font-bold text-base text-white">Export Repair Queue</h2>
              <p className="font-inter text-xs text-gray-500">Select products → copy JSON + ChatGPT prompt</p>
            </div>
          </div>

          <div className="p-5 space-y-4">

            {/* Export mode selector */}
            <div className="flex gap-2 flex-wrap">
              {(['selected', 'category', 'all'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setExportMode(mode)}
                  className={`px-3 py-1.5 rounded-lg font-inter text-sm transition-all ${
                    exportMode === mode
                      ? 'bg-cyan-700 text-white'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  {mode === 'selected' ? `Selected (${selected.size})` : mode === 'category' ? 'By Category' : 'All Needing Repair'}
                </button>
              ))}
              {exportMode === 'category' && (
                <select
                  value={exportCategory}
                  onChange={e => setExportCategory(e.target.value)}
                  className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg font-inter text-sm text-white focus:outline-none focus:border-cyan-600"
                >
                  <option value="">Pick category…</option>
                  {allCats.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <span className="font-inter text-xs text-gray-500">Batch size:</span>
                <select
                  value={batchSize}
                  onChange={e => setBatchSize(Number(e.target.value))}
                  className="px-2 py-1 bg-gray-800 border border-gray-700 rounded-lg font-inter text-sm text-white focus:outline-none"
                >
                  {[5, 10, 15, 20, 30, 50].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>

            {/* Product list for selection */}
            <div className="space-y-2">
              {/* Filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative flex-1 min-w-40">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
                  <input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search…"
                    className="w-full pl-7 pr-3 py-1.5 bg-[#0d0d0d] border border-gray-700 rounded-lg font-inter text-xs text-white placeholder-gray-600 focus:outline-none focus:border-cyan-600"
                  />
                </div>
                <select
                  value={filterCat}
                  onChange={e => setFilterCat(e.target.value)}
                  className="px-2 py-1.5 bg-[#0d0d0d] border border-gray-700 rounded-lg font-inter text-xs text-white focus:outline-none"
                >
                  <option value="">All Categories</option>
                  {allCats.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select
                  value={filterIssue}
                  onChange={e => setFilterIssue(e.target.value)}
                  className="px-2 py-1.5 bg-[#0d0d0d] border border-gray-700 rounded-lg font-inter text-xs text-white focus:outline-none"
                >
                  <option value="pending-repair">Pending Repairs</option>
                  <option value="repaired">Repaired Products</option>
                  <option value="failed">Failed Repairs</option>
                  <option value="">All Products</option>
                  <option value="no-source">No Source URL</option>
                  <option value="no-specs">No Specs</option>
                  <option value="generic-image">Generic Image</option>
                </select>
                <button onClick={selectAll} className="text-cyan-400 hover:text-cyan-300 font-inter text-xs transition-colors">Select all ({filtered.length})</button>
                <button onClick={clearSelect} className="text-gray-500 hover:text-gray-300 font-inter text-xs transition-colors">Clear</button>
                <span className="font-inter text-xs text-gray-600 ml-auto">{filtered.length} shown · {selected.size} selected</span>
              </div>

              {/* Product rows */}
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin" />
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-1 rounded-lg border border-gray-800 p-2 bg-[#0d0d0d]">
                  {filtered.length === 0 ? (
                    <p className="text-center text-gray-600 font-inter text-xs py-6">No products match these filters.</p>
                  ) : filtered.map(product => {
                    const isChecked = selected.has(product.id);
                    const conf = product.overall_confidence ?? 0;
                    return (
                      <label key={product.id} className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${isChecked ? 'bg-cyan-900/20 border border-cyan-700/40' : 'hover:bg-gray-800/50 border border-transparent'}`}>
                        <input type="checkbox" checked={isChecked} onChange={() => toggleSelect(product.id)} className="accent-cyan-500 w-3.5 h-3.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-inter text-xs text-white truncate">{product.name}</span>
                            {product.brand && <span className="text-gray-600 font-inter text-[10px]">{product.brand}</span>}
                            {product.category && <span className="text-gray-600 font-inter text-[10px]">{product.category}</span>}
                            {product.repair_status === 'repaired' && (
                              <span className="text-[9px] font-inter px-1.5 py-px rounded bg-green-900/40 text-green-400 border border-green-700/40">✓ repaired</span>
                            )}
                            {product.repair_status === 'failed' && (
                              <span className="text-[9px] font-inter px-1.5 py-px rounded bg-red-900/40 text-red-400 border border-red-700/40">✗ failed</span>
                            )}
                          </div>
                          <div className="flex gap-1 mt-0.5 flex-wrap">
                            {product.issues.map(iss => (
                              <span key={iss} className="text-[9px] font-inter px-1 py-px rounded bg-orange-900/30 text-orange-400 border border-orange-700/30">
                                {issueLabel(iss)}
                              </span>
                            ))}
                          </div>
                        </div>
                        <ConfidencePill score={conf} />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Export summary + buttons */}
            <div className="flex items-center gap-3 pt-1 flex-wrap">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-900 border border-gray-700">
                <FileJson className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-inter text-xs text-gray-300">
                  {exportItems.length} products
                  {exportMode === 'selected' && selected.size === 0 ? ' (filtered — select to override)' : ' ready to export'}
                </span>
              </div>
              <button
                onClick={() => copyToClipboard(promptText, 'prompt')}
                disabled={exportItems.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white font-inter text-sm transition-all disabled:opacity-40"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy ChatGPT Prompt
              </button>
              <button
                onClick={() => copyToClipboard(exportJson, 'json')}
                disabled={exportItems.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white font-inter text-sm transition-all disabled:opacity-40"
              >
                {copiedJson ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy JSON
              </button>
              <button
                onClick={downloadJson}
                disabled={exportItems.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-inter text-sm transition-all disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" /> Download JSON
              </button>
            </div>

            {/* Prompt preview */}
            {exportItems.length > 0 && (
              <details className="mt-2">
                <summary className="font-inter text-xs text-gray-500 cursor-pointer hover:text-gray-300 transition-colors">
                  Preview ChatGPT prompt ▾
                </summary>
                <pre className="mt-2 text-[10px] font-mono text-gray-400 bg-[#0d0d0d] rounded-lg p-3 overflow-x-auto max-h-48 border border-gray-800 whitespace-pre-wrap">
                  {promptText}
                </pre>
              </details>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* STEPS 3–4 — IMPORT */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-800">
            <StepBadge n={2} active={false} done={!!applyResults} />
            <div className="flex-1">
              <h2 className="font-rajdhani font-bold text-base text-white">Import Repair Results</h2>
              <p className="font-inter text-xs text-gray-500">Paste the JSON array ChatGPT returned → validate → apply</p>
            </div>
            {parsed && !applyResults && (
              <span className="font-inter text-xs text-green-400 bg-green-900/30 px-2 py-1 rounded border border-green-700/40">
                ✓ {parsed.length} valid items ready
              </span>
            )}
          </div>

          <div className="p-5 space-y-4">

            {/* Expected schema reminder */}
            <div className="p-3 rounded-lg bg-blue-900/10 border border-blue-700/30">
              <p className="font-inter text-xs text-blue-300 font-semibold mb-2">Expected JSON format (array of objects):</p>
              <pre className="text-[10px] font-mono text-blue-200/70 overflow-x-auto whitespace-pre">{`[
  {
    "id": "product-uuid-here",
    "source_url": "https://www.razer.com/gaming-mice/...",
    "source_domain": "razer.com",
    "description": "Accurate 2-4 sentence description from official page.",
    "images": [
      "https://assets.razerzone.com/product/image1.jpg",
      "https://assets.razerzone.com/product/image2.jpg"
    ],
    "features": [
      "First key product strength",
      "Second key product strength",
      "Third key product strength",
      "Fourth key product strength",
      "Fifth key product strength"
    ],
    "specs": {
      "Sensor": "Focus Pro 30K Optical",
      "DPI": "100 – 30,000",
      "Polling Rate": "1000 Hz",
      "Weight": "61 g"
    }
  }
]`}</pre>
            </div>

            {/* Paste area */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-inter text-xs text-gray-400">Paste repaired JSON from ChatGPT:</label>
                {importJson && (
                  <button onClick={() => { setImportJson(''); setParsed(null); setParseError(null); setPreviewing(false); }}
                          className="text-gray-600 hover:text-gray-400 font-inter text-xs flex items-center gap-1 transition-colors">
                    <Trash2 className="w-3 h-3" /> Clear
                  </button>
                )}
              </div>
              <textarea
                ref={textareaRef}
                value={importJson}
                onChange={e => { setImportJson(e.target.value); setParsed(null); setParseError(null); setPreviewing(false); }}
                placeholder='[{"id":"...","source_url":"...","description":"...","images":[...],"features":["...","...","...","..."],"specs":{...}}]'
                rows={8}
                className="w-full px-3 py-2.5 bg-[#0d0d0d] border border-gray-700 rounded-lg font-mono text-xs text-gray-300 placeholder-gray-700 focus:outline-none focus:border-cyan-600 resize-y"
              />
            </div>

            {/* Parse error */}
            {parseError && (
              <div className="p-3 rounded-lg bg-red-900/20 border border-red-700/40">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
                  <pre className="font-inter text-xs text-red-300 whitespace-pre-wrap">{parseError}</pre>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={parseImport}
                disabled={!importJson.trim()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-rajdhani font-semibold text-sm transition-all disabled:opacity-40"
              >
                <Eye className="w-3.5 h-3.5" /> Validate & Preview
              </button>
              {parsed && (
                <button
                  onClick={applyRepairs}
                  disabled={applying}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-700 hover:bg-green-600 text-white font-rajdhani font-semibold text-sm transition-all disabled:opacity-50"
                >
                  {applying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                  {applying ? `Applying… ${applyProgress}%` : `Apply ${parsed.length} Repairs`}
                </button>
              )}
            </div>

            {/* Apply progress bar */}
            {applying && (
              <div>
                <div className="bg-gray-800 rounded-full h-2 overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full transition-all duration-300" style={{ width: `${applyProgress}%` }} />
                </div>
                <p className="font-inter text-xs text-gray-500 mt-1">Writing to products · product_images · product_specs…</p>
              </div>
            )}

            {/* Preview of parsed items */}
            {previewing && parsed && !applyResults && (
              <div className="space-y-2">
                <p className="font-inter text-xs text-gray-400 font-semibold">Preview ({parsed.length} items):</p>
                {parsed.map(item => {
                  const product = products.find(p => p.id === item.id);
                  const scores = scoreRepairPayload(product?.category ?? null, item);
                  const specCount     = Object.keys(item.specs).length;
                  const featureCount  = (item.features ?? []).length;
                  return (
                    <div key={item.id} className="p-3 rounded-lg bg-[#0d0d0d] border border-gray-800 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <p className="font-inter text-sm font-medium text-white">{product?.name ?? item.id}</p>
                          {product?.category && <p className="font-inter text-xs text-gray-500">{product.category}</p>}
                        </div>
                        <ConfidencePill score={scores.overall} />
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-inter">
                        <span className="text-gray-500">🔗 {item.source_domain || 'no domain'}</span>
                        <span className="text-gray-500">🖼 {item.images.length} images</span>
                        <span className="text-gray-500">📋 {specCount} specs</span>
                        <span className={featureCount >= 4 ? 'text-gray-500' : 'text-red-400'}>⚡ {featureCount} features</span>
                        <span className="text-gray-500">📝 {item.description.length} chars</span>
                      </div>
                      {item.images.length > 0 && (
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {item.images.slice(0, 5).map((url, i) => (
                            <img key={i} src={url} alt={`img ${i}`}
                                 className="w-12 h-12 object-contain rounded bg-gray-800 flex-shrink-0 border border-gray-700"
                                 onError={e => { (e.target as HTMLImageElement).style.opacity = '0.2'; }} />
                          ))}
                        </div>
                      )}
                      <details className="text-[10px] font-mono text-gray-600">
                        <summary className="cursor-pointer hover:text-gray-400">Specs ({specCount})</summary>
                        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px]">
                          {Object.entries(item.specs).map(([k, v]) => (
                            <span key={k}><span className="text-gray-500">{k}:</span> {v}</span>
                          ))}
                        </div>
                      </details>
                      {featureCount > 0 && (
                        <details className="text-[10px] font-mono text-gray-600">
                          <summary className="cursor-pointer hover:text-gray-400">Features ({featureCount})</summary>
                          <ul className="mt-1 space-y-0.5 text-[10px] list-none">
                            {(item.features ?? []).map((f, i) => (
                              <li key={i} className="text-gray-400">· {f}</li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* STEP 5 — RESULTS */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {applyResults && (
          <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-800">
              <StepBadge n={3} active={false} done />
              <h2 className="font-rajdhani font-bold text-base text-white">
                Repair Results — {applyResults.filter(r => r.success).length}/{applyResults.length} succeeded
              </h2>
            </div>
            <div className="p-5 space-y-2">
              {/* Summary row */}
              <div className="flex gap-4 text-xs font-inter flex-wrap mb-3">
                <span className="text-green-400">✓ {applyResults.filter(r => r.success).length} repaired</span>
                <span className="text-red-400">✗ {applyResults.filter(r => !r.success).length} failed</span>
                <span className="text-yellow-400">
                  avg confidence: {applyResults.length > 0
                    ? (applyResults.reduce((s, r) => s + r.overall_confidence, 0) / applyResults.length).toFixed(1)
                    : 0}%
                </span>
              </div>

              {applyResults.map(result => (
                <div key={result.id}
                     className={`flex items-start gap-3 p-3 rounded-lg border ${result.success ? 'border-green-700/30 bg-green-900/10' : 'border-red-700/30 bg-red-900/10'}`}>
                  {result.success
                    ? <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                    : <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-inter text-sm text-white">{result.name}</span>
                      {result.success && <ConfidencePill score={result.overall_confidence} />}
                      {result.success && (
                        <span className={`text-[10px] font-inter px-1.5 py-0.5 rounded border ${
                          result.verification_status === 'verified'    ? 'bg-green-900/30 text-green-400 border-green-700/40' :
                          result.verification_status === 'needs_review'? 'bg-yellow-900/30 text-yellow-400 border-yellow-700/40' :
                          'bg-red-900/30 text-red-400 border-red-700/40'}`}>
                          {result.verification_status}
                        </span>
                      )}
                    </div>
                    {result.success
                      ? <p className="font-inter text-xs text-gray-500 mt-0.5">{result.changes.join(' · ')}</p>
                      : <p className="font-inter text-xs text-red-400 mt-0.5">{result.error}</p>}
                  </div>
                </div>
              ))}

              <button
                onClick={() => { setApplyResults(null); setParsed(null); setImportJson(''); setPreviewing(false); }}
                className="mt-3 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 font-inter text-sm transition-all"
              >
                ← Run another batch
              </button>
            </div>
          </div>
        )}

        {/* ── Scoring legend ───────────────────────────────────────────────── */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-4">
          <p className="font-inter text-xs text-gray-500 uppercase tracking-wide mb-3">Score Thresholds Applied on Import</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { range: '85–100', label: 'Verified', desc: 'Auto-approved. No manual review needed.', color: 'border-green-700/30 bg-green-900/10 text-green-400' },
              { range: '60–84',  label: 'Needs Review', desc: 'Good data but not all checks pass.', color: 'border-yellow-700/30 bg-yellow-900/10 text-yellow-400' },
              { range: '0–59',   label: 'Rejected', desc: 'Incomplete data. Re-export and retry.', color: 'border-red-700/30 bg-red-900/10 text-red-400' },
            ].map(({ range, label, desc, color }) => (
              <div key={range} className={`p-3 rounded-lg border ${color}`}>
                <p className="font-rajdhani font-semibold text-sm">{range} — {label}</p>
                <p className="font-inter text-xs opacity-70 mt-0.5">{desc}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
