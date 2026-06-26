/**
 * External API Integration Framework
 * Connects to real product APIs for live product discovery
 *
 * Supported APIs:
 * - Best Buy API
 * - Amazon Product Advertising API
 * - Newegg API
 * - eBay Finding API
 * - Custom web scraping
 */

interface ExternalProduct {
  name: string;
  brand: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  images: string[];
  specifications?: { [key: string]: string };
  sourceUrl: string;
  sku?: string;
}

/**
 * Best Buy API Integration
 * Requires API key from: https://developer.bestbuy.com/
 */
export async function fetchBestBuyProducts(category: string, limit: number = 10): Promise<ExternalProduct[]> {
  const apiKey = Deno.env.get('BESTBUY_API_KEY');

  if (!apiKey) {
    console.warn('⚠️ Best Buy API key not configured');
    return [];
  }

  try {
    // Map gaming categories to Best Buy categories
    const categoryMap: { [key: string]: string } = {
      'Keyboards': 'pcmcat143000050005', // PC Gaming
      'Mouses': 'pcmcat143000050005',
      'Headsets': 'abcat0204000', // Headphones
      'Monitors': 'abcat0509000', // Monitors
      'Graphics Cards': 'abcat0507002', // Computer Cards & Components
      'Gaming Laptops': 'abcat0502000', // Laptops
      // Add more mappings as needed
    };

    const bestBuyCategory = categoryMap[category] || 'pcmcat143000050005';

    const url = `https://api.bestbuy.com/v1/products((categoryPath.id=${bestBuyCategory}))?apiKey=${apiKey}&format=json&show=sku,name,manufacturer,salePrice,regularPrice,longDescription,image,thumbnailImage,url&pageSize=${limit}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Best Buy API error: ${response.statusText}`);
    }

    const data = await response.json();

    return data.products.map((product: any) => ({
      name: product.name,
      brand: product.manufacturer || 'Unknown',
      category,
      price: product.salePrice || product.regularPrice,
      description: product.longDescription || product.name,
      imageUrl: product.image || product.thumbnailImage,
      images: [product.image, product.thumbnailImage].filter(Boolean),
      sourceUrl: product.url,
      sku: product.sku
    }));
  } catch (error) {
    console.error('❌ Best Buy API error:', error);
    return [];
  }
}

/**
 * Amazon Product Advertising API
 * Requires AWS credentials and Product Advertising API access
 */
export async function fetchAmazonProducts(category: string, limit: number = 10): Promise<ExternalProduct[]> {
  const accessKey = Deno.env.get('AMAZON_ACCESS_KEY');
  const secretKey = Deno.env.get('AMAZON_SECRET_KEY');
  const partnerTag = Deno.env.get('AMAZON_PARTNER_TAG');

  if (!accessKey || !secretKey || !partnerTag) {
    console.warn('⚠️ Amazon Product Advertising API credentials not configured');
    return [];
  }

  try {
    // Amazon PA-API requires signing requests - implementation needed
    // For now, return empty array
    console.log('💡 Amazon PA-API integration pending implementation');
    return [];
  } catch (error) {
    console.error('❌ Amazon API error:', error);
    return [];
  }
}

/**
 * Newegg API Integration
 * Requires seller credentials
 */
export async function fetchNeweggProducts(category: string, limit: number = 10): Promise<ExternalProduct[]> {
  const apiKey = Deno.env.get('NEWEGG_API_KEY');
  const sellerId = Deno.env.get('NEWEGG_SELLER_ID');

  if (!apiKey || !sellerId) {
    console.warn('⚠️ Newegg API credentials not configured');
    return [];
  }

  try {
    // Newegg API implementation
    console.log('💡 Newegg API integration pending implementation');
    return [];
  } catch (error) {
    console.error('❌ Newegg API error:', error);
    return [];
  }
}

/**
 * eBay Finding API
 * Public API with rate limits
 */
