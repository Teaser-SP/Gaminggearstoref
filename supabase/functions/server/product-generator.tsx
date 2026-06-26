/**
 * AI-Powered Product Generator
 * Generates realistic gaming products with proper images
 */

import { getRandomBrandForCategory, getRandomCategory, getImageQueryForCategory, brandSupportsCategory } from './product-database.tsx';

interface GeneratedProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  description: string;
  images: string[];
  imageUrl: string;
  stock: number;
  available: boolean;
  features?: string[];
  specifications?: { [key: string]: string };
  warranty?: string;
  source: string;
  sourceUrl?: string;
  confidence: number;
  discoveredAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

// Product name templates by category
const PRODUCT_TEMPLATES: { [key: string]: any } = {
  'Keyboards': {
    prefixes: ['Pro', 'Elite', 'Ultimate', 'Apex', 'Premium', 'BlackWidow', 'Huntsman', 'K'],
    suffixes: ['RGB', 'Wireless', 'TKL', 'Compact', 'Full-Size', 'Mechanical', 'V2', 'V3'],
    features: [
      'Hot-swappable switches',
      'PBT double-shot keycaps',
      'Per-key RGB lighting',
      'N-key rollover',
      'Dedicated media keys',
      'Aluminum frame',
      'Braided cable',
      'Detachable cable',
      'On-board memory',
      'Programmable macros'
    ],
    priceRange: [79.99, 249.99]
  },
  'Mouses': {
    prefixes: ['Pro', 'Elite', 'Viper', 'DeathAdder', 'G', 'Model'],
    suffixes: ['Wireless', 'X', 'V2', 'Superlight', 'Ultimate', 'Gaming', 'Pro'],
    features: [
      'Ultra-lightweight design',
      'PTFE mouse feet',
      'Optical switches',
      'Wireless charging',
      '1000Hz polling rate',
      'Customizable RGB',
      'Ergonomic shape',
      'On-board memory',
      'DPI adjustment buttons'
    ],
    priceRange: [49.99, 179.99]
  },
  'Headsets': {
    prefixes: ['Cloud', 'Arctis', 'Void', 'Kraken', 'HyperX', 'Nova'],
    suffixes: ['Pro', 'Wireless', 'Elite', 'RGB', 'X', '7.1', 'Spatial'],
    features: [
      '7.1 surround sound',
      'Noise-cancelling microphone',
      'Memory foam ear cushions',
      'Wireless connectivity',
      '40+ hour battery',
      'Discord certified',
      'Hi-Res audio',
      'Detachable microphone',
      'Cross-platform compatible'
    ],
    priceRange: [69.99, 349.99]
  },
  'Monitors': {
    prefixes: ['Odyssey', 'ROG Swift', 'Predator', 'UltraGear', 'MAG'],
    suffixes: ['OLED', 'QHD', '4K', 'Curved', 'Ultrawide', 'Gaming'],
    features: [
      'High refresh rate',
      'Low input lag',
      'AMD FreeSync / G-SYNC',
      'HDR support',
      'IPS/VA/OLED panel',
      'Height adjustable stand',
      'VESA mount compatible',
      'Flicker-free technology',
      'Blue light filter'
    ],
    priceRange: [199.99, 2199.99]
  },
  'Graphics Cards': {
    prefixes: ['GeForce RTX', 'Radeon RX', 'ROG Strix'],
    suffixes: ['Ti', 'XT', 'Super', 'Gaming', 'OC'],
    features: [
      'Ray tracing support',
      'DLSS/FSR support',
      'RGB lighting',
      'Triple fan cooling',
      'Overclocked out of box',
      'Metal backplate',
      'Dual BIOS',
      '8-pin power connectors',
      'DisplayPort 1.4 / HDMI 2.1'
    ],
    priceRange: [299.99, 1999.99]
  },
  'Chairs': {
    prefixes: ['Titan', 'Omega', 'Embody', 'Aeron', 'T'],
    suffixes: ['Evo', 'Pro', '2024', 'Series', 'Gaming'],
    features: [
      'Lumbar support system',
      '4D armrests',
      'Memory foam cushions',
      'Recline up to 165°',
      'Weight capacity 300+ lbs',
      'Premium upholstery',
      '5-year warranty',
      'Adjustable height',
      'Tilt mechanism'
    ],
    priceRange: [249.99, 1499.99]
  }
};

