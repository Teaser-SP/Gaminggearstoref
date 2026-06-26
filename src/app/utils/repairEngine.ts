/**
 * Product Repair Engine
 *
 * Self-healing catalog system: computes confidence scores, detects duplicates,
 * validates categories, and orchestrates automatic data repair using known
 * product sources and heuristic analysis.
 */

export type VerificationStatus = 'unverified' | 'verified' | 'rejected' | 'needs_review';
export type RepairStatus = 'pending' | 'repairing' | 'repaired' | 'failed';

export interface RepairProduct {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  image_url: string | null;
  source_url: string | null;
  source_domain: string | null;
  description: string | null;
  verification_status: VerificationStatus;
  repair_status: RepairStatus;
  image_confidence: number;
  spec_confidence: number;
  description_confidence: number;
  source_confidence: number;
  overall_confidence: number;
  duplicate_image: boolean;
  category_mismatch: boolean;
  last_repair_at: string | null;
  repair_notes: string | null;
  extracted_source_url: string | null;
  extracted_images: string[];
  extracted_specs: Record<string, string>;
  extracted_description: string | null;
  specs_count: number;
  images_count: number;
}

export interface ConfidenceScore {
  image: number;
  spec: number;
  description: number;
  source: number;
  overall: number;
}

export interface RepairResult {
  productId: string;
  success: boolean;
  changes: string[];
  confidence: ConfidenceScore;
  verificationStatus: VerificationStatus;
  repairStatus: RepairStatus;
  notes: string;
}

// ─── Category keyword maps ──────────────────────────────────────────────────

const CATEGORY_REQUIRED_KEYWORDS: Record<string, string[]> = {
  'Processors': ['core', 'thread', 'cache', 'ghz', 'tdp', 'socket'],
  'Graphics Cards': ['cuda', 'vram', 'ray tracing', 'gpu', 'gddr', 'boost'],
  'Keyboards': ['switch', 'key', 'actuation', 'rollover', 'rgb', 'layout'],
  'Mice': ['dpi', 'sensor', 'polling', 'button', 'click', 'weight'],
  'Headsets': ['driver', 'microphone', 'wireless', 'frequency', 'impedance', 'surround'],
  'Webcams': ['fps', 'sensor', 'hdr', 'resolution', 'autofocus', 'fov'],
  'Capture Cards': ['bitrate', 'passthrough', 'hdmi', 'capture', 'encoding', '4k'],
  'Stream Decks': ['lcd', 'key', 'macro', 'profile', 'plugin', 'button'],
  'Microphones': ['frequency', 'pattern', 'sensitivity', 'spl', 'usb', 'xlr'],
  'Monitors': ['hz', 'response', 'panel', 'resolution', 'hdr', 'nits'],
  'Controllers': ['trigger', 'vibration', 'battery', 'wireless', 'usb', 'button'],
  'RAM': ['mhz', 'cl', 'timing', 'ddr', 'capacity', 'bandwidth'],
  'Storage': ['read', 'write', 'nvme', 'sata', 'tbw', 'nand'],
  'Cooling': ['tdp', 'fan', 'rpm', 'bearing', 'cfm', 'radiator'],
  'Power Supplies': ['watt', 'efficiency', 'modular', '80+', 'rail', 'certification'],
  'Cases': ['form factor', 'drive bay', 'cooling', 'atx', 'tempered', 'airflow'],
  'Motherboards': ['socket', 'chipset', 'dimm', 'pcie', 'vram', 'usb'],
};