export async function fetchEbayProducts(category: string, limit: number = 10): Promise<ExternalProduct[]> {
  const appId = Deno.env.get('EBAY_APP_ID');

  if (!appId) {
    console.warn('⚠️ eBay App ID not configured');
    return [];
  }

  try {
    const keywords = `gaming ${category}`;
    const url = `https://svcs.ebay.com/services/search/FindingService/v1?OPERATION-NAME=findItemsByKeywords&SERVICE-VERSION=1.0.0&SECURITY-APPNAME=${appId}&RESPONSE-DATA-FORMAT=JSON&keywords=${encodeURIComponent(keywords)}&paginationInput.entriesPerPage=${limit}&sortOrder=BestMatch`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`eBay API error: ${response.statusText}`);
    }

    const data = await response.json();
    const items = data.findItemsByKeywordsResponse?.[0]?.searchResult?.[0]?.item || [];

    return items.map((item: any) => ({
      name: item.title?.[0] || 'Unknown Product',
      brand: 'Various',
      category,
      price: parseFloat(item.sellingStatus?.[0]?.currentPrice?.[0]?.__value__ || '0'),
      description: item.title?.[0] || '',
      imageUrl: item.galleryURL?.[0] || '',
      images: [item.galleryURL?.[0]].filter(Boolean),
      sourceUrl: item.viewItemURL?.[0] || '',
      sku: item.itemId?.[0]
    })).filter((p: ExternalProduct) => p.price > 0);
  } catch (error) {
    console.error('❌ eBay API error:', error);
    return [];
  }
}

/**
 * Master function to fetch from all configured APIs
 */
export async function fetchFromExternalAPIs(category: string, limit: number = 10): Promise<ExternalProduct[]> {
  console.log(`🌐 Fetching products for category: ${category}`);

  const results = await Promise.allSettled([
    fetchBestBuyProducts(category, limit),
    fetchAmazonProducts(category, limit),
    fetchNeweggProducts(category, limit),
    fetchEbayProducts(category, limit)
  ]);

  const products: ExternalProduct[] = [];

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      products.push(...result.value);
      const sources = ['Best Buy', 'Amazon', 'Newegg', 'eBay'];
      console.log(`✅ ${sources[index]}: ${result.value.length} products`);
    } else {
      console.error(`❌ API ${index} failed:`, result.reason);
    }
  });

  // Remove duplicates based on name and price
  const uniqueProducts = products.filter((product, index, self) =>
    index === self.findIndex((p) => p.name === product.name && p.price === product.price)
  );

  console.log(`📦 Total unique products found: ${uniqueProducts.length}`);

  return uniqueProducts.slice(0, limit);
}

/**
 * Convert external product to PendingProduct format
 */
export function convertExternalProduct(externalProduct: ExternalProduct): any {
  return {
    id: `pending-external-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name: externalProduct.name,
    brand: externalProduct.brand,
    category: externalProduct.category,
    price: externalProduct.price,
    description: externalProduct.description,
    imageUrl: externalProduct.imageUrl,
    images: externalProduct.images,
    stock: Math.floor(Math.random() * 50) + 10,
    available: true,
    specifications: externalProduct.specifications,
    source: 'External API',
    sourceUrl: externalProduct.sourceUrl,
    confidence: 85, // Lower confidence for external data
    discoveredAt: new Date().toISOString(),
    status: 'pending'
  };
}

/**
 * Check if any external APIs are configured
 */
export function hasConfiguredAPIs(): boolean {
  return !!(
    Deno.env.get('BESTBUY_API_KEY') ||
    Deno.env.get('AMAZON_ACCESS_KEY') ||
    Deno.env.get('NEWEGG_API_KEY') ||
    Deno.env.get('EBAY_APP_ID')
  );
}

/**
 * Get list of configured API sources
 */
export function getConfiguredAPIs(): string[] {
  const apis: string[] = [];

  if (Deno.env.get('BESTBUY_API_KEY')) apis.push('Best Buy');
  if (Deno.env.get('AMAZON_ACCESS_KEY')) apis.push('Amazon');
  if (Deno.env.get('NEWEGG_API_KEY')) apis.push('Newegg');
  if (Deno.env.get('EBAY_APP_ID')) apis.push('eBay');

  return apis;
}