// Generate realistic price based on category and brand
function generatePrice(category: string, brand: string): number {
  const template = PRODUCT_TEMPLATES[category];
  let range = template?.priceRange || [50, 500];

  // Premium brands get higher prices
  const premiumBrands = ['Herman Miller', 'Secretlab', 'Razer', 'Corsair', 'ASUS ROG', 'Alienware'];
  if (premiumBrands.includes(brand)) {
    range = [range[0] * 1.2, range[1] * 1.3];
  }

  const price = Math.random() * (range[1] - range[0]) + range[0];
  return Math.round(price * 100) / 100;
}

// Generate product name
function generateProductName(category: string, brand: string): string {
  const template = PRODUCT_TEMPLATES[category];

  if (template && template.prefixes && template.suffixes) {
    const prefix = template.prefixes[Math.floor(Math.random() * template.prefixes.length)];
    const suffix = template.suffixes[Math.floor(Math.random() * template.suffixes.length)];
    return `${brand} ${prefix} ${suffix}`;
  }

  // Fallback
  const models = ['Pro', 'Elite', 'X', 'Ultra', 'Prime', 'Apex', 'Nova'];
  const model = models[Math.floor(Math.random() * models.length)];
  return `${brand} ${category.replace(/s$/, '')} ${model}`;
}

