/**
 * homeRepository — Data access layer for the Customer Home Page.
 *
 * Architecture:
 *   HomePage → homeRepository → Supabase
 *
 * Never query Supabase directly inside React components.
 *
 * Column availability (confirmed live):
 *   - products.is_featured   — EXISTS. getFeaturedProducts filters on this.
 *   - products.total_sales   — EXISTS. getBestSellers orders by this.
 *   - recently_viewed, product_recommendations, collections, homepage_sections,
 *     homepage_banners, featured_collections: tables exist but are currently empty.
 *     All sections return empty arrays and show proper empty states.
 */

import { supabase } from '../lib/supabase';
import type { RepositoryResult, RepositoryError } from '../app/repositories/productRepository';

export type { RepositoryResult, RepositoryError };

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface HomeFeaturedProduct {
  id:          string;
  name:        string;
  description: string;
  imageUrl:    string;
  category:    string;
  price:       number;
  brand:       string | null;
}

export interface HomeBrand {
  id:          string;
  name:        string;
  slug:        string;
  logoUrl:     string | null;
  description: string | null;
}

export interface HomeCategory {
  id:          string;
  name:        string;
  slug:        string;
  description: string | null;
}

export interface HomeRecentlyViewed {
  productId:   string;
  name:        string;
  imageUrl:    string;
  price:       number;
  viewedAt:    string;
}

export interface HomeRecommendation {
  productId:   string;
  name:        string;
  imageUrl:    string;
  price:       number;
  score:       number;
}

export interface HomeCollection {
  id:          string;
  name:        string;
  slug:        string;
  imageUrl:    string | null;
  description: string | null;
}

export interface HomeBanner {
  id:          string;
  title:       string | null;
  subtitle:    string | null;
  imageUrl:    string | null;
  ctaText:     string | null;
  ctaUrl:      string | null;
  displayOrder: number;
}

export interface HomeData {
  featuredProducts:    HomeFeaturedProduct[];
  brands:              HomeBrand[];
  categories:          HomeCategory[];
  newArrivals:         HomeFeaturedProduct[];
  bestSellers:         HomeFeaturedProduct[];
  recentlyViewed:      HomeRecentlyViewed[];
  recommendations:     HomeRecommendation[];
  collections:         HomeCollection[];
  banners:             HomeBanner[];
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function makeError(table: string, operation: string, message: string, details?: unknown): RepositoryError {
  const err: RepositoryError = { message, code: `home.${table}.${operation}`, table, operation, details };
  console.error(`[homeRepository] ${err.code}: ${message}`, details ?? '');
  return err;
}

function ok<T>(data: T): RepositoryResult<T> { return { data, error: null }; }
function fail<T = never>(err: RepositoryError): RepositoryResult<T> { return { data: null, error: err }; }

/** Map raw product + image + price rows into HomeFeaturedProduct */
function mapToFeaturedProduct(
  row: any,
  primaryImageUrl: string | null,
  sellingPrice: number | null,
): HomeFeaturedProduct {
  return {
    id:          row.id,
    name:        row.name,
    description: row.description ?? '',
    imageUrl:    primaryImageUrl ?? row.image_url ?? '',
    category:    row.category    ?? '',
    price:       sellingPrice    ?? row.price ?? 0,
    brand:       row.brand       ?? null,
  };
}

// ─── getFeaturedProducts ──────────────────────────────────────────────────────

export async function getFeaturedProducts(limit = 3): Promise<RepositoryResult<HomeFeaturedProduct[]>> {
  const [productsRes, imagesRes, pricesRes] = await Promise.allSettled([
    supabase
      .from('products')
      .select('id, name, description, image_url, category, brand, price, rating, created_at')
      .eq('available', true)
      .eq('status', 'approved')
      .eq('is_featured', true)
      .order('created_at', { ascending: false })
      .limit(limit),

    supabase
      .from('product_images')
      .select('product_id, image_url, is_primary, display_order')
      .eq('is_visible', true),

    supabase
      .from('product_prices')
      .select('product_id, selling_price'),
  ]);

  if (productsRes.status === 'rejected' || productsRes.value.error) {
    return fail(makeError('products', 'SELECT', 'Failed to fetch featured products',
      productsRes.status === 'rejected' ? productsRes.reason : productsRes.value.error));
  }

  const rows     = productsRes.value.data ?? [];
  const images   = imagesRes.status   === 'fulfilled' ? (imagesRes.value.data   ?? []) : [];
  const prices   = pricesRes.status   === 'fulfilled' ? (pricesRes.value.data   ?? []) : [];

  // Build primary image map
  const imageMap = new Map<string, string>();
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });
  for (const img of sortedImages) {
    if (img.product_id && img.image_url && !imageMap.has(img.product_id)) {
      imageMap.set(img.product_id, img.image_url);
    }
  }

  // Build price map
  const priceMap = new Map<string, number>();
  for (const p of prices) {
    if (p.product_id && p.selling_price != null) priceMap.set(p.product_id, Number(p.selling_price));
  }

  return ok(rows.map(row =>
    mapToFeaturedProduct(row, imageMap.get(row.id) ?? null, priceMap.get(row.id) ?? null)
  ));
}

