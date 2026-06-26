/**
 * Product Repair Service
 *
 * Self-healing catalog engine. For a given product (name + brand + category):
 *   1. Search the web for the official manufacturer page
 *   2. Fetch and parse that page
 *   3. Ask Claude to extract structured product data as JSON
 *   4. Write repaired data to products, product_images, product_specs
 *   5. Recalculate confidence scores and update verification_status
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RepairTarget {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  image_url: string | null;
  source_url: string | null;
  description: string | null;
}

export interface ExtractedProductData {
  source_url: string;
  source_domain: string;
  description: string;
  images: string[];          // absolute image URLs
  specs: Record<string, string>; // { "Sensor": "HERO 25K", "DPI": "100–25600", ... }
  confidence_notes: string[];
}

export interface RepairOutcome {
  product_id: string;
  success: boolean;
  changes: string[];
  image_confidence: number;
  spec_confidence: number;
  description_confidence: number;
  source_confidence: number;
  overall_confidence: number;
  verification_status: string;
  error?: string;
}

// ─── Category keyword map (used for spec confidence) ─────────────────────────

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "Processors":     ["core", "thread", "cache", "ghz", "tdp", "socket"],
  "Graphics Cards": ["cuda", "vram", "ray tracing", "gpu", "gddr", "boost"],
  "Keyboards":      ["switch", "key", "actuation", "rollover", "rgb", "layout"],
  "Mice":           ["dpi", "sensor", "polling", "button", "click", "weight"],
  "Headsets":       ["driver", "microphone", "wireless", "frequency", "impedance", "surround"],
  "Webcams":        ["fps", "sensor", "hdr", "resolution", "autofocus", "fov"],
  "Capture Cards":  ["bitrate", "passthrough", "hdmi", "capture", "encoding", "4k"],
  "Stream Decks":   ["lcd", "key", "macro", "profile", "plugin", "button"],
  "Microphones":    ["frequency", "pattern", "sensitivity", "spl", "usb", "xlr"],
  "Monitors":       ["hz", "response", "panel", "resolution", "hdr", "nits"],
};

const GENERIC_IMAGE_HOSTS = ["unsplash.com", "picsum.photos", "placeholder.com", "via.placeholder"];
const TRUSTED_DOMAINS = [
  "razer.com", "logitechg.com", "logitech.com", "corsair.com", "rog.asus.com",
  "nvidia.com", "amd.com", "intel.com", "steelseries.com", "hyperx.com",
  "elgato.com", "sony.com", "samsung.com", "secretlab.co", "shure.com",
  "focusrite.com", "playstation.com", "meta.com", "flexispot.com",
];

// ─── Client ──────────────────────────────────────────────────────────────────

function getServiceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

// ─── Step 1: Web search ───────────────────────────────────────────────────────

async function searchForProductPage(
  name: string,
  brand: string | null,
  category: string | null,
): Promise<string | null> {
  const braveKey = Deno.env.get("BRAVE_SEARCH_API_KEY");
  if (!braveKey) {
    console.warn("[repair] BRAVE_SEARCH_API_KEY not set — skipping live search");
    return null;
  }

  const query = `${brand ?? ""} ${name} ${category ?? ""} official product specifications site:${brand ? guessBrandDomain(brand) : ""}`.trim();
  const fallbackQuery = `${name} official product page specifications`;

  for (const q of [query, fallbackQuery]) {
    try {
      const res = await fetch(
        `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=5&search_lang=en`,
        {
          headers: {
            Accept: "application/json",
            "Accept-Encoding": "gzip",
            "X-Subscription-Token": braveKey,
          },
        },
      );

      if (!res.ok) continue;
      const data = await res.json();
      const results: Array<{ url: string; title: string }> = data?.web?.results ?? [];

      // Prefer results from known trusted domains
      for (const r of results) {
        if (TRUSTED_DOMAINS.some((d) => r.url.includes(d))) return r.url;
      }
      // Fall back to first result
      if (results.length > 0) return results[0].url;
    } catch (e) {
      console.error("[repair] search error:", e);
    }
  }
  return null;
}

function guessBrandDomain(brand: string): string {
  const map: Record<string, string> = {
    razer: "razer.com", logitech: "logitechg.com", corsair: "corsair.com",
    asus: "rog.asus.com", nvidia: "nvidia.com", amd: "amd.com",
    intel: "intel.com", steelseries: "steelseries.com", hyperx: "hyperx.com",
    elgato: "elgato.com", sony: "sony.com", samsung: "samsung.com",
    secretlab: "secretlab.co", shure: "shure.com",
  };
  return map[brand.toLowerCase()] ?? "";
}

// ─── Step 2: Fetch page content ───────────────────────────────────────────────

async function fetchPageText(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; GamingGearBot/1.0; +https://gaminggear.com/bot)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(12_000),
    });

    if (!res.ok) return "";

    const html = await res.text();

    // Strip tags, collapse whitespace, limit to 12k chars for LLM context
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 12_000);
  } catch (e) {
    console.error("[repair] fetch page error:", e);
    return "";
  }
}

// ─── Step 3: Claude extraction ────────────────────────────────────────────────

async function extractWithClaude(
  product: RepairTarget,
  sourceUrl: string,
  pageText: string,
): Promise<ExtractedProductData | null> {
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!anthropicKey) {
    console.warn("[repair] ANTHROPIC_API_KEY not set");
    return null;
  }

  const prompt = `You are a product data extraction specialist for a gaming gear e-commerce platform.

Extract structured product data from the following web page content.

Product context:
- Name: ${product.name}
- Brand: ${product.brand ?? "unknown"}
- Category: ${product.category ?? "unknown"}
- Source URL: ${sourceUrl}

Web page content (truncated):
${pageText}

Return ONLY a valid JSON object with this exact schema (no markdown, no explanation):
{
  "description": "A clear, accurate product description of 2-4 sentences. Use real product copy from the page.",
  "specs": {
    "Key Spec Name": "Exact value from page",
    ...
  },
  "images": [
    "https://absolute-url-to-image.jpg",
    ...
  ],
  "confidence_notes": [
    "Note about data quality or what was found/missing"
  ]
}

Rules:
- specs must be real technical specifications, not marketing copy ("RGB Lighting" is NOT a spec — "Polling Rate: 1000Hz" is)
- Include at minimum 5 specs if found on the page
- images must be absolute https:// URLs actually mentioned in the page text (look for .jpg .png .webp patterns)
- description must be from actual page content, not invented
- If the page has no useful data, return {"description":"","specs":{},"images":[],"confidence_notes":["Page had no extractable product data"]}`;

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 2048,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[repair] Claude error:", err);
      return null;
    }

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? "";

    // Parse the JSON Claude returned
    const jsonMatch = text.match(/\{[\s\S]+\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      source_url: sourceUrl,
      source_domain: new URL(sourceUrl).hostname.replace("www.", ""),
      description: parsed.description ?? "",
      images: (parsed.images ?? []).filter(
        (u: string) => typeof u === "string" && u.startsWith("http"),
      ),
      specs: parsed.specs ?? {},
      confidence_notes: parsed.confidence_notes ?? [],
    };
  } catch (e) {
    console.error("[repair] Claude parse error:", e);
    return null;
  }
}

// ─── Step 4 & 5: Write repairs to DB ─────────────────────────────────────────

async function writeRepairs(
  product: RepairTarget,
  extracted: ExtractedProductData,
): Promise<{ changes: string[]; success: boolean }> {
  const db = getServiceClient();
  const changes: string[] = [];

  // ── Update products table ────────────────────────────────────────────────
  const productUpdate: Record<string, unknown> = {
    source_url: extracted.source_url,
    source_domain: extracted.source_domain,
    extracted_source_url: extracted.source_url,
    extracted_description: extracted.description,
    extracted_images: extracted.images,
    extracted_specs: extracted.specs,
    last_repair_at: new Date().toISOString(),
    repair_status: "repaired",
    repair_notes: extracted.confidence_notes.join("; "),
  };

  // Replace description if extracted one is longer and non-empty
  if (
    extracted.description.length > 60 &&
    extracted.description.length > (product.description?.length ?? 0)
  ) {
    productUpdate.description = extracted.description;
    changes.push("description replaced with source content");
  }

  // Replace image_url if current one is generic or missing
  const currentImageIsGeneric =
    !product.image_url ||
    GENERIC_IMAGE_HOSTS.some((h) => product.image_url!.includes(h));

  if (currentImageIsGeneric && extracted.images.length > 0) {
    productUpdate.image_url = extracted.images[0];
    changes.push(`primary image replaced: ${extracted.images[0].slice(0, 80)}`);
  }

  if (!product.source_url) changes.push(`source URL set: ${extracted.source_url}`);

  const { error: prodErr } = await db
    .from("products")
    .update(productUpdate)
    .eq("id", product.id);

  if (prodErr) {
    console.error("[repair] products update error:", prodErr);
    return { changes, success: false };
  }

  // ── Update product_images ────────────────────────────────────────────────
  if (extracted.images.length > 0) {
    // Remove old images flagged as generic
    await db
      .from("product_images")
      .delete()
      .eq("product_id", product.id)
      .or(GENERIC_IMAGE_HOSTS.map((h) => `image_url.ilike.%${h}%`).join(","));

    // Fetch existing images to avoid duplicates
    const { data: existingImages } = await db
      .from("product_images")
      .select("image_url")
      .eq("product_id", product.id);

    const existingUrls = new Set((existingImages ?? []).map((r: { image_url: string }) => r.image_url));

    const newImages = extracted.images
      .filter((url) => !existingUrls.has(url))
      .map((url, i) => ({
        product_id:    product.id,
        image_url:     url,
        is_primary:    i === 0,
        display_order: i,
      }));

    if (newImages.length > 0) {
      const { error: imgErr } = await db.from("product_images").insert(newImages);
      if (!imgErr) changes.push(`${newImages.length} image(s) added to product_images`);
      else console.error("[repair] product_images insert error:", imgErr);
    }
  }

  // ── Update product_specs ─────────────────────────────────────────────────
  const specEntries = Object.entries(extracted.specs).filter(
    ([k, v]) =>
      k.trim().length > 0 &&
      v.trim().length > 0 &&
      !isGenericSpecValue(v),
  );

  if (specEntries.length > 0) {
    // Delete all existing specs for a clean replacement
    await db.from("product_specs").delete().eq("product_id", product.id);

    const specRows = specEntries.map(([key, value], i) => ({
      product_id: product.id,
      spec_name: key,
      spec_value: value,
      sort_order: i,
    }));

    const { error: specErr } = await db.from("product_specs").insert(specRows);
    if (!specErr) changes.push(`${specRows.length} specs written to product_specs`);
    else console.error("[repair] product_specs insert error:", specErr);
  }

  return { changes, success: true };
}

function isGenericSpecValue(v: string): boolean {
  const generics = [
    "rgb lighting", "premium build", "ergonomic", "plug and play",
    "high performance", "advanced technology", "professional grade",
  ];
  return generics.some((g) => v.toLowerCase().includes(g));
}

// ─── Confidence scoring ───────────────────────────────────────────────────────

function scoreRepair(
  product: RepairTarget,
  extracted: ExtractedProductData,
  specCount: number,
): Omit<RepairOutcome, "product_id" | "success" | "changes" | "error"> {
  // Image confidence
  let imgScore = 0;
  if (extracted.images.length > 0) {
    imgScore += 60;
    if (TRUSTED_DOMAINS.some((d) => extracted.images[0].includes(d))) imgScore += 30;
    if (extracted.images.length > 2) imgScore += 10;
  } else if (product.image_url && !GENERIC_IMAGE_HOSTS.some((h) => product.image_url!.includes(h))) {
    imgScore = 50; // existing non-generic image kept
  }

  // Spec confidence
  let specScore = 0;
  if (specCount >= 3) specScore += 30;
  if (specCount >= 6) specScore += 20;
  if (specCount >= 10) specScore += 15;
  if (product.category) {
    const keywords = CATEGORY_KEYWORDS[product.category] ?? [];
    const specText = Object.entries(extracted.specs)
      .map(([k, v]) => `${k} ${v}`)
      .join(" ")
      .toLowerCase();
    const matches = keywords.filter((k) => specText.includes(k)).length;
    if (keywords.length > 0) specScore += Math.round((matches / keywords.length) * 35);
  } else {
    specScore += 20;
  }

  // Description confidence
  let descScore = 0;
  const desc = extracted.description || product.description || "";
  if (desc.length > 80) descScore += 30;
  if (desc.length > 200) descScore += 25;
  if (desc.length > 500) descScore += 20;
  const genericPhrases = ["take your gaming", "experience the ultimate", "designed for gamers"];
  const hasGeneric = genericPhrases.some((p) => desc.toLowerCase().includes(p));
  if (!hasGeneric) descScore += 25;

  // Source confidence
  let srcScore = 0;
  if (extracted.source_url) {
    srcScore += 50;
    if (TRUSTED_DOMAINS.some((d) => extracted.source_url.includes(d))) srcScore += 40;
    if (extracted.source_domain) srcScore += 10;
  }

  const overall = Math.round(
    imgScore * 0.3 + specScore * 0.3 + descScore * 0.2 + srcScore * 0.2,
  );

  const verificationStatus =
    overall >= 85 ? "verified" : overall >= 60 ? "needs_review" : "rejected";

  return {
    image_confidence: Math.min(100, imgScore),
    spec_confidence: Math.min(100, specScore),
    description_confidence: Math.min(100, descScore),
    source_confidence: Math.min(100, srcScore),
    overall_confidence: Math.min(100, overall),
    verification_status: verificationStatus,
  };
}

// ─── Write final confidence scores ───────────────────────────────────────────

async function writeConfidenceScores(
  productId: string,
  scores: Omit<RepairOutcome, "product_id" | "success" | "changes" | "error">,
): Promise<void> {
  const db = getServiceClient();
  await db
    .from("products")
    .update({
      image_confidence: scores.image_confidence,
      spec_confidence: scores.spec_confidence,
      description_confidence: scores.description_confidence,
      source_confidence: scores.source_confidence,
      overall_confidence: scores.overall_confidence,
      verification_status: scores.verification_status,
      verified_at:
        scores.verification_status === "verified" ? new Date().toISOString() : null,
    })
    .eq("id", productId);
}

// ─── Log repair action ────────────────────────────────────────────────────────

async function logRepair(
  productId: string,
  repairType: string,
  action: string,
  notes: string,
  confidence: number,
): Promise<void> {
  const db = getServiceClient();
  await db.from("product_repair_log").insert({
    product_id: productId,
    repair_type: repairType,
    repair_action: action,
    notes,
    confidence,
  }).catch(() => {}); // non-fatal
}

// ─── Public: repair one product ───────────────────────────────────────────────

export async function repairProduct(product: RepairTarget): Promise<RepairOutcome> {
  console.log(`[repair] starting repair for: ${product.name}`);

  // 1. Find the official page
  const sourceUrl =
    product.source_url ||
    (await searchForProductPage(product.name, product.brand, product.category));

  if (!sourceUrl) {
    const db = getServiceClient();
    await db.from("products").update({
      repair_status: "failed",
      repair_notes: "No official product page found",
      last_repair_at: new Date().toISOString(),
    }).eq("id", product.id);

    return {
      product_id: product.id,
      success: false,
      changes: [],
      image_confidence: 0,
      spec_confidence: 0,
      description_confidence: 0,
      source_confidence: 0,
      overall_confidence: 0,
      verification_status: "rejected",
      error: "No product page found",
    };
  }

  // 2. Fetch page content
  const pageText = await fetchPageText(sourceUrl);
  if (!pageText) {
    const db = getServiceClient();
    await db.from("products").update({
      repair_status: "failed",
      source_url: sourceUrl,
      repair_notes: "Could not fetch page content",
      last_repair_at: new Date().toISOString(),
    }).eq("id", product.id);

    return {
      product_id: product.id,
      success: false,
      changes: [`Source URL found: ${sourceUrl}`, "Page fetch failed"],
      image_confidence: 0,
      spec_confidence: 0,
      description_confidence: 0,
      source_confidence: 50,
      overall_confidence: 10,
      verification_status: "rejected",
      error: "Page fetch failed",
    };
  }

  // 3. Extract with Claude
  const extracted = await extractWithClaude(product, sourceUrl, pageText);
  if (!extracted) {
    return {
      product_id: product.id,
      success: false,
      changes: [],
      image_confidence: 0,
      spec_confidence: 0,
      description_confidence: 0,
      source_confidence: 0,
      overall_confidence: 0,
      verification_status: "rejected",
      error: "LLM extraction failed — check ANTHROPIC_API_KEY",
    };
  }

  // 4. Write repaired data to DB
  const { changes, success } = await writeRepairs(product, extracted);

  // 5. Score the repair
  const specCount = Object.keys(extracted.specs).length;
  const scores = scoreRepair(product, extracted, specCount);

  // 6. Persist confidence scores + verification_status
  await writeConfidenceScores(product.id, scores);

  // 7. Audit log
  await logRepair(
    product.id,
    "full",
    success ? "replaced" : "failed",
    changes.join("; "),
    scores.overall_confidence,
  );

  return {
    product_id: product.id,
    success,
    changes,
    ...scores,
  };
}

// ─── Public: repair a batch ───────────────────────────────────────────────────

export async function repairProductBatch(
  products: RepairTarget[],
  onProgress?: (done: number, total: number, outcome: RepairOutcome) => void,
): Promise<RepairOutcome[]> {
  const outcomes: RepairOutcome[] = [];
  for (let i = 0; i < products.length; i++) {
    const outcome = await repairProduct(products[i]);
    outcomes.push(outcome);
    onProgress?.(i + 1, products.length, outcome);
    // Respect rate limits: 0.5s between calls
    if (i < products.length - 1) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return outcomes;
}

// ─── Public: fetch products needing repair ────────────────────────────────────

export async function getRepairQueue(
  category?: string,
  limit = 50,
): Promise<RepairTarget[]> {
  const db = getServiceClient();
  let query = db
    .from("products")
    .select("id,name,brand,category,image_url,source_url,description")
    .in("repair_status", ["pending", "failed"])
    .order("overall_confidence", { ascending: true })
    .limit(limit);

  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}
