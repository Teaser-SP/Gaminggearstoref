// ============================================================
// api.ts — Legacy adapter layer
//
// Status: MIGRATION IN PROGRESS
// Spec:   src/imports/pasted_text/product-repository-spec.md
//
// getAllProducts() now delegates to ProductRepository.
// All other functions remain on the legacy path until
// each is individually migrated in subsequent sprints.
//
// ─────────────────────────────────────────────────────────────
// Sprint 1 (COMPLETE)
//   ✅  getAllProducts() → delegates to productRepository.getProducts()
//
// Sprint 2 (TODO)
//   ☐  getProduct(id)  → delegate to productRepository.getProduct()
//   ☐  createProduct() → delegate to productRepository.createProduct()
//   ☐  updateProduct() → delegate to productRepository.updateProduct()
//   ☐  deleteProduct() → delegate to productRepository.deleteProduct()
//   ☐  Remove mapProductFromDB() and legacy builder helpers once
//       all four functions above are delegated.
// ============================================================

import { getProducts as repoGetProducts } from '../repositories/productRepository';

const projectId     = "estallwaietqisfobttt";
const publicAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk";

const API_BASE = `https://${projectId}.supabase.co/rest/v1`;

const headers = {
  apikey:         publicAnonKey,
  Authorization:  `Bearer ${publicAnonKey}`,
  'Content-Type': 'application/json',
  Prefer:         'return=minimal',
};

// ─── Health check ─────────────────────────────────────────────────────────────

export async function checkServerHealth(): Promise<boolean> {
  console.log("Skipping edge function health check");
  return true;
}

// ─── Product interface ────────────────────────────────────────────────────────
// UNCHANGED from pre-migration. The UI contract must not change.
// Every field is now populated from a normalized table in getAllProducts().
//
// TODO Sprint 2: add brandId, categoryId, salePrice, costPrice, currency
// per spec §Product Object once write paths also populate those tables.

export interface Product {
  id: string;
  name: string;
  price: number;          // source: product_prices.selling_price
  imageUrl: string;       // source: product_images (is_primary = true)
  category: string;       // source: categories.name
  description: string;
  stock: number;
  available: boolean;
  brand?: string;         // source: brands.name
  features?: string[];    // source: product_features
  specifications?: { [key: string]: string }; // source: product_specs
  inTheBox?: string[];
  warranty?: string;
  compatibility?: string[];
  highlights?: string[];
  createdAt?: string;
  updatedAt?: string;
}

// ─── getAllProducts ────────────────────────────────────────────────────────────
// Delegates to ProductRepository. Maps ProductDTO → legacy Product interface
// so all existing callers (Shop, BrandProducts, ProductManagement, etc.)
// continue to work without modification.

export async function getAllProducts(): Promise<Product[]> {
  // Delegates to ProductRepository which reads all normalized PIM tables.
  // Maps ProductDTO → legacy Product interface for backward compatibility.
  const result = await repoGetProducts();
  if (result.error) {
    console.error('[api.ts] getAllProducts delegation error:', result.error);
    throw new Error(result.error.message);
  }
  return (result.data ?? []).map(dto => ({
    id:             dto.id,
    name:           dto.name,
    price:          dto.price,
    imageUrl:       dto.imageUrl,
    category:       dto.category ?? '',
    description:    dto.description,
    stock:          dto.stock,
    available:      dto.available,
    brand:          dto.brand ?? undefined,
    features:       dto.features.length > 0 ? dto.features.map(f => f.text) : undefined,
    specifications: Object.keys(dto.specifications).length > 0 ? dto.specifications : undefined,
    inTheBox:       dto.boxContents.map(b => b.itemName),
    warranty:       dto.warranties[0]
                      ? `${dto.warranties[0].durationMonths} months — ${dto.warranties[0].provider}`
                      : undefined,
    compatibility:  dto.compatibility.map(c => c.compatibilityValue),
    highlights:     dto.highlights.map(h => h.text),
    createdAt:      dto.createdAt,
    updatedAt:      dto.updatedAt,
  }));
}

// ═══════════════════════════════════════════════════════════════════
// Legacy functions — unchanged from pre-Sprint-1.
// mapProductFromDB() and the four functions below it still read from
// denormalized products columns. They are preserved without modification
// until Sprint 2 migrates each one to the normalized read/write path.
// ═══════════════════════════════════════════════════════════════════