// ─── getNewArrivals ───────────────────────────────────────────────────────────

export async function getNewArrivals(limit = 6): Promise<RepositoryResult<HomeFeaturedProduct[]>> {
  const [productsRes, imagesRes, pricesRes] = await Promise.allSettled([
    supabase
      .from('products')
      .select('id, name, description, image_url, category, brand, price, created_at')
      .eq('available', true)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(limit),

    supabase.from('product_images').select('product_id, image_url, is_primary, display_order').eq('is_visible', true),
    supabase.from('product_prices').select('product_id, selling_price'),
  ]);

  if (productsRes.status === 'rejected' || productsRes.value.error) {
    return fail(makeError('products', 'SELECT', 'Failed to fetch new arrivals',
      productsRes.status === 'rejected' ? productsRes.reason : productsRes.value.error));
  }

  const rows   = productsRes.value.data ?? [];
  const images = imagesRes.status  === 'fulfilled' ? (imagesRes.value.data  ?? []) : [];
  const prices = pricesRes.status  === 'fulfilled' ? (pricesRes.value.data  ?? []) : [];

  const imageMap = new Map<string, string>();
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });
  for (const img of sortedImages) {
    if (img.product_id && img.image_url && !imageMap.has(img.product_id)) imageMap.set(img.product_id, img.image_url);
  }

  const priceMap = new Map<string, number>();
  for (const p of prices) {
    if (p.product_id && p.selling_price != null) priceMap.set(p.product_id, Number(p.selling_price));
  }

  return ok(rows.map(row => mapToFeaturedProduct(row, imageMap.get(row.id) ?? null, priceMap.get(row.id) ?? null)));
}

// ─── getBestSellers ───────────────────────────────────────────────────────────

export async function getBestSellers(limit = 6): Promise<RepositoryResult<HomeFeaturedProduct[]>> {
  const [productsRes, imagesRes, pricesRes] = await Promise.allSettled([
    supabase
      .from('products')
      .select('id, name, description, image_url, category, brand, price, rating, total_sales')
      .eq('available', true)
      .eq('status', 'approved')
      .order('total_sales', { ascending: false })
      .limit(limit),

    supabase.from('product_images').select('product_id, image_url, is_primary, display_order').eq('is_visible', true),
    supabase.from('product_prices').select('product_id, selling_price'),
  ]);

  if (productsRes.status === 'rejected' || productsRes.value.error) {
    return fail(makeError('products', 'SELECT', 'Failed to fetch best sellers',
      productsRes.status === 'rejected' ? productsRes.reason : productsRes.value.error));
  }

  const rows   = productsRes.value.data ?? [];
  const images = imagesRes.status === 'fulfilled' ? (imagesRes.value.data ?? []) : [];
  const prices = pricesRes.status === 'fulfilled' ? (pricesRes.value.data ?? []) : [];

  const imageMap = new Map<string, string>();
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });
  for (const img of sortedImages) {
    if (img.product_id && img.image_url && !imageMap.has(img.product_id)) imageMap.set(img.product_id, img.image_url);
  }

  const priceMap = new Map<string, number>();
  for (const p of prices) {
    if (p.product_id && p.selling_price != null) priceMap.set(p.product_id, Number(p.selling_price));
  }

  return ok(rows.map(row => mapToFeaturedProduct(row, imageMap.get(row.id) ?? null, priceMap.get(row.id) ?? null)));
}

// ─── getBrands ────────────────────────────────────────────────────────────────

export async function getBrands(limit = 20): Promise<RepositoryResult<HomeBrand[]>> {
  const { data, error } = await supabase
    .from('brands')
    .select('id, name, slug, logo_url, description')
    .eq('is_active', true)
    .is('deleted_at', null)
    .order('display_order', { ascending: true })
    .limit(limit);

  if (error) return fail(makeError('brands', 'SELECT', 'Failed to fetch brands', error));

  return ok((data ?? []).map(row => ({
    id:          row.id,
    name:        row.name,
    slug:        row.slug,
    logoUrl:     row.logo_url  ?? null,
    description: row.description ?? null,
  })));
}

// ─── getCategories ────────────────────────────────────────────────────────────