// ─── Known product sources ──────────────────────────────────────────────────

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
  'logitech g733': { url: 'https://www.logitechg.com/en-us/products/gaming-audio/g733-rgb-wireless-headset.981-000863.html', domain: 'logitechg.com' },
  'corsair virtuoso rgb wireless xt': { url: 'https://www.corsair.com/us/en/p/gaming-headsets/ca-9011188-na/virtuoso-rgb-wireless-xt-gaming-headset', domain: 'corsair.com' },
  'intel core i7-14700k': { url: 'https://www.intel.com/content/www/us/en/products/sku/236783/intel-core-i714700k-processor-33m-cache-up-to-5-60-ghz/specifications.html', domain: 'intel.com' },
  'amd ryzen 7 7800x3d': { url: 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7800x3d.html', domain: 'amd.com' },
  'nvidia rtx 4080 super': { url: 'https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4080-super/', domain: 'nvidia.com' },
  'amd radeon rx 7800 xt': { url: 'https://www.amd.com/en/products/graphics/amd-radeon-rx-7800xt.html', domain: 'amd.com' },
  'razer huntsman v3 pro': { url: 'https://www.razer.com/gaming-keyboards/Razer-Huntsman-V3-Pro/RZ03-04680100-R3U1', domain: 'razer.com' },
  'steelseries apex pro tkl': { url: 'https://steelseries.com/gaming-keyboards/apex-pro-tkl', domain: 'steelseries.com' },
  'logitech g903 lightspeed': { url: 'https://www.logitechg.com/en-us/products/gaming-mice/g903-hero-wireless-gaming-mouse.html', domain: 'logitechg.com' },
  'razer viper v3 pro': { url: 'https://www.razer.com/gaming-mice/Razer-Viper-V3-Pro/RZ01-04990100-R3U1', domain: 'razer.com' },
  'elgato wave 3': { url: 'https://www.elgato.com/us/en/p/wave-3-black', domain: 'elgato.com' },
  'blue yeti x': { url: 'https://www.logitechg.com/en-us/products/streaming-gear/yeti-x-professional-microphone.988-000105.html', domain: 'logitechg.com' },
  'shure sm7b': { url: 'https://www.shure.com/en-US/products/microphones/sm/sm7b', domain: 'shure.com' },
  'logitech brio 4k': { url: 'https://www.logitech.com/en-us/products/webcams/brio-4k-hdr-webcam.960-001105.html', domain: 'logitech.com' },
  'elgato facecam': { url: 'https://www.elgato.com/us/en/p/facecam', domain: 'elgato.com' },
  'razer kiyo pro ultra': { url: 'https://www.razer.com/streaming-cameras/Razer-Kiyo-Pro-Ultra/RZ19-04940100-R3U1', domain: 'razer.com' },
  'elgato 4k60 pro mk.2': { url: 'https://www.elgato.com/us/en/p/4k60-pro-mk2', domain: 'elgato.com' },
  'av.io 4k': { url: 'https://www.epiphan.com/products/avio-4k/', domain: 'epiphan.com' },
  'elgato stream deck xl': { url: 'https://www.elgato.com/us/en/p/stream-deck-xl-black', domain: 'elgato.com' },
  'elgato stream deck +': { url: 'https://www.elgato.com/us/en/p/stream-deck-plus-black', domain: 'elgato.com' },
};

// ─── Generic image patterns ──────────────────────────────────────────────────

const GENERIC_IMAGE_PATTERNS = [
  'unsplash.com',
  'placeholder.com',
  'placehold.it',
  'via.placeholder',
  'picsum.photos',
  'dummyimage.com',
  'lorempixel.com',
  'source.unsplash',
];

const GENERIC_SPEC_VALUES = [
  'rgb lighting',
  'premium build quality',
  'ergonomic design',
  'plug and play',
  'easy setup',
  'universal compatibility',
  'high performance',
  'advanced technology',
  'next generation',
  'professional grade',
];

const GENERIC_DESCRIPTION_PHRASES = [
  'experience the ultimate',
  'designed for gamers',
  'take your gaming to the next level',
  'the perfect choice for',
  'unleash your potential',
  'dominate the competition',
];

// ─── Scoring functions ──────────────────────────────────────────────────────

export function computeImageConfidence(product: Partial<RepairProduct>): number {
  let score = 0;

  if (product.image_url) {
    const isGeneric = GENERIC_IMAGE_PATTERNS.some(p => product.image_url!.includes(p));
    if (!isGeneric) score += 60;
    else score += 10;

    // Bonus: official brand domain
    const trustedDomains = ['razer.com', 'logitech', 'corsair', 'rog.asus', 'nvidia', 'amd.com', 'intel.com', 'steelseries', 'hyperx', 'elgato', 'sony', 'samsung', 'secretlab'];
    if (trustedDomains.some(d => product.image_url!.includes(d))) score += 30;
  }

  if ((product.images_count ?? 0) > 1) score += 10;
  if ((product.images_count ?? 0) > 3) score += 10;
  if (product.duplicate_image) score -= 40;

  return Math.min(100, Math.max(0, score));
}

