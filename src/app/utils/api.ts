// API utility for communicating with Supabase server
// Use absolute import from the project root
const projectId = "estallwaietqisfobttt";
const publicAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk";

// Supabase REST API base — used for all product table operations
const API_BASE = `https://${projectId}.supabase.co/rest/v1`;

// Edge Function base — no longer used

const headers = {
  apikey: publicAnonKey,
  Authorization: `Bearer ${publicAnonKey}`,
  'Content-Type': 'application/json',
  Prefer: 'return=minimal',
};

// Health check function
export async function checkServerHealth(): Promise<boolean> {
  console.log("Skipping edge function health check");
  return true;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  description: string;
  stock: number;
  available: boolean;   // frontend alias for DB column is_active
  brand?: string;
  features?: string[];
  specifications?: { [key: string]: string };
  inTheBox?: string[];
  warranty?: string;
  compatibility?: string[];
  highlights?: string[];
  createdAt?: string;
  updatedAt?: string;
}

// Map database field names back to frontend field names
function mapProductFromDB(raw: any): Product {
  return {
    id: raw.id,
    name: raw.name,
    price: raw.price,
    imageUrl: raw.image_url ?? raw.imageUrl ?? '',
    category: raw.category ?? '',
    description: raw.description ?? '',
    stock: raw.stock ?? 0,
    available: raw.is_active ?? raw.available ?? true,   // DB column is is_active
    brand: raw.brand ?? undefined,
    features:
      Array.isArray(raw.features) && raw.features.length > 0
        ? raw.features
        : undefined,
    specifications:
      raw.specifications &&
      typeof raw.specifications === 'object' &&
      !Array.isArray(raw.specifications) &&
      Object.keys(raw.specifications).length > 0
        ? raw.specifications
        : undefined,
    inTheBox: Array.isArray(raw.in_the_box) ? raw.in_the_box : (Array.isArray(raw.inTheBox) ? raw.inTheBox : []),
    warranty: raw.warranty ?? undefined,
    compatibility:
      Array.isArray(raw.compatibility) && raw.compatibility.length > 0
        ? raw.compatibility
        : undefined,
    highlights:
      Array.isArray(raw.highlights) && raw.highlights.length > 0
        ? raw.highlights
        : undefined,
    createdAt: raw.created_at ?? raw.createdAt,
    updatedAt: raw.updated_at ?? raw.updatedAt,
  };
}

// Get all products — joins product_specs and product_images
export async function getAllProducts(): Promise<Product[]> {
  try {
    const [productsRes, specsRes, imagesRes] = await Promise.all([
      fetch(`${API_BASE}/products?select=*`, { method: 'GET', headers }),
      fetch(`${API_BASE}/product_specs?select=*`, { method: 'GET', headers }),
      fetch(`${API_BASE}/product_images?select=*`, { method: 'GET', headers }),
    ]);

    if (!productsRes.ok) {
      const errorText = await productsRes.text();
      throw new Error(`Failed to fetch products: ${productsRes.status} ${errorText}`);
    }

    const rows: any[] = await productsRes.json().then(d => Array.isArray(d) ? d : (d.products || []));
    const specRows: any[] = specsRes.ok ? await specsRes.json() : [];
    const imageRows: any[] = imagesRes.ok ? await imagesRes.json() : [];

    console.log('Fetched products:', rows.length, '| specs:', specRows.length, '| images:', imageRows.length);

    // Group specs by product_id → { [product_id]: { [spec_key]: spec_value } }
    const specsMap = new Map<string, Record<string, string>>();
    for (const spec of specRows) {
      if (!spec.product_id || !spec.spec_key) continue;
      if (!specsMap.has(spec.product_id)) specsMap.set(spec.product_id, {});
      specsMap.get(spec.product_id)![spec.spec_key] = spec.spec_value;
    }

    // Group images by product_id — prefer is_primary, fall back to first
    const imagesMap = new Map<string, string>();
    for (const img of imageRows) {
      if (!img.product_id || !img.image_url) continue;
      if (img.is_primary || !imagesMap.has(img.product_id)) {
        imagesMap.set(img.product_id, img.image_url);
      }
    }

    const mappedProducts = rows.map(raw => {
      const product = mapProductFromDB(raw);

      // Override specifications from product_specs table if available
      const specsFromTable = specsMap.get(raw.id);
      if (specsFromTable && Object.keys(specsFromTable).length > 0) {
        product.specifications = specsFromTable;
      }

      // Override imageUrl from product_images table if available
      const imageFromTable = imagesMap.get(raw.id);
      if (imageFromTable) {
        product.imageUrl = imageFromTable;
      }

      return product;
    });

    if (mappedProducts.length > 0) {
      console.log('MAPPED PRODUCT', mappedProducts[0]);
    }

    return mappedProducts;
  } catch (error) {
    console.error('Error fetching products:', error);
    console.error('API_BASE:', API_BASE);
    throw error;
  }
}

