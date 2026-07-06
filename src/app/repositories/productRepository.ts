/**
 * ProductRepository
 *
 * The single access layer for all product data.
 * Frontend components must never query Supabase directly for products.
 *
 * Spec:   src/imports/pasted_text/product-repository-v1.md
 * Schema: src/imports/pasted_text/database-master-schema-v1.md
 * PIM:    src/imports/pasted_text/pim-standard-v1.md
 *
 * Public API
 * ──────────────────────────────────────────────────────────────
 *   getProducts()                → ProductDTO[]
 *   getProduct(id)               → ProductDTO | null
 *   createProduct(input)         → ProductDTO
 *   updateProduct(id, input)     → ProductDTO
 *   deleteProduct(id)            → void
 *   publishProduct(id)           → ProductDTO
 *   archiveProduct(id)           → ProductDTO
 *   cloneProduct(id)             → ProductDTO
 *
 * TODO (future):
 *   searchProducts(query)
 *   compareProducts(ids[])
 *   recommendProducts(id)
 */

import { supabase } from '../../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

/** Structured error returned by every repository method on failure. */
export interface RepositoryError {
  message:   string;
  code:      string;
  table:     string;
  operation: string;
  details?:  unknown;
}

/**
 * Result wrapper. Every public method returns either data or an error.
 * Never throws — callers check `.error` before using `.data`.
 */
export type RepositoryResult<T> =
  | { data: T;    error: null }
  | { data: null; error: RepositoryError };

// ─── Product DTO ─────────────────────────────────────────────────────────────

/** A single image record from product_images. */
export interface ProductImage {
  id:                 string;
  imageUrl:           string;
  isPrimary:          boolean;
  displayOrder:       number;
  imageType:          string | null;
  sourceType:         string | null;
  verificationStatus: string;
  aiGenerated:        boolean;
}

/** A single specification entry from product_specs. */
export interface ProductSpec {
  key:                string;
  value:              string;
  unit:               string | null;
  group:              string;
  displayOrder:       number;
  verificationStatus: string;
  aiGenerated:        boolean;
}

/** A single feature from product_features. */
export interface ProductFeature {
  text:               string;
  category:           string | null;
  priority:           number;
  displayOrder:       number;
  verificationStatus: string;
  aiGenerated:        boolean;
}

/** A single box-contents line from product_box_contents. */
export interface ProductBoxContent {
  itemName:           string;
  quantity:           number | null;
  unit:               string | null;
  notes:              string | null;
  displayOrder:       number;
  verificationStatus: string;
}

/** A single warranty record from product_warranties. */
export interface ProductWarranty {
  provider:           string;
  warrantyType:       string;
  durationMonths:     number;
  region:             string | null;
  termsUrl:           string | null;
  notes:              string | null;
  verificationStatus: string;
}

/** A single compatibility claim from product_compatibility. */
export interface ProductCompatibility {
  compatibilityType:  string;
  compatibilityValue: string;
  notes:              string | null;
  displayOrder:       number;
  verificationStatus: string;
}

/** A single highlight from product_highlights. */
export interface ProductHighlight {
  text:               string;
  iconName:           string | null;
  displayOrder:       number;
  verificationStatus: string;
}

/**
 * The fully assembled Product DTO.
 * This is what every frontend component receives.
 * No component should know which tables these fields came from.
 */
export interface ProductDTO {
  // ── Identity ────────────────────────────────────────────────
  id:          string;
  name:        string;
  slug:        string | null;
  description: string;
  status:      string;

  // ── Classification ───────────────────────────────────────────
  brand:       string | null;   // brands.name via products.brand_id
  brandId:     string | null;   // products.brand_id
  category:    string | null;   // categories.name via products.category_id
  categoryId:  string | null;   // products.category_id

  // ── Pricing ──────────────────────────────────────────────────
  price:       number;          // product_prices.selling_price
  salePrice:   number | null;   // product_prices.sale_price
  currency:    string;          // product_prices.currency_code

  // ── Inventory ────────────────────────────────────────────────
  stock:     number;
  available: boolean;

  // ── Media ────────────────────────────────────────────────────
  imageUrl:  string;            // primary image (is_primary = true)
  images:    ProductImage[];    // all visible images, ordered

  // ── Content ──────────────────────────────────────────────────
  specifications: Record<string, string>;  // flat map for legacy consumers
  specsList:      ProductSpec[];           // full spec objects for rich UI
  features:       ProductFeature[];
  boxContents:    ProductBoxContent[];
  warranties:     ProductWarranty[];
  compatibility:  ProductCompatibility[];
  highlights:     ProductHighlight[];

  // ── Meta ─────────────────────────────────────────────────────
  rating:    number;
  createdAt: string;
  updatedAt: string;
}