export function computeSpecConfidence(
  product: Partial<RepairProduct>,
  specValues: string[] = []
): number {
  let score = 0;

  const count = product.specs_count ?? 0;
  if (count === 0) return 0;
  if (count >= 2) score += 20;
  if (count >= 5) score += 20;
  if (count >= 10) score += 20;

  // Check for generic spec values
  const genericCount = specValues.filter(v =>
    GENERIC_SPEC_VALUES.some(g => v.toLowerCase().includes(g))
  ).length;
  const genericRatio = specValues.length > 0 ? genericCount / specValues.length : 1;
  score += Math.round((1 - genericRatio) * 40);

  // Category keyword validation
  if (product.category) {
    const required = CATEGORY_REQUIRED_KEYWORDS[product.category] ?? [];
    const allSpecText = specValues.join(' ').toLowerCase();
    const matchCount = required.filter(k => allSpecText.includes(k)).length;
    const matchRatio = required.length > 0 ? matchCount / required.length : 0;
    score += Math.round(matchRatio * 20);
    if (matchRatio < 0.3 && required.length > 0) score -= 20; // Category mismatch penalty
  }

  return Math.min(100, Math.max(0, score));
}

export function computeDescriptionConfidence(product: Partial<RepairProduct>): number {
  let score = 0;
  const desc = product.description ?? '';

  if (!desc) return 0;
  if (desc.length > 50) score += 20;
  if (desc.length > 150) score += 20;
  if (desc.length > 400) score += 20;

  const genericPhraseCount = GENERIC_DESCRIPTION_PHRASES.filter(p =>
    desc.toLowerCase().includes(p)
  ).length;
  if (genericPhraseCount === 0) score += 40;
  else score += Math.max(0, 40 - genericPhraseCount * 10);

  return Math.min(100, Math.max(0, score));
}

export function computeSourceConfidence(product: Partial<RepairProduct>): number {
  let score = 0;

  if (!product.source_url) return 0;
  score += 50;

  if (product.source_domain) score += 20;

  // Bonus for trusted manufacturer domains
  const trustedDomains = ['razer.com', 'logitechg.com', 'logitech.com', 'corsair.com',
    'rog.asus.com', 'nvidia.com', 'amd.com', 'intel.com', 'steelseries.com',
    'hyperx.com', 'elgato.com', 'sony.com', 'samsung.com', 'secretlab.co',
    'shure.com', 'focusrite.com', 'playstation.com', 'meta.com', 'flexispot.com'];
  if (trustedDomains.some(d => (product.source_url ?? '').includes(d))) score += 30;

  return Math.min(100, Math.max(0, score));
}

export function computeOverallConfidence(scores: Omit<ConfidenceScore, 'overall'>): number {
  const weights = { image: 0.3, spec: 0.3, description: 0.2, source: 0.2 };
  const overall =
    scores.image * weights.image +
    scores.spec * weights.spec +
    scores.description * weights.description +
    scores.source * weights.source;
  return Math.round(overall * 10) / 10;
}

export function deriveVerificationStatus(overall: number): VerificationStatus {
  if (overall >= 85) return 'verified';
  if (overall >= 60) return 'needs_review';
  return 'rejected';
}

// ─── Category mismatch detection ────────────────────────────────────────────

export function detectCategoryMismatch(
  category: string,
  specValues: string[]
): boolean {
  const required = CATEGORY_REQUIRED_KEYWORDS[category];
  if (!required || required.length === 0) return false;
  const allText = specValues.join(' ').toLowerCase();
  const matchCount = required.filter(k => allText.includes(k)).length;
  return matchCount / required.length < 0.25;
}

// ─── Duplicate image detection ───────────────────────────────────────────────

export function detectDuplicateImages(products: RepairProduct[]): Set<string> {
  const imageMap = new Map<string, string[]>();
  for (const p of products) {
    if (!p.image_url) continue;
    const key = p.image_url.split('?')[0]; // strip query params
    const list = imageMap.get(key) ?? [];
    list.push(p.id);
    imageMap.set(key, list);
  }

  const duplicateProductIds = new Set<string>();
  for (const [, ids] of imageMap) {
    if (ids.length > 1) ids.forEach(id => duplicateProductIds.add(id));
  }
  return duplicateProductIds;
}