// Get single product by ID
export async function getProduct(id: string): Promise<Product | null> {
  try {
    const response = await fetch(`${API_BASE}/products?select=*&id=eq.${id}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch product: ${response.statusText}`);
    }

    const data = await response.json();
    const rows = Array.isArray(data) ? data : [data.product].filter(Boolean);
    return rows.length > 0 ? mapProductFromDB(rows[0]) : null;
  } catch (error) {
    console.error('Error fetching product:', error);
    throw error;
  }
}

// Create new product
export async function createProduct(product: Omit<Product, 'id' | 'createdAt'>): Promise<Product> {
  try {
    console.log('POST URL', `${API_BASE}/products`);
    const payload = {
      name: product.name,
      description: product.description,
      price: product.price,
      image_url: product.imageUrl,
      category: product.category,
      stock: product.stock ?? 0,
      is_active: product.available ?? true,   // DB column is is_active
      brand: product.brand ?? null,
      features: Array.isArray(product.features) ? product.features : [],
      specifications: (product.specifications && typeof product.specifications === 'object') ? product.specifications : {},
      in_the_box: Array.isArray(product.inTheBox) ? product.inTheBox : [],
      warranty: product.warranty ?? null,
      compatibility: Array.isArray(product.compatibility) ? product.compatibility : [],
      highlights: Array.isArray(product.highlights) ? product.highlights : [],
    };
    const response = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create product: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    const rows = Array.isArray(data) ? data : [data].filter(Boolean);
    return mapProductFromDB(rows[0]);
  } catch (error) {
    console.error('Error creating product:', error);
    throw error;
  }
}

// Update existing product
export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  try {
    const payload: Record<string, unknown> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.price !== undefined) payload.price = updates.price;
    if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.stock !== undefined) payload.stock = updates.stock;
    if (updates.available !== undefined) payload.is_active = updates.available;   // DB column is is_active
    if (updates.brand !== undefined) payload.brand = updates.brand;
    if (updates.features !== undefined) payload.features = Array.isArray(updates.features) ? updates.features : [];
    if (updates.specifications !== undefined) payload.specifications = (updates.specifications && typeof updates.specifications === 'object') ? updates.specifications : {};
    if (updates.inTheBox !== undefined) payload.in_the_box = Array.isArray(updates.inTheBox) ? updates.inTheBox : [];
    if (updates.warranty !== undefined) payload.warranty = updates.warranty ?? null;
    if (updates.compatibility !== undefined) payload.compatibility = Array.isArray(updates.compatibility) ? updates.compatibility : [];
    if (updates.highlights !== undefined) payload.highlights = Array.isArray(updates.highlights) ? updates.highlights : [];

    const response = await fetch(`${API_BASE}/products?id=eq.${id}`, {
      method: 'PATCH',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to update product: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    const rows = Array.isArray(data) ? data : [data].filter(Boolean);
    return mapProductFromDB(rows[0]);
  } catch (error) {
    console.error('Error updating product:', error);
    throw error;
  }
}

// Delete product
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
    console.error('Error deleting product:', error);
    throw error;
  }
}