/** Input shape for createProduct(). */
export interface CreateProductInput {
  name:        string;
  description: string;
  brandId?:    string | null;
  categoryId?: string | null;
  slug?:       string | null;
  stock?:      number;
  available?:  boolean;
  status?:     string;
  // Price
  price:       number;
  salePrice?:  number | null;
  currency?:   string;
  // Optional child-table data
  images?:        Pick<ProductImage, 'imageUrl' | 'isPrimary' | 'displayOrder' | 'imageType'>[];
  specs?:         Pick<ProductSpec, 'key' | 'value' | 'unit' | 'group' | 'displayOrder'>[];
  features?:      Pick<ProductFeature, 'text' | 'category' | 'priority' | 'displayOrder'>[];
  boxContents?:   Pick<ProductBoxContent, 'itemName' | 'quantity' | 'unit' | 'notes' | 'displayOrder'>[];
  warranties?:    Pick<ProductWarranty, 'provider' | 'warrantyType' | 'durationMonths' | 'region' | 'termsUrl' | 'notes'>[];
  compatibility?: Pick<ProductCompatibility, 'compatibilityType' | 'compatibilityValue' | 'notes' | 'displayOrder'>[];
  highlights?:    Pick<ProductHighlight, 'text' | 'iconName' | 'displayOrder'>[];
}

/** Input shape for updateProduct(). All fields optional. */
export type UpdateProductInput = Partial<CreateProductInput>;

// ─── Internal row types ───────────────────────────────────────────────────────

interface ProductRow {
  id: string; name: string; slug: string | null; description: string | null;
  status: string; brand_id: string | null; category_id: string | null;
  stock: number; available: boolean; rating: number | null;
  created_at: string; updated_at: string;
}
interface BrandRow       { id: string; name: string; }
interface CategoryRow    { id: string; name: string; }
interface PriceRow       { product_id: string; selling_price: number | null; sale_price: number | null; currency_code: string; }
interface ImageRow        { product_id: string; id: string; image_url: string; is_primary: boolean; display_order: number; image_type: string | null; source_type: string | null; verification_status: string; ai_generated: boolean; }
interface SpecRow         { product_id: string; spec_key: string; spec_value: string; unit: string | null; spec_group: string; display_order: number; verification_status: string; ai_generated: boolean; }
interface FeatureRow      { product_id: string; feature_text: string; feature_category: string | null; feature_priority: number; display_order: number; verification_status: string; ai_generated: boolean; }
interface BoxContentRow   { product_id: string; item_name: string; quantity: number | null; unit: string | null; notes: string | null; display_order: number; verification_status: string; }
interface WarrantyRow     { product_id: string; provider: string; warranty_type: string; duration_months: number; region: string | null; terms_url: string | null; notes: string | null; verification_status: string; }
interface CompatRow       { product_id: string; compatibility_type: string; compatibility_value: string; notes: string | null; display_order: number; verification_status: string; }
interface HighlightRow    { product_id: string; highlight_text: string; icon_name: string | null; display_order: number; verification_status: string; }

// ─── Error helpers ────────────────────────────────────────────────────────────

function makeError(
  table: string,
  operation: string,
  message: string,
  details?: unknown,
): RepositoryError {
  const err: RepositoryError = { message, code: `${table}.${operation}`, table, operation, details };
  console.error(`[ProductRepository] ${err.code}: ${message}`, details ?? '');
  return err;
}

function ok<T>(data: T): RepositoryResult<T> {
  return { data, error: null };
}

function fail<T = never>(err: RepositoryError): RepositoryResult<T> {
  return { data: null, error: err };
}

// ─── Map builders ─────────────────────────────────────────────────────────────
// Each function has a single responsibility: turn one table's raw rows into
// the Map data structure that assembleProductDTO() looks up.

function toBrandMap(rows: BrandRow[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of rows) if (r.id && r.name) m.set(r.id, r.name);
  return m;
}

function toCategoryMap(rows: CategoryRow[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of rows) if (r.id && r.name) m.set(r.id, r.name);
  return m;
}

function toPriceMap(rows: PriceRow[]): Map<string, PriceRow> {
  const m = new Map<string, PriceRow>();
  for (const r of rows) if (r.product_id) m.set(r.product_id, r);
  return m;
}

function toImageMap(rows: ImageRow[]): Map<string, ImageRow[]> {
  const m = new Map<string, ImageRow[]>();
  const sorted = [...rows].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });
  for (const r of sorted) {
    if (!r.product_id || !r.image_url) continue;
    if (!m.has(r.product_id)) m.set(r.product_id, []);
    m.get(r.product_id)!.push(r);
  }
  return m;
}