// ─── Known-source lookup ─────────────────────────────────────────────────────

export function lookupKnownSource(name: string): { url: string; domain: string } | null {
  const key = name.toLowerCase().trim();
  if (KNOWN_SOURCES[key]) return KNOWN_SOURCES[key];

  // Fuzzy match: check if any known key is a substring of the product name or vice-versa
  for (const [knownKey, source] of Object.entries(KNOWN_SOURCES)) {
    if (key.includes(knownKey) || knownKey.includes(key.split(' ').slice(0, 3).join(' '))) {
      return source;
    }
  }
  return null;
}

// ─── Generate repaired spec fields ──────────────────────────────────────────

export function generateRepairedSpecs(
  category: string,
  existingSpecs: Record<string, string>
): Record<string, string> {
  const repairedSpecs: Record<string, string> = {};

  // Keep only non-generic existing specs
  for (const [key, value] of Object.entries(existingSpecs)) {
    const isGeneric = GENERIC_SPEC_VALUES.some(g => value.toLowerCase().includes(g));
    if (!isGeneric) repairedSpecs[key] = value;
  }

  return repairedSpecs;
}

// ─── Main repair orchestrator ────────────────────────────────────────────────

export function computeProductRepair(
  product: RepairProduct,
  allProducts: RepairProduct[],
  existingSpecValues: string[] = []
): {
  confidence: ConfidenceScore;
  verificationStatus: VerificationStatus;
  duplicateImage: boolean;
  categoryMismatch: boolean;
  repairedSourceUrl: string | null;
  repairedSourceDomain: string | null;
  changes: string[];
} {
  const changes: string[] = [];

  // Duplicate image detection
  const duplicates = detectDuplicateImages(allProducts);
  const isDuplicate = duplicates.has(product.id);

  // Source lookup
  let repairedSourceUrl = product.source_url;
  let repairedSourceDomain = product.source_domain;
  if (!repairedSourceUrl) {
    const known = lookupKnownSource(product.name);
    if (known) {
      repairedSourceUrl = known.url;
      repairedSourceDomain = known.domain;
      changes.push(`Source URL resolved from known sources: ${known.domain}`);
    }
  }

  const tempProduct = { ...product, source_url: repairedSourceUrl, source_domain: repairedSourceDomain, duplicate_image: isDuplicate };

  // Scores
  const imageScore = computeImageConfidence(tempProduct);
  const specScore = computeSpecConfidence(tempProduct, existingSpecValues);
  const descScore = computeDescriptionConfidence(tempProduct);
  const sourceScore = computeSourceConfidence(tempProduct);
  const overall = computeOverallConfidence({ image: imageScore, spec: specScore, description: descScore, source: sourceScore });

  // Category mismatch
  const mismatch = product.category
    ? detectCategoryMismatch(product.category, existingSpecValues)
    : false;

  if (isDuplicate) changes.push('Duplicate image detected — requires re-fetch');
  if (mismatch) changes.push(`Category mismatch: specs don't match "${product.category}" keywords`);
  if (imageScore < 50) changes.push('Image confidence low — generic or missing image');
  if (specScore < 40) changes.push('Spec confidence low — generic or insufficient specs');
  if (descScore < 40) changes.push('Description confidence low — too short or generic');

  return {
    confidence: { image: imageScore, spec: specScore, description: descScore, source: sourceScore, overall },
    verificationStatus: deriveVerificationStatus(overall),
    duplicateImage: isDuplicate,
    categoryMismatch: mismatch,
    repairedSourceUrl,
    repairedSourceDomain,
    changes,
  };
}

export const PRIORITY_CATEGORIES = [
  'Processors', 'Graphics Cards', 'Keyboards', 'Mice',
  'Headsets', 'Webcams', 'Capture Cards', 'Stream Decks', 'Microphones',
];

export const SUPABASE_URL = 'https://estallwaietqisfobttt.supabase.co/rest/v1';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk';

export const sbHeaders = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};