export async function getCategories(): Promise<RepositoryResult<HomeCategory[]>> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description')
    .eq('is_active', true)
    .is('parent_id', null)                 // top-level only
    .order('name', { ascending: true });

  if (error) return fail(makeError('categories', 'SELECT', 'Failed to fetch categories', error));

  return ok((data ?? []).map(row => ({
    id:          row.id,
    name:        row.name,
    slug:        row.slug,
    description: row.description ?? null,
  })));
}

// ─── getRecentlyViewed ────────────────────────────────────────────────────────

export async function getRecentlyViewed(userId: string, limit = 6): Promise<RepositoryResult<HomeRecentlyViewed[]>> {
  const { data, error } = await supabase
    .from('recently_viewed')
    .select('product_id, viewed_at, products(name, image_url, price)')
    .eq('user_id', userId)
    .order('viewed_at', { ascending: false })
    .limit(limit);

  if (error) return fail(makeError('recently_viewed', 'SELECT', 'Failed to fetch recently viewed', error));

  const rows: HomeRecentlyViewed[] = (data ?? []).map((row: any) => ({
    productId: row.product_id,
    name:      row.products?.name      ?? '',
    imageUrl:  row.products?.image_url ?? '',
    price:     row.products?.price     ?? 0,
    viewedAt:  row.viewed_at,
  }));

  return ok(rows);
}

// ─── getRecommendations ───────────────────────────────────────────────────────

export async function getRecommendations(userId: string, limit = 6): Promise<RepositoryResult<HomeRecommendation[]>> {
  const { data, error } = await supabase
    .from('product_recommendations')
    .select('product_id, score, products(name, image_url, price)')
    .eq('user_id', userId)
    .order('score', { ascending: false })
    .limit(limit);

  if (error) return fail(makeError('product_recommendations', 'SELECT', 'Failed to fetch recommendations', error));

  const rows: HomeRecommendation[] = (data ?? []).map((row: any) => ({
    productId: row.product_id,
    name:      row.products?.name      ?? '',
    imageUrl:  row.products?.image_url ?? '',
    price:     row.products?.price     ?? 0,
    score:     row.score               ?? 0,
  }));

  return ok(rows);
}

// ─── getCollections ───────────────────────────────────────────────────────────

export async function getCollections(limit = 6): Promise<RepositoryResult<HomeCollection[]>> {
  const { data, error } = await supabase
    .from('collections')
    .select('id, name, slug, image_url, description')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return fail(makeError('collections', 'SELECT', 'Failed to fetch collections', error));

  return ok((data ?? []).map(row => ({
    id:          row.id,
    name:        row.name,
    slug:        row.slug,
    imageUrl:    row.image_url   ?? null,
    description: row.description ?? null,
  })));
}

// ─── getHomeBanners ───────────────────────────────────────────────────────────

export async function getHomeBanners(): Promise<RepositoryResult<HomeBanner[]>> {
  const { data, error } = await supabase
    .from('homepage_banners')
    .select('id, title, subtitle, image_url, cta_text, cta_url, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) return fail(makeError('homepage_banners', 'SELECT', 'Failed to fetch banners', error));

  return ok((data ?? []).map(row => ({
    id:           row.id,
    title:        row.title        ?? null,
    subtitle:     row.subtitle     ?? null,
    imageUrl:     row.image_url    ?? null,
    ctaText:      row.cta_text     ?? null,
    ctaUrl:       row.cta_url      ?? null,
    displayOrder: row.display_order ?? 0,
  })));
}

// ─── getHomeData (aggregate) ──────────────────────────────────────────────────

export async function getHomeData(userId?: string): Promise<RepositoryResult<HomeData>> {
  const [
    featuredRes,
    brandsRes,
    categoriesRes,
    newArrivalsRes,
    bestSellersRes,
    collectionsRes,
    bannersRes,
    recentlyViewedRes,
    recommendationsRes,
  ] = await Promise.all([
    getFeaturedProducts(3),
    getBrands(20),
    getCategories(),
    getNewArrivals(6),
    getBestSellers(6),
    getCollections(6),
    getHomeBanners(),
    userId ? getRecentlyViewed(userId, 6) : Promise.resolve(ok<HomeRecentlyViewed[]>([])),
    userId ? getRecommendations(userId, 6) : Promise.resolve(ok<HomeRecommendation[]>([])),
  ]);

  if (featuredRes.error) return fail(featuredRes.error);

  return ok({
    featuredProducts: featuredRes.data    ?? [],
    brands:           brandsRes.data      ?? [],
    categories:       categoriesRes.data  ?? [],
    newArrivals:      newArrivalsRes.data ?? [],
    bestSellers:      bestSellersRes.data ?? [],
    recentlyViewed:   recentlyViewedRes.data ?? [],
    recommendations:  recommendationsRes.data ?? [],
    collections:      collectionsRes.data ?? [],
    banners:          bannersRes.data     ?? [],
  });
}