function toSpecMap(rows: SpecRow[]): Map<string, SpecRow[]> {
  const m = new Map<string, SpecRow[]>();
  const sorted = [...rows].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  for (const r of sorted) {
    if (!r.product_id || !r.spec_key) continue;
    if (!m.has(r.product_id)) m.set(r.product_id, []);
    m.get(r.product_id)!.push(r);
  }
  return m;
}

function toFeatureMap(rows: FeatureRow[]): Map<string, FeatureRow[]> {
  const m = new Map<string, FeatureRow[]>();
  const sorted = [...rows].sort((a, b) => {
    const pa = a.feature_priority ?? a.display_order ?? 0;
    const pb = b.feature_priority ?? b.display_order ?? 0;
    return pa - pb;
  });
  for (const r of sorted) {
    if (!r.product_id || !r.feature_text) continue;
    if (!m.has(r.product_id)) m.set(r.product_id, []);
    m.get(r.product_id)!.push(r);
  }
  return m;
}

function toBoxContentMap(rows: BoxContentRow[]): Map<string, BoxContentRow[]> {
  const m = new Map<string, BoxContentRow[]>();
  const sorted = [...rows].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  for (const r of sorted) {
    if (!r.product_id) continue;
    if (!m.has(r.product_id)) m.set(r.product_id, []);
    m.get(r.product_id)!.push(r);
  }
  return m;
}

function toWarrantyMap(rows: WarrantyRow[]): Map<string, WarrantyRow[]> {
  const m = new Map<string, WarrantyRow[]>();
  for (const r of rows) {
    if (!r.product_id) continue;
    if (!m.has(r.product_id)) m.set(r.product_id, []);
    m.get(r.product_id)!.push(r);
  }
  return m;
}

function toCompatMap(rows: CompatRow[]): Map<string, CompatRow[]> {
  const m = new Map<string, CompatRow[]>();
  const sorted = [...rows].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  for (const r of sorted) {
    if (!r.product_id) continue;
    if (!m.has(r.product_id)) m.set(r.product_id, []);
    m.get(r.product_id)!.push(r);
  }
  return m;
}

function toHighlightMap(rows: HighlightRow[]): Map<string, HighlightRow[]> {
  const m = new Map<string, HighlightRow[]>();
  const sorted = [...rows].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  for (const r of sorted) {
    if (!r.product_id) continue;
    if (!m.has(r.product_id)) m.set(r.product_id, []);
    m.get(r.product_id)!.push(r);
  }
  return m;
}

// ─── DTO assembler ────────────────────────────────────────────────────────────
// The only function that knows the shape of ProductDTO.
// Takes one product row and looks up all child data via Maps.

interface AssemblyMaps {
  brandMap:       Map<string, string>;
  categoryMap:    Map<string, string>;
  priceMap:       Map<string, PriceRow>;
  imageMap:       Map<string, ImageRow[]>;
  specMap:        Map<string, SpecRow[]>;
  featureMap:     Map<string, FeatureRow[]>;
  boxContentMap:  Map<string, BoxContentRow[]>;
  warrantyMap:    Map<string, WarrantyRow[]>;
  compatMap:      Map<string, CompatRow[]>;
  highlightMap:   Map<string, HighlightRow[]>;
}