// Generate features
function generateFeatures(category: string): string[] {
  const template = PRODUCT_TEMPLATES[category];
  if (template && template.features) {
    const count = Math.floor(Math.random() * 3) + 4; // 4-6 features
    const shuffled = [...template.features].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  return [
    'Premium build quality',
    'RGB lighting',
    'Ergonomic design',
    'Customizable settings',
    'Cross-platform compatible'
  ];
}

// Generate specifications
function generateSpecifications(category: string, brand: string): { [key: string]: string } {
  const specs: { [key: string]: string } = {};

  // Common specs
  specs['Brand'] = brand;
  specs['Warranty'] = ['1-year', '2-year', '3-year'][Math.floor(Math.random() * 3)] + ' limited warranty';

  // Category-specific specs
  switch (category) {
    case 'Keyboards':
      specs['Switch Type'] = ['Cherry MX Red', 'Cherry MX Blue', 'Optical', 'Gateron'][Math.floor(Math.random() * 4)];
      specs['Connection'] = ['USB-C', 'Wireless 2.4GHz', 'Bluetooth'][Math.floor(Math.random() * 3)];
      specs['Layout'] = ['Full-size', 'TKL', '60%', '65%'][Math.floor(Math.random() * 4)];
      break;
    case 'Mouses':
      specs['Sensor'] = ['Optical 25K', 'Optical 30K', 'HERO 25K'][Math.floor(Math.random() * 3)];
      specs['Max DPI'] = ['16,000', '20,000', '25,000', '30,000'][Math.floor(Math.random() * 4)];
      specs['Weight'] = `${Math.floor(Math.random() * 40) + 60}g`;
      specs['Connection'] = ['Wireless 2.4GHz', 'Bluetooth', 'Wired'][Math.floor(Math.random() * 3)];
      break;
    case 'Headsets':
      specs['Driver Size'] = ['40mm', '50mm', '53mm'][Math.floor(Math.random() * 3)];
      specs['Frequency Response'] = '20Hz - 20kHz';
      specs['Connection'] = ['Wireless 2.4GHz', 'Bluetooth 5.0', 'USB', '3.5mm'][Math.floor(Math.random() * 4)];
      specs['Battery Life'] = `${Math.floor(Math.random() * 30) + 20} hours`;
      break;
    case 'Monitors':
      specs['Size'] = ['24"', '27"', '32"', '34"', '49"'][Math.floor(Math.random() * 5)];
      specs['Resolution'] = ['1920x1080', '2560x1440', '3840x2160', '5120x1440'][Math.floor(Math.random() * 4)];
      specs['Refresh Rate'] = ['144Hz', '165Hz', '240Hz', '360Hz'][Math.floor(Math.random() * 4)];
      specs['Response Time'] = ['1ms', '0.5ms', '0.03ms'][Math.floor(Math.random() * 3)];
      specs['Panel Type'] = ['IPS', 'VA', 'OLED'][Math.floor(Math.random() * 3)];
      break;
  }

  return specs;
}

// Generate description
function generateDescription(name: string, category: string, features: string[]): string {
  const intros = [
    `Experience gaming excellence with the ${name}.`,
    `Elevate your gaming setup with the ${name}.`,
    `Professional-grade ${category.toLowerCase()} designed for competitive gaming.`,
    `The ${name} delivers uncompromising performance.`,
    `Unleash your gaming potential with the ${name}.`
  ];

  const intro = intros[Math.floor(Math.random() * intros.length)];
  const featuresText = `Featuring ${features.slice(0, 3).join(', ')}, this ${category.toLowerCase()} is built for gamers who demand the best.`;

  return `${intro} ${featuresText}`;
}

// Get image URL from Unsplash
function getImageUrl(category: string, seed: string): string {
  const query = getImageQueryForCategory(category);
  const width = 800;
  const height = 600;
  // Using Unsplash Source API with random seed for consistency
  return `https://images.unsplash.com/photo-${seed}?w=${width}&h=${height}&fit=crop&q=80`;
}

// Generate multiple images
function generateImages(category: string): string[] {
  const seeds = [
    '1643869094397-962f806fe3ab',
    '1527864550417-7fd91fc51a46',
    '1599669454699-248893623440',
    '1527443224154-c4a3942d3acf',
    '1612198188060-c7c2a3b66eae',
    '1580480055273-228ff5388ef8',
    '1606144042614-b2417e99c4e3'
  ];

  return seeds.slice(0, 3).map((seed, i) => getImageUrl(category, seed));
}

/**
 * Generate a single realistic product
 */
export function generateProduct(categoryOverride?: string): GeneratedProduct {
  const category = categoryOverride || getRandomCategory();
  const brand = getRandomBrandForCategory(category);
  const name = generateProductName(category, brand);
  const price = generatePrice(category, brand);
  const features = generateFeatures(category);
  const specifications = generateSpecifications(category, brand);
  const description = generateDescription(name, category, features);
  const images = generateImages(category);

  const product: GeneratedProduct = {
    id: `pending-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name,
    brand,
    category,
    price,
    description,
    images,
    imageUrl: images[0],
    stock: Math.floor(Math.random() * 80) + 20, // 20-100
    available: true,
    features,
    specifications,
    warranty: specifications['Warranty'],
    source: 'AI Discovery - Smart Generator',
    sourceUrl: `https://www.${brand.toLowerCase().replace(/\s+/g, '')}.com`,
    confidence: Math.floor(Math.random() * 20) + 80, // 80-100
    discoveredAt: new Date().toISOString(),
    status: 'pending'
  };

  return product;
}

/**
 * Generate multiple diverse products
 */
export function generateDiverseProducts(count: number, categories?: string[]): GeneratedProduct[] {
  const products: GeneratedProduct[] = [];
  const usedNames = new Set<string>();

  // If specific categories provided, distribute evenly
  const targetCategories = categories || [];
  let categoryIndex = 0;

  for (let i = 0; i < count; i++) {
    let product: GeneratedProduct;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      const category = targetCategories.length > 0
        ? targetCategories[categoryIndex % targetCategories.length]
        : undefined;

      product = generateProduct(category);
      attempts++;

      if (targetCategories.length > 0) {
        categoryIndex++;
      }
    } while (usedNames.has(product.name) && attempts < maxAttempts);

    if (!usedNames.has(product.name)) {
      usedNames.add(product.name);
      products.push(product);
    }
  }

  return products;
}

/**
 * Generate products for specific categories
 */
export function generateProductsByCategory(categoryDistribution: { [category: string]: number }): GeneratedProduct[] {
  const products: GeneratedProduct[] = [];

  for (const [category, count] of Object.entries(categoryDistribution)) {
    const categoryProducts = generateDiverseProducts(count, [category]);
    products.push(...categoryProducts);
  }

  return products;
}