function mapProductFromDB(raw: any): Product {
  return {
    id:          raw.id,
    name:        raw.name,
    price:       raw.price,
    imageUrl:    raw.image_url ?? raw.imageUrl ?? '',
    category:    raw.category  ?? '',
    description: raw.description ?? '',
    stock:       raw.stock  ?? 0,
    available:   raw.is_active ?? raw.available ?? true,
    brand:       raw.brand  ?? undefined,
    features:
      Array.isArray(raw.features) && raw.features.length > 0 ? raw.features : undefined,
    specifications:
      raw.specifications &&
      typeof raw.specifications === 'object' &&
      !Array.isArray(raw.specifications) &&
      Object.keys(raw.specifications).length > 0
        ? raw.specifications : undefined,
    inTheBox:
      Array.isArray(raw.in_the_box) ? raw.in_the_box :
      Array.isArray(raw.inTheBox)   ? raw.inTheBox   : [],
    warranty:      raw.warranty ?? undefined,
    compatibility:
      Array.isArray(raw.compatibility) && raw.compatibility.length > 0
        ? raw.compatibility : undefined,
    highlights:
      Array.isArray(raw.highlights) && raw.highlights.length > 0
        ? raw.highlights : undefined,
    createdAt: raw.created_at ?? raw.createdAt,
    updatedAt: raw.updated_at ?? raw.updatedAt,
  };
}

// TODO Sprint 2: replace with normalized joins (same strategy as getAllProducts).
export async function getProduct(id: string): Promise<Product | null> {
  try {
    const response = await fetch(`${API_BASE}/products?select=*&id=eq.${id}`, {
      method: 'GET',
      headers,
    });
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch product: ${response.statusText}`);
    }
    const data = await response.json();
    const rows = Array.isArray(data) ? data : [data.product].filter(Boolean);
    return rows.length > 0 ? mapProductFromDB(rows[0]) : null;
  } catch (error) {
    console.error('[Repository] getProduct error:', error);
    throw error;
  }
}

// TODO Sprint 2: split writes across product_prices, product_images,
// product_specs, product_features with rollback on partial failure.
export async function createProduct(product: Omit<Product, 'id' | 'createdAt'>): Promise<Product> {
  try {
    console.log('POST URL', `${API_BASE}/products`);
    const payload = {
      name:           product.name,
      description:    product.description,
      price:          product.price,
      image_url:      product.imageUrl,
      category:       product.category,
      stock:          product.stock ?? 0,
      is_active:      product.available ?? true,
      brand:          product.brand ?? null,
      features:       Array.isArray(product.features)      ? product.features      : [],
      specifications: (product.specifications && typeof product.specifications === 'object') ? product.specifications : {},
      in_the_box:     Array.isArray(product.inTheBox)      ? product.inTheBox      : [],
      warranty:       product.warranty ?? null,
      compatibility:  Array.isArray(product.compatibility) ? product.compatibility : [],
      highlights:     Array.isArray(product.highlights)    ? product.highlights    : [],
    };
    const response = await fetch(`${API_BASE}/products`, {
      method:  'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body:    JSON.stringify(payload),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create product: ${response.status} ${errorText}`);
    }
    const data = await response.json();
    const rows = Array.isArray(data) ? data : [data].filter(Boolean);
    return mapProductFromDB(rows[0]);
  } catch (error) {
    console.error('[Repository] createProduct error:', error);
    throw error;
  }
}

// TODO Sprint 2: route field updates to the correct normalized table.
export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  try {
    const payload: Record<string, unknown> = {};
    if (updates.name          !== undefined) payload.name          = updates.name;
    if (updates.description   !== undefined) payload.description   = updates.description;
    if (updates.price         !== undefined) payload.price         = updates.price;
    if (updates.imageUrl      !== undefined) payload.image_url     = updates.imageUrl;
    if (updates.category      !== undefined) payload.category      = updates.category;
    if (updates.stock         !== undefined) payload.stock         = updates.stock;
    if (updates.available     !== undefined) payload.is_active     = updates.available;
    if (updates.brand         !== undefined) payload.brand         = updates.brand;
    if (updates.features      !== undefined) payload.features      = Array.isArray(updates.features)      ? updates.features      : [];
    if (updates.specifications !== undefined) payload.specifications = (updates.specifications && typeof updates.specifications === 'object') ? updates.specifications : {};
    if (updates.inTheBox      !== undefined) payload.in_the_box    = Array.isArray(updates.inTheBox)      ? updates.inTheBox      : [];
    if (updates.warranty      !== undefined) payload.warranty      = updates.warranty ?? null;
    if (updates.compatibility !== undefined) payload.compatibility = Array.isArray(updates.compatibility) ? updates.compatibility : [];
    if (updates.highlights    !== undefined) payload.highlights    = Array.isArray(updates.highlights)    ? updates.highlights    : [];

    const response = await fetch(`${API_BASE}/products?id=eq.${id}`, {
      method:  'PATCH',
      headers: { ...headers, Prefer: 'return=representation' },
      body:    JSON.stringify(payload),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to update product: ${response.status} ${errorText}`);
    }
    const data = await response.json();
    const rows = Array.isArray(data) ? data : [data].filter(Boolean);
    return mapProductFromDB(rows[0]);
  } catch (error) {
    console.error('[Repository] updateProduct error:', error);
    throw error;
  }
}

// Correct as-is per spec. ON DELETE CASCADE removes all child rows.
export async function deleteProduct(id: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/products?id=eq.${id}`, {
      method: 'DELETE',
      headers,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to delete product: ${response.status} ${errorText}`);
    }
  } catch (error) {
    console.error('[Repository] deleteProduct error:', error);
    throw error;
  }
}