function assembleProductDTO(row: ProductRow, maps: AssemblyMaps): ProductDTO {
  const id = row.id;

  const brand    = row.brand_id    ? (maps.brandMap.get(row.brand_id)       ?? null) : null;
  const category = row.category_id ? (maps.categoryMap.get(row.category_id) ?? null) : null;

  const priceRow  = maps.priceMap.get(id);
  const price     = priceRow?.selling_price  ?? 0;
  const salePrice = priceRow?.sale_price     ?? null;
  const currency  = priceRow?.currency_code  ?? 'USD';

  const imageRows   = maps.imageMap.get(id)      ?? [];
  const specRows    = maps.specMap.get(id)        ?? [];
  const featureRows = maps.featureMap.get(id)     ?? [];
  const boxRows     = maps.boxContentMap.get(id)  ?? [];
  const warrantRows = maps.warrantyMap.get(id)    ?? [];
  const compatRows  = maps.compatMap.get(id)      ?? [];
  const hlRows      = maps.highlightMap.get(id)   ?? [];

  const images: ProductImage[] = imageRows.map(r => ({
    id:                 r.id,
    imageUrl:           r.image_url,
    isPrimary:          r.is_primary,
    displayOrder:       r.display_order,
    imageType:          r.image_type,
    sourceType:         r.source_type,
    verificationStatus: r.verification_status,
    aiGenerated:        r.ai_generated,
  }));

  const primaryImage = images.find(i => i.isPrimary)?.imageUrl ?? images[0]?.imageUrl ?? '';

  const specsList: ProductSpec[] = specRows.map(r => ({
    key:                r.spec_key,
    value:              r.spec_value,
    unit:               r.unit,
    group:              r.spec_group ?? 'General',
    displayOrder:       r.display_order,
    verificationStatus: r.verification_status,
    aiGenerated:        r.ai_generated,
  }));

  // Flat map for legacy consumers (api.ts Product.specifications)
  const specifications: Record<string, string> = {};
  for (const s of specsList) specifications[s.key] = s.value;

  const features: ProductFeature[] = featureRows.map(r => ({
    text:               r.feature_text,
    category:           r.feature_category,
    priority:           r.feature_priority ?? 0,
    displayOrder:       r.display_order ?? 0,
    verificationStatus: r.verification_status,
    aiGenerated:        r.ai_generated,
  }));

  const boxContents: ProductBoxContent[] = boxRows.map(r => ({
    itemName:           r.item_name,
    quantity:           r.quantity,
    unit:               r.unit,
    notes:              r.notes,
    displayOrder:       r.display_order,
    verificationStatus: r.verification_status,
  }));

  const warranties: ProductWarranty[] = warrantRows.map(r => ({
    provider:           r.provider,
    warrantyType:       r.warranty_type,
    durationMonths:     r.duration_months,
    region:             r.region,
    termsUrl:           r.terms_url,
    notes:              r.notes,
    verificationStatus: r.verification_status,
  }));

  const compatibility: ProductCompatibility[] = compatRows.map(r => ({
    compatibilityType:  r.compatibility_type,
    compatibilityValue: r.compatibility_value,
    notes:              r.notes,
    displayOrder:       r.display_order,
    verificationStatus: r.verification_status,
  }));

  const highlights: ProductHighlight[] = hlRows.map(r => ({
    text:               r.highlight_text,
    iconName:           r.icon_name,
    displayOrder:       r.display_order,
    verificationStatus: r.verification_status,
  }));

  return {
    id,
    name:        row.name,
    slug:        row.slug,
    description: row.description ?? '',
    status:      row.status ?? 'draft',
    brand,
    brandId:     row.brand_id,
    category,
    categoryId:  row.category_id,
    price,
    salePrice,
    currency,
    stock:       row.stock ?? 0,
    available:   row.available ?? true,
    rating:      row.rating ?? 0,
    imageUrl:    primaryImage,
    images,
    specifications,
    specsList,
    features,
    boxContents,
    warranties,
    compatibility,
    highlights,
    createdAt:   row.created_at,
    updatedAt:   row.updated_at,
  };
}

// ─── Parallel data fetcher ────────────────────────────────────────────────────
// Fetches all PIM child tables in parallel, optionally scoped to a product ID.
// Child-table failures degrade gracefully — the product still assembles
// with empty arrays rather than throwing.

async function fetchAllPimData(productId?: string): Promise<{
  productRows:  ProductRow[];
  brandRows:    BrandRow[];
  categoryRows: CategoryRow[];
  priceRows:    PriceRow[];
  imageRows:    ImageRow[];
  specRows:     SpecRow[];
  featureRows:  FeatureRow[];
  boxRows:      BoxContentRow[];
  warrantRows:  WarrantyRow[];
  compatRows:   CompatRow[];
  hlRows:       HighlightRow[];
}> {
  const scope = productId ? `&product_id=eq.${productId}` : '';
  const pScope = productId ? `?id=eq.${productId}` : '';

  const [
    pr, br, cr, prr, ir, sr, fr, bxr, wr, coR, hlR,
  ] = await Promise.allSettled([
    supabase.from('products').select(
      'id,name,slug,description,status,brand_id,category_id,stock,available,rating,created_at,updated_at'
    ).order('created_at', { ascending: false }),

    supabase.from('brands').select('id,name'),
    supabase.from('categories').select('id,name'),

    supabase.from('product_prices').select(
      'product_id,selling_price,sale_price,currency_code'
    ),

    supabase.from('product_images').select(
      'product_id,id,image_url,is_primary,display_order,image_type,source_type,verification_status,ai_generated'
    ).eq('is_visible', true).order('display_order'),

    supabase.from('product_specs').select(
      'product_id,spec_key,spec_value,unit,spec_group,display_order,verification_status,ai_generated'
    ).eq('is_visible', true).order('display_order'),

    supabase.from('product_features').select(
      'product_id,feature_text,feature_category,feature_priority,display_order,verification_status,ai_generated'
    ).eq('is_visible', true).order('feature_priority').order('display_order'),

    supabase.from('product_box_contents').select(
      'product_id,item_name,quantity,unit,notes,display_order,verification_status'
    ).eq('is_visible', true).order('display_order'),

    supabase.from('product_warranties').select(
      'product_id,provider,warranty_type,duration_months,region,terms_url,notes,verification_status'
    ).eq('is_visible', true),

    supabase.from('product_compatibility').select(
      'product_id,compatibility_type,compatibility_value,notes,display_order,verification_status'
    ).eq('is_visible', true).order('display_order'),

    supabase.from('product_highlights').select(
      'product_id,highlight_text,icon_name,display_order,verification_status'
    ).eq('is_visible', true).order('display_order'),
  ]);

  // Apply per-product filter after the fact for single-product requests.
  // TODO: Switch to scoped queries via .eq('product_id', productId) when
  // a SQL VIEW or RPC is available for pagination.

  const safe = <T>(r: PromiseSettledResult<{ data: T[] | null; error: unknown }>): T[] =>
    r.status === 'fulfilled' && !r.value.error ? ((r.value.data as T[]) ?? []) : [];

  const productRows = safe<ProductRow>(pr);
  const filtered = productId
    ? productRows.filter(r => r.id === productId)
    : productRows;

  const allChildSafe = <T>(r: PromiseSettledResult<{ data: T[] | null; error: unknown }>): T[] =>
    r.status === 'fulfilled' && !r.value.error ? ((r.value.data as T[]) ?? []) : [];

  const scopeChild = <T extends { product_id: string }>(rows: T[]): T[] =>
    productId ? rows.filter(r => r.product_id === productId) : rows;

  return {
    productRows: filtered,
    brandRows:    safe<BrandRow>(br),
    categoryRows: safe<CategoryRow>(cr),
    priceRows:    scopeChild(allChildSafe<PriceRow>(prr)),
    imageRows:    scopeChild(allChildSafe<ImageRow>(ir)),
    specRows:     scopeChild(allChildSafe<SpecRow>(sr)),
    featureRows:  scopeChild(allChildSafe<FeatureRow>(fr)),
    boxRows:      scopeChild(allChildSafe<BoxContentRow>(bxr)),
    warrantRows:  scopeChild(allChildSafe<WarrantyRow>(wr)),
    compatRows:   scopeChild(allChildSafe<CompatRow>(coR)),
    hlRows:       scopeChild(allChildSafe<HighlightRow>(hlR)),
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Return all visible products with fully assembled DTOs.
 */
export async function getProducts(): Promise<RepositoryResult<ProductDTO[]>> {
  try {
    const d = await fetchAllPimData();

    const maps: AssemblyMaps = {
      brandMap:      toBrandMap(d.brandRows),
      categoryMap:   toCategoryMap(d.categoryRows),
      priceMap:      toPriceMap(d.priceRows),
      imageMap:      toImageMap(d.imageRows),
      specMap:       toSpecMap(d.specRows),
      featureMap:    toFeatureMap(d.featureRows),
      boxContentMap: toBoxContentMap(d.boxRows),
      warrantyMap:   toWarrantyMap(d.warrantRows),
      compatMap:     toCompatMap(d.compatRows),
      highlightMap:  toHighlightMap(d.hlRows),
    };

    const dtos = d.productRows.map(row => assembleProductDTO(row, maps));
    console.log(`[ProductRepository] getProducts: ${dtos.length} products assembled`);
    return ok(dtos);
  } catch (err) {
    return fail(makeError('products', 'SELECT', 'getProducts failed', err));
  }
}

/**
 * Return one product by ID with a fully assembled DTO.
 * Returns { data: null, error: null } when the product does not exist.
 */
export async function getProduct(id: string): Promise<RepositoryResult<ProductDTO | null>> {
  if (!id) return ok(null);
  try {
    const d = await fetchAllPimData(id);
    if (d.productRows.length === 0) return ok(null);

    const maps: AssemblyMaps = {
      brandMap:      toBrandMap(d.brandRows),
      categoryMap:   toCategoryMap(d.categoryRows),
      priceMap:      toPriceMap(d.priceRows),
      imageMap:      toImageMap(d.imageRows),
      specMap:       toSpecMap(d.specRows),
      featureMap:    toFeatureMap(d.featureRows),
      boxContentMap: toBoxContentMap(d.boxRows),
      warrantyMap:   toWarrantyMap(d.warrantRows),
      compatMap:     toCompatMap(d.compatRows),
      highlightMap:  toHighlightMap(d.hlRows),
    };

    return ok(assembleProductDTO(d.productRows[0], maps));
  } catch (err) {
    return fail(makeError('products', 'SELECT', `getProduct(${id}) failed`, err));
  }
}

/**
 * Create a product and all its child records.
 *
 * TODO: Replace sequential writes with an atomic Edge Function
 * transaction when one is available. Current implementation writes
 * sequentially and attempts cleanup on partial failure, but is not
 * fully atomic.
 */
export async function createProduct(input: CreateProductInput): Promise<RepositoryResult<ProductDTO>> {
  // ── Step 1: Insert product identity row ─────────────────────────────────
  const { data: productData, error: productError } = await supabase
    .from('products')
    .insert({
      name:        input.name,
      description: input.description,
      brand_id:    input.brandId    ?? null,
      category_id: input.categoryId ?? null,
      slug:        input.slug       ?? null,
      stock:       input.stock      ?? 0,
      available:   input.available  ?? true,
      status:      input.status     ?? 'draft',
    })
    .select('id')
    .single();

  if (productError || !productData) {
    return fail(makeError('products', 'INSERT', 'Failed to create product row', productError));
  }

  const productId: string = productData.id;

  // ── Step 2: Insert price ─────────────────────────────────────────────────
  const { error: priceError } = await supabase.from('product_prices').insert({
    product_id:    productId,
    selling_price: input.price,
    sale_price:    input.salePrice ?? null,
    currency_code: input.currency  ?? 'USD',
  });

  if (priceError) {
    // Cleanup: delete the product row so we don't leave orphans
    await supabase.from('products').delete().eq('id', productId);
    return fail(makeError('product_prices', 'INSERT', 'Failed to create price; product rolled back', priceError));
  }

  // ── Steps 3–9: Insert optional child records ─────────────────────────────
  // Each step is skipped when input array is empty or absent.
  // A failure at this stage logs but does NOT roll back — the product and
  // price are already committed and the admin can add child data manually.
  // TODO: Wrap in Edge Function transaction for true atomicity.

  if (input.images?.length) {
    const { error: e } = await supabase.from('product_images').insert(
      input.images.map((img, i) => ({
        product_id:    productId,
        image_url:     img.imageUrl,
        is_primary:    img.isPrimary ?? i === 0,
        display_order: img.displayOrder ?? i,
        image_type:    img.imageType ?? null,
      }))
    );
    if (e) makeError('product_images', 'INSERT', 'Partial: images insert failed', e);
  }

  if (input.specs?.length) {
    const { error: e } = await supabase.from('product_specs').insert(
      input.specs.map((s, i) => ({
        product_id:    productId,
        spec_key:      s.key,
        spec_value:    s.value,
        unit:          s.unit          ?? null,
        spec_group:    s.group         ?? 'General',
        display_order: s.displayOrder  ?? i,
      }))
    );
    if (e) makeError('product_specs', 'INSERT', 'Partial: specs insert failed', e);
  }

  if (input.features?.length) {
    const { error: e } = await supabase.from('product_features').insert(
      input.features.map((f, i) => ({
        product_id:       productId,
        feature_text:     f.text,
        feature_category: f.category     ?? null,
        feature_priority: f.priority     ?? i,
        display_order:    f.displayOrder ?? i,
      }))
    );
    if (e) makeError('product_features', 'INSERT', 'Partial: features insert failed', e);
  }

  if (input.boxContents?.length) {
    const { error: e } = await supabase.from('product_box_contents').insert(
      input.boxContents.map((b, i) => ({
        product_id:    productId,
        item_name:     b.itemName,
        quantity:      b.quantity      ?? 1,
        unit:          b.unit          ?? null,
        notes:         b.notes         ?? null,
        display_order: b.displayOrder  ?? i,
      }))
    );
    if (e) makeError('product_box_contents', 'INSERT', 'Partial: box contents insert failed', e);
  }

  if (input.warranties?.length) {
    const { error: e } = await supabase.from('product_warranties').insert(
      input.warranties.map(w => ({
        product_id:      productId,
        provider:        w.provider,
        warranty_type:   w.warrantyType,
        duration_months: w.durationMonths,
        region:          w.region     ?? null,
        terms_url:       w.termsUrl   ?? null,
        notes:           w.notes      ?? null,
      }))
    );
    if (e) makeError('product_warranties', 'INSERT', 'Partial: warranties insert failed', e);
  }

  if (input.compatibility?.length) {
    const { error: e } = await supabase.from('product_compatibility').insert(
      input.compatibility.map((c, i) => ({
        product_id:          productId,
        compatibility_type:  c.compatibilityType,
        compatibility_value: c.compatibilityValue,
        notes:               c.notes         ?? null,
        display_order:       c.displayOrder  ?? i,
      }))
    );
    if (e) makeError('product_compatibility', 'INSERT', 'Partial: compatibility insert failed', e);
  }

  if (input.highlights?.length) {
    const { error: e } = await supabase.from('product_highlights').insert(
      input.highlights.map((h, i) => ({
        product_id:    productId,
        highlight_text: h.text,
        icon_name:     h.iconName      ?? null,
        display_order: h.displayOrder  ?? i,
      }))
    );
    if (e) makeError('product_highlights', 'INSERT', 'Partial: highlights insert failed', e);
  }

  // ── Fetch and return the assembled DTO ───────────────────────────────────
  return getProduct(productId) as Promise<RepositoryResult<ProductDTO>>;
}

/**
 * Update a product. Only the tables affected by the provided fields are touched.
 * Child arrays (specs, features, images, etc.) replace the existing rows for
 * that product when supplied; omitting a field leaves it unchanged.
 */
export async function updateProduct(
  id: string,
  input: UpdateProductInput,
): Promise<RepositoryResult<ProductDTO>> {
  // ── Identity fields → products ───────────────────────────────────────────
  const identityPatch: Record<string, unknown> = {};
  if (input.name        !== undefined) identityPatch.name        = input.name;
  if (input.description !== undefined) identityPatch.description = input.description;
  if (input.brandId     !== undefined) identityPatch.brand_id    = input.brandId;
  if (input.categoryId  !== undefined) identityPatch.category_id = input.categoryId;
  if (input.slug        !== undefined) identityPatch.slug        = input.slug;
  if (input.stock       !== undefined) identityPatch.stock       = input.stock;
  if (input.available   !== undefined) identityPatch.available   = input.available;
  if (input.status      !== undefined) identityPatch.status      = input.status;

  if (Object.keys(identityPatch).length > 0) {
    const { error } = await supabase.from('products').update(identityPatch).eq('id', id);
    if (error) return fail(makeError('products', 'UPDATE', 'Failed to update product identity', error));
  }

  // ── Price → product_prices ───────────────────────────────────────────────
  if (input.price !== undefined || input.salePrice !== undefined || input.currency !== undefined) {
    const pricePatch: Record<string, unknown> = {};
    if (input.price     !== undefined) pricePatch.selling_price = input.price;
    if (input.salePrice !== undefined) pricePatch.sale_price    = input.salePrice;
    if (input.currency  !== undefined) pricePatch.currency_code = input.currency;

    const { error } = await supabase.from('product_prices').update(pricePatch).eq('product_id', id);
    if (error) return fail(makeError('product_prices', 'UPDATE', 'Failed to update price', error));
  }

  // ── Replacement strategy for child arrays ────────────────────────────────
  // When an array field is supplied, delete all existing rows for this product
  // and insert the new set. This keeps writes simple and avoids partial merges.
  // TODO: Consider UPSERT strategy once UI supports partial spec edits.

  if (input.specs !== undefined) {
    await supabase.from('product_specs').delete().eq('product_id', id);
    if (input.specs.length > 0) {
      await supabase.from('product_specs').insert(
        input.specs.map((s, i) => ({
          product_id:    id,
          spec_key:      s.key,
          spec_value:    s.value,
          unit:          s.unit         ?? null,
          spec_group:    s.group        ?? 'General',
          display_order: s.displayOrder ?? i,
        }))
      );
    }
  }

  if (input.features !== undefined) {
    await supabase.from('product_features').delete().eq('product_id', id);
    if (input.features.length > 0) {
      await supabase.from('product_features').insert(
        input.features.map((f, i) => ({
          product_id:       id,
          feature_text:     f.text,
          feature_category: f.category     ?? null,
          feature_priority: f.priority     ?? i,
          display_order:    f.displayOrder ?? i,
        }))
      );
    }
  }

  if (input.images !== undefined) {
    await supabase.from('product_images').delete().eq('product_id', id);
    if (input.images.length > 0) {
      await supabase.from('product_images').insert(
        input.images.map((img, i) => ({
          product_id:    id,
          image_url:     img.imageUrl,
          is_primary:    img.isPrimary ?? i === 0,
          display_order: img.displayOrder ?? i,
          image_type:    img.imageType ?? null,
        }))
      );
    }
  }

  if (input.boxContents !== undefined) {
    await supabase.from('product_box_contents').delete().eq('product_id', id);
    if (input.boxContents.length > 0) {
      await supabase.from('product_box_contents').insert(
        input.boxContents.map((b, i) => ({
          product_id:    id,
          item_name:     b.itemName,
          quantity:      b.quantity     ?? 1,
          unit:          b.unit         ?? null,
          notes:         b.notes        ?? null,
          display_order: b.displayOrder ?? i,
        }))
      );
    }
  }

  if (input.warranties !== undefined) {
    await supabase.from('product_warranties').delete().eq('product_id', id);
    if (input.warranties.length > 0) {
      await supabase.from('product_warranties').insert(
        input.warranties.map(w => ({
          product_id:      id,
          provider:        w.provider,
          warranty_type:   w.warrantyType,
          duration_months: w.durationMonths,
          region:          w.region   ?? null,
          terms_url:       w.termsUrl ?? null,
          notes:           w.notes    ?? null,
        }))
      );
    }
  }

  if (input.compatibility !== undefined) {
    await supabase.from('product_compatibility').delete().eq('product_id', id);
    if (input.compatibility.length > 0) {
      await supabase.from('product_compatibility').insert(
        input.compatibility.map((c, i) => ({
          product_id:          id,
          compatibility_type:  c.compatibilityType,
          compatibility_value: c.compatibilityValue,
          notes:               c.notes         ?? null,
          display_order:       c.displayOrder  ?? i,
        }))
      );
    }
  }

  if (input.highlights !== undefined) {
    await supabase.from('product_highlights').delete().eq('product_id', id);
    if (input.highlights.length > 0) {
      await supabase.from('product_highlights').insert(
        input.highlights.map((h, i) => ({
          product_id:     id,
          highlight_text: h.text,
          icon_name:      h.iconName     ?? null,
          display_order:  h.displayOrder ?? i,
        }))
      );
    }
  }

  return getProduct(id) as Promise<RepositoryResult<ProductDTO>>;
}

/**
 * Delete a product. ON DELETE CASCADE removes all child PIM rows.
 */
export async function deleteProduct(id: string): Promise<RepositoryResult<void>> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) return fail(makeError('products', 'DELETE', `deleteProduct(${id}) failed`, error));
  return ok(undefined);
}

/**
 * Set status = 'published' and available = true.
 */
export async function publishProduct(id: string): Promise<RepositoryResult<ProductDTO>> {
  const { error } = await supabase
    .from('products')
    .update({ status: 'published', available: true })
    .eq('id', id);
  if (error) return fail(makeError('products', 'UPDATE', `publishProduct(${id}) failed`, error));
  return getProduct(id) as Promise<RepositoryResult<ProductDTO>>;
}

/**
 * Set status = 'archived' and available = false.
 */
export async function archiveProduct(id: string): Promise<RepositoryResult<ProductDTO>> {
  const { error } = await supabase
    .from('products')
    .update({ status: 'archived', available: false })
    .eq('id', id);
  if (error) return fail(makeError('products', 'UPDATE', `archiveProduct(${id}) failed`, error));
  return getProduct(id) as Promise<RepositoryResult<ProductDTO>>;
}

/**
 * Create an exact copy of a product with all child records.
 * The clone is created in 'draft' status, available = false.
 * Name is suffixed with " (Copy)".
 */
export async function cloneProduct(id: string): Promise<RepositoryResult<ProductDTO>> {
  const sourceResult = await getProduct(id);
  if (sourceResult.error) return sourceResult as RepositoryResult<ProductDTO>;
  if (!sourceResult.data) return fail(makeError('products', 'SELECT', `cloneProduct: source ${id} not found`));

  const src = sourceResult.data;

  return createProduct({
    name:        `${src.name} (Copy)`,
    description: src.description,
    brandId:     src.brandId,
    categoryId:  src.categoryId,
    stock:       0,
    available:   false,
    status:      'draft',
    price:       src.price,
    salePrice:   src.salePrice,
    currency:    src.currency,
    images:      src.images.map(i => ({ imageUrl: i.imageUrl, isPrimary: i.isPrimary, displayOrder: i.displayOrder, imageType: i.imageType })),
    specs:       src.specsList.map(s => ({ key: s.key, value: s.value, unit: s.unit, group: s.group, displayOrder: s.displayOrder })),
    features:    src.features.map(f => ({ text: f.text, category: f.category, priority: f.priority, displayOrder: f.displayOrder })),
    boxContents: src.boxContents.map(b => ({ itemName: b.itemName, quantity: b.quantity, unit: b.unit, notes: b.notes, displayOrder: b.displayOrder })),
    warranties:  src.warranties.map(w => ({ provider: w.provider, warrantyType: w.warrantyType, durationMonths: w.durationMonths, region: w.region, termsUrl: w.termsUrl, notes: w.notes })),
    compatibility: src.compatibility.map(c => ({ compatibilityType: c.compatibilityType, compatibilityValue: c.compatibilityValue, notes: c.notes, displayOrder: c.displayOrder })),
    highlights:  src.highlights.map(h => ({ text: h.text, iconName: h.iconName, displayOrder: h.displayOrder })),
  });
}

// Alias per spec
export const duplicateProduct = cloneProduct;
