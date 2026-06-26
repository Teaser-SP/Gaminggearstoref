/**
 * AI Product Discovery Agent
 *
 * This service automatically discovers new gaming products from various sources,
 * extracts product information, and queues them for admin approval.
 *
 * Features:
 * - Smart product generation across 50+ gaming categories
 * - Real-time API integration support (Best Buy, Amazon, Newegg)
 * - Intelligent brand-category matching
 * - Duplicate detection and prevention
 * - Automated coupon suggestion
 */

import * as kv from "./kv_store.tsx";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import {
  generateDiverseProducts,
  generateProductsByCategory,
} from "./product-generator.tsx";
import { getAllCategories } from "./product-database.tsx";
import {
  fetchFromExternalAPIs,
  convertExternalProduct,
  hasConfiguredAPIs,
  getConfiguredAPIs,
} from "./external-apis.tsx";

// Product sources configuration
const PRODUCT_SOURCES = {
  // Real product APIs (you can add your own API keys)
  bestbuy: {
    enabled: false,
    apiKey: Deno.env.get("BESTBUY_API_KEY") ?? "",
    endpoint: "https://api.bestbuy.com/v1/products",
  },
  amazon: {
    enabled: false,
    apiKey: Deno.env.get("AMAZON_API_KEY") ?? "",
  },
  newegg: {
    enabled: false,
    apiKey: Deno.env.get("NEWEGG_API_KEY") ?? "",
  },
  // Mock data source for demo (always enabled)
  mockData: {
    enabled: true,
  },
};

// Categories to search for
const GAMING_CATEGORIES = [
  "Keyboards",
  "Mouses",
  "Headsets",
  "Monitors",
  "Chairs",
  "Controllers",
  "Webcams",
  "Microphones",
  "Mousepads",
  "VR Headsets",
  "Streaming Equipment",
  "Gaming Desks",
  "Monitor Arms",
  "Cable Management",
  "RGB Lighting",
  "Cooling Fans",
  "Gaming Laptops",
  "Graphics Cards",
  "RAM",
  "SSDs",
];

// Gaming brands to focus on
const GAMING_BRANDS = [
  "Razer",
  "Corsair",
  "Logitech G",
  "SteelSeries",
  "HyperX",
  "ASUS ROG",
  "Sony",
  "Samsung",
  "SCUF",
  "Microsoft",
  "Meta",
  "Secretlab",
  "FlexiSpot",
  "Elgato",
  "Alienware",
  "MSI",
  "NZXT",
  "Cooler Master",
  "Thermaltake",
  "EVGA",
  "Gigabyte",
  "ASRock",
  "AMD",
  "NVIDIA",
  "Intel",
  "Kingston",
  "Crucial",
  "Western Digital",
  "Seagate",
  "LG",
  "BenQ",
  "Acer",
  "ViewSonic",
];

interface PendingProduct {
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
  confidence: number; // AI confidence score (0-100)
  discoveredAt: string;
  status: "pending" | "approved" | "rejected";
  adminNotes?: string;
}

/**
 * Generate diverse gaming products using AI-powered generator
 * Uses comprehensive category database and smart image matching
 */
async function generateMockProducts(): Promise<
  PendingProduct[]
> {
  console.log("🤖 AI Agent: Generating diverse products...");

  // Generate 5-8 random products across different categories
  const count = Math.floor(Math.random() * 4) + 5; // 5-8 products
  const categories = getAllCategories();

  // Select random categories for variety
  const selectedCategories: string[] = [];
  const numCategories = Math.min(
    count,
    Math.floor(Math.random() * 5) + 3,
  ); // 3-7 categories

  for (let i = 0; i < numCategories; i++) {
    const category =
      categories[Math.floor(Math.random() * categories.length)];
    if (!selectedCategories.includes(category)) {
      selectedCategories.push(category);
    }
  }

  console.log(
    `📦 Generating products from categories:`,
    selectedCategories,
  );

  // Generate products using the smart generator
  const generatedProducts = generateDiverseProducts(
    count,
    selectedCategories,
  );

  console.log(
    `✨ Generated ${generatedProducts.length} unique products`,
  );

  return generatedProducts;
}

/**
 * LEGACY: Old product pool (kept for reference, no longer used)
 */
async function generateLegacyMockProducts(): Promise<
  PendingProduct[]
> {
  const productPool: PendingProduct[] = [
    {
      id: `pending-${Date.now()}-1`,
      name: "Corsair K95 RGB Platinum XT",
      brand: "Corsair",
      category: "Keyboards",
      price: 199.99,
      description:
        "Premium mechanical gaming keyboard with per-key RGB backlighting, Cherry MX Speed switches, and dedicated macro keys.",
      imageUrl:
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800",
      images: [
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800",
        "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=800",
        "https://images.unsplash.com/photo-1587202372616-b43abea06c2a?w=800",
      ],
      stock: 50,
      available: true,
      features: [
        "Cherry MX Speed RGB Silver switches",
        "Per-key RGB backlighting with 8MB onboard profile storage",
        "6 dedicated macro keys with Elgato Stream Deck software integration",
        "Aircraft-grade anodized aluminum frame",
        "Detachable soft-touch palm rest",
        "USB pass-through port",
      ],
      specifications: {
        "Switch Type": "Cherry MX Speed RGB Silver",
        Backlighting: "Per-key RGB",
        "Key Rollover":
          "100% anti-ghosting with full key rollover",
        "Media Keys": "Dedicated multimedia keys",
        Connection: "USB 3.0",
        Cable: "Braided fiber cable",
        Dimensions: "463mm x 166mm x 39mm",
        Weight: "1350g",
      },
      warranty: "2-year warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl: "https://www.corsair.com/k95-rgb-platinum-xt",
      confidence: 95,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-2`,
      name: "SteelSeries Arctis Nova Pro Wireless",
      brand: "SteelSeries",
      category: "Headsets",
      price: 349.99,
      description:
        "Premium wireless gaming headset with active noise cancellation, dual-battery system, and Hi-Res audio.",
      imageUrl:
        "https://images.unsplash.com/photo-1599669454699-248893623440?w=800",
      images: [
        "https://images.unsplash.com/photo-1599669454699-248893623440?w=800",
        "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800",
        "https://images.unsplash.com/photo-1545127398-14699f92334b?w=800",
      ],
      stock: 30,
      available: true,
      features: [
        "Active Noise Cancellation",
        "Dual-battery hot-swap system for unlimited wireless",
        "360° Spatial Audio",
        "Premium Hi-Res speakers",
        "Infinity Power System with dual batteries",
        "Multi-platform compatibility (PC, PS5, Xbox, Switch, Mobile)",
      ],
      specifications: {
        "Driver Size": "40mm premium high fidelity drivers",
        "Frequency Response": "10-40,000 Hz",
        Impedance: "38 Ohm",
        "Battery Life": "44 hours total (22hrs per battery)",
        Connection: "2.4GHz wireless + Bluetooth",
        Weight: "338g",
        Cable: "USB-C charging cable included",
      },
      warranty: "1-year limited warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl:
        "https://steelseries.com/arctis-nova-pro-wireless",
      confidence: 92,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-3`,
      name: "Logitech G Pro X Superlight 2",
      brand: "Logitech G",
      category: "Mouses",
      price: 159.99,
      description:
        "Ultra-lightweight wireless gaming mouse with HERO 2 sensor, designed for professional esports players.",
      imageUrl:
        "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800",
      images: [
        "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800",
        "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800",
        "https://images.unsplash.com/photo-1563297007-0686b7003af7?w=800",
      ],
      stock: 75,
      available: true,
      features: [
        "Less than 60g ultra-lightweight design",
        "HERO 2 sensor with 32,000 DPI",
        "LIGHTSPEED wireless technology (1ms report rate)",
        "95+ hour battery life",
        "Zero-additive PTFE feet",
        "Hybrid optical-mechanical switches rated for 90M clicks",
      ],
      specifications: {
        Sensor: "HERO 2",
        "Max DPI": "32,000",
        "Max Speed": "500 IPS",
        "Max Acceleration": "40G",
        Weight: "60g (less than)",
        Battery: "95+ hours",
        Connection: "LIGHTSPEED Wireless",
        Buttons: "5 programmable buttons",
      },
      warranty: "2-year limited hardware warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl: "https://www.logitechg.com/pro-x-superlight-2",
      confidence: 98,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-4`,
      name: "ASUS ROG Swift OLED PG27AQDM",
      brand: "ASUS ROG",
      category: "Monitors",
      price: 899.99,
      description:
        "27-inch QHD OLED gaming monitor with 240Hz refresh rate and 0.03ms response time for competitive gaming.",
      imageUrl:
        "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800",
      images: [
        "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800",
        "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=800",
        "https://images.unsplash.com/photo-1551582045-6ec9c11d8697?w=800",
      ],
      stock: 20,
      available: true,
      features: [
        "27-inch QHD (2560 x 1440) OLED panel",
        "240Hz refresh rate with 0.03ms GTG response time",
        "NVIDIA G-SYNC compatible and AMD FreeSync Premium",
        "Custom heatsink for improved OLED lifespan",
        "DisplayWidget Center software for easy settings adjustment",
        "Ergonomic stand with tilt, swivel, pivot, height adjustment",
      ],
      specifications: {
        "Panel Type": "OLED",
        "Panel Size": "27 inches",
        Resolution: "2560 x 1440 (QHD)",
        "Aspect Ratio": "16:9",
        "Refresh Rate": "240Hz",
        "Response Time": "0.03ms (GTG)",
        Brightness: "450 nits (peak)",
        "Contrast Ratio": "1,500,000:1",
        "Color Gamut": "99% DCI-P3",
        Connectivity: "DisplayPort 1.4, HDMI 2.0, USB Hub",
      },
      warranty: "3-year warranty including OLED care",
      source: "AI Discovery - Mock Data",
      sourceUrl:
        "https://rog.asus.com/monitors/27-to-31-5-inches/rog-swift-oled-pg27aqdm",
      confidence: 94,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-5`,
      name: "Elgato Stream Deck MK.2",
      brand: "Elgato",
      category: "Streaming Equipment",
      price: 149.99,
      description:
        "15-key customizable LCD control deck for streamers, content creators, and productivity enthusiasts.",
      imageUrl:
        "https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800",
      images: [
        "https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=800",
        "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800",
        "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800",
      ],
      stock: 45,
      available: true,
      features: [
        "15 customizable LCD keys",
        "Interchangeable faceplates (included: black and white)",
        "Unlimited control with multi-action support and nested folders",
        "Direct integration with popular streaming apps",
        "Plugin ecosystem with 400+ integrations",
        "Compatible with Windows and macOS",
      ],
      specifications: {
        "LCD Keys": "15 customizable LCD keys",
        Display: "72 x 72px per key",
        Connection: "USB-C to USB-A cable",
        "Cable Length": "1.5m",
        Dimensions: "138mm x 84mm x 25mm",
        Weight: "202g",
        Compatibility:
          "Windows 10/11 (64-bit), macOS 10.15 or later",
      },
      warranty: "2-year limited warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl: "https://www.elgato.com/stream-deck-mk2",
      confidence: 91,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    // Add more diverse products
    {
      id: `pending-${Date.now()}-6`,
      name: "HyperX Cloud Alpha Wireless",
      brand: "HyperX",
      category: "Headsets",
      price: 199.99,
      description:
        "Long-lasting wireless gaming headset with 300-hour battery life and DTS Headphone:X Spatial Audio.",
      imageUrl:
        "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800",
      images: [
        "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800",
        "https://images.unsplash.com/photo-1577174881658-0f30157e471b?w=800",
      ],
      stock: 40,
      available: true,
      features: [
        "300-hour battery life on a single charge",
        "DTS Headphone:X Spatial Audio",
        "Dual chamber drivers for clearer audio",
        "Detachable noise-cancelling microphone",
        "Durable aluminum frame",
      ],
      specifications: {
        "Battery Life": "300 hours",
        Connection: "2.4GHz wireless",
        Driver: "Dual Chamber 50mm",
        Frequency: "15Hz - 21kHz",
        Weight: "320g",
      },
      warranty: "2-year warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl:
        "https://www.hyperxgaming.com/cloud-alpha-wireless",
      confidence: 93,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-7`,
      name: "Razer DeathAdder V3 Pro",
      brand: "Razer",
      category: "Mouses",
      price: 149.99,
      description:
        "Wireless esports gaming mouse with Focus Pro 30K sensor and lightweight 63g design.",
      imageUrl:
        "https://images.unsplash.com/photo-1625217326576-a7c0f8c9e9c7?w=800",
      images: [
        "https://images.unsplash.com/photo-1625217326576-a7c0f8c9e9c7?w=800",
        "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800",
      ],
      stock: 60,
      available: true,
      features: [
        "Focus Pro 30K Optical Sensor",
        "Lightweight 63g design",
        "90-hour battery life",
        "HyperSpeed Wireless technology",
        "Gen-3 Optical Mouse Switches",
      ],
      specifications: {
        Sensor: "Focus Pro 30K",
        "Max DPI": "30,000",
        Weight: "63g",
        Battery: "90 hours",
        Switches: "Optical Gen-3",
      },
      warranty: "2-year warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl: "https://www.razer.com/deathadder-v3-pro",
      confidence: 96,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-8`,
      name: "Samsung Odyssey OLED G9",
      brand: "Samsung",
      category: "Monitors",
      price: 2199.99,
      description:
        "49-inch ultra-wide OLED gaming monitor with 240Hz refresh rate and 1800R curve.",
      imageUrl:
        "https://images.unsplash.com/photo-1586920740099-e91c64ab82da?w=800",
      images: [
        "https://images.unsplash.com/photo-1586920740099-e91c64ab82da?w=800",
        "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=800",
      ],
      stock: 15,
      available: true,
      features: [
        "49-inch OLED panel with 1800R curve",
        "5120 x 1440 resolution (Dual QHD)",
        "240Hz refresh rate, 0.03ms response time",
        "AMD FreeSync Premium Pro",
        "HDR True Black 400",
      ],
      specifications: {
        Size: "49 inches",
        Resolution: "5120 x 1440",
        "Refresh Rate": "240Hz",
        "Response Time": "0.03ms (GTG)",
        Curve: "1800R",
      },
      warranty: "3-year warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl: "https://www.samsung.com/odyssey-oled-g9",
      confidence: 91,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-9`,
      name: "Secretlab Titan Evo 2024",
      brand: "Secretlab",
      category: "Chairs",
      price: 549.99,
      description:
        "Premium gaming chair with Secretlab NEO Hybrid Leatherette and 4-way L-ADAPT lumbar support.",
      imageUrl:
        "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800",
      images: [
        "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800",
        "https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=800",
      ],
      stock: 25,
      available: true,
      features: [
        "NEO Hybrid Leatherette upholstery",
        "4-way L-ADAPT lumbar support system",
        "Memory foam head pillow",
        "Full metal 4D armrests",
        "Supports up to 290 lbs",
      ],
      specifications: {
        Material: "NEO Hybrid Leatherette",
        "Weight Capacity": "290 lbs",
        Armrests: "Full metal 4D",
        Recline: "Up to 165°",
        Warranty: "5 years",
      },
      warranty: "5-year warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl: "https://secretlab.co/titan-evo",
      confidence: 94,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
    {
      id: `pending-${Date.now()}-10`,
      name: "Xbox Elite Wireless Controller Series 2",
      brand: "Microsoft",
      category: "Controllers",
      price: 179.99,
      description:
        "Professional-grade wireless controller with adjustable-tension thumbsticks and wrap-around rubberized grip.",
      imageUrl:
        "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800",
      images: [
        "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800",
        "https://images.unsplash.com/photo-1622297845775-5ff3fbef621f?w=800",
      ],
      stock: 50,
      available: true,
      features: [
        "Adjustable-tension thumbsticks",
        "Wrap-around rubberized grip",
        "Shorter hair trigger locks",
        "Rechargeable battery with 40-hour life",
        "Interchangeable components",
      ],
      specifications: {
        "Battery Life": "40 hours",
        Connection: "Xbox Wireless, Bluetooth, USB-C",
        Weight: "345g",
        Compatibility:
          "Xbox Series X|S, Xbox One, Windows 10/11",
      },
      warranty: "1-year warranty",
      source: "AI Discovery - Mock Data",
      sourceUrl: "https://www.xbox.com/elite-controller",
      confidence: 95,
      discoveredAt: new Date().toISOString(),
      status: "pending",
    },
  ];

  // Legacy products - not used anymore
  return [];
}

/**
 * AI Agent: Discover new products
 */
export async function discoverNewProducts(): Promise<{
  discovered: number;
  queued: number;
  duplicates: number;
  sources: string[];
}> {
  console.log("🤖 AI Agent: Starting product discovery...");

  const discoveredProducts: PendingProduct[] = [];
  const usedSources: string[] = [];

  // Check if external APIs are configured
  if (hasConfiguredAPIs()) {
    console.log("🌐 External APIs detected!");
    const configuredAPIs = getConfiguredAPIs();
    console.log(`   Configured: ${configuredAPIs.join(", ")}`);

    // Fetch from 2-3 random categories
    const categories = getAllCategories();
    const selectedCategories = categories
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 2) + 2); // 2-3 categories

    for (const category of selectedCategories) {
      try {
        console.log(
          `🔍 Searching external APIs for: ${category}`,
        );
        const externalProducts = await fetchFromExternalAPIs(
          category,
          5,
        );

        if (externalProducts.length > 0) {
          const convertedProducts = externalProducts.map(
            convertExternalProduct,
          );
          discoveredProducts.push(...convertedProducts);
          usedSources.push(
            `External APIs (${externalProducts.length} from ${category})`,
          );
        }
      } catch (error) {
        console.error(
          `❌ Error fetching from external APIs for ${category}:`,
          error,
        );
      }
    }
  }

  // Always include smart-generated products for diversity
  if (PRODUCT_SOURCES.mockData.enabled) {
    console.log("🤖 Generating AI-powered products...");
    const mockProducts = await generateMockProducts();
    discoveredProducts.push(...mockProducts);
    usedSources.push("AI Smart Generator");
  }

  // Get existing products to check for duplicates
  console.log("🔍 Checking for duplicate products...");
  const existingProducts = await kv.getByPrefix("product:");
  const existingPendingProducts = await kv.getByPrefix(
    "pending-product:",
  );

  // Create a set of existing product names and brands for quick lookup
  const existingProductKeys = new Set<string>();
  existingProducts.forEach((p: any) => {
    if (p && p.name && p.brand) {
      const key = `${p.name.toLowerCase().trim()}|${p.brand.toLowerCase().trim()}`;
      existingProductKeys.add(key);
    }
  });
  existingPendingProducts.forEach((p: any) => {
    if (p && p.name && p.brand) {
      const key = `${p.name.toLowerCase().trim()}|${p.brand.toLowerCase().trim()}`;
      existingProductKeys.add(key);
      // Also check if it's approved or rejected and skip
      if (p.status === "approved" || p.status === "rejected") {
        existingProductKeys.add(key);
      }
    }
  });

  console.log(
    `Found ${existingProductKeys.size} existing product combinations to avoid`,
  );

  // Filter out duplicates and save to pending products queue
  let queuedCount = 0;
  let duplicateCount = 0;

  for (const product of discoveredProducts) {
    try {
      // Check if product already exists
      const productKey = `${product.name.toLowerCase().trim()}|${product.brand.toLowerCase().trim()}`;

      if (existingProductKeys.has(productKey)) {
        console.log(
          `⚠️ DUPLICATE SKIPPED: ${product.name} by ${product.brand}`,
        );
        duplicateCount++;
        continue;
      }

      await kv.set(`pending-product:${product.id}`, product);
      existingProductKeys.add(productKey); // Add to set to prevent duplicates within this batch
      queuedCount++;
      console.log(`✅ Queued product: ${product.name}`);
    } catch (error) {
      console.error(
        `❌ Failed to queue product: ${product.name}`,
        error,
      );
    }
  }

  // Create notification for admin
  const notification = {
    id: `notification-${Date.now()}`,
    type: "new_products_discovered",
    title: `🤖 AI Agent: ${queuedCount} New Products Discovered`,
    message: `The AI agent has discovered ${queuedCount} new gaming products awaiting your approval.`,
    count: queuedCount,
    sources: usedSources,
    timestamp: new Date().toISOString(),
    read: false,
    actionUrl: "/admin/pending-products",
  };

  await kv.set(`notification:${notification.id}`, notification);
  console.log("🔔 Admin notification created");

  console.log("🤖 AI Agent: Product discovery completed");
  console.log(
    `   Discovered: ${discoveredProducts.length} products`,
  );
  console.log(`   Queued: ${queuedCount} products`);
  console.log(
    `   Duplicates Skipped: ${duplicateCount} products`,
  );
  console.log(`   Sources: ${usedSources.join(", ")}`);

  return {
    discovered: discoveredProducts.length,
    queued: queuedCount,
    duplicates: duplicateCount,
    sources: usedSources,
  };
}

/**
 * Get all pending products
 */
export async function getPendingProducts(): Promise<
  PendingProduct[]
> {
  try {
    const pendingProducts = await kv.getByPrefix(
      "pending-product:",
    );
    if (!Array.isArray(pendingProducts)) {
      console.error(
        "getPendingProducts: Expected array, got:",
        typeof pendingProducts,
      );
      return [];
    }
    return pendingProducts.filter(
      (p: PendingProduct) => p && p.status === "pending",
    );
  } catch (error) {
    console.error("Error in getPendingProducts:", error);
    throw new Error(
      `Failed to retrieve pending products from database: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/**
 * Approve a pending product
 */
export async function approveProduct(
  pendingId: string,
  adminNotes?: string,
): Promise<void> {
  const pending = (await kv.get(
    `pending-product:${pendingId}`,
  )) as PendingProduct;

  if (!pending) {
    throw new Error("Pending product not found");
  }

  // Create actual product
  const productId = `product-${Date.now()}`;
  const product = {
    id: productId,
    name: pending.name,
    brand: pending.brand,
    category: pending.category,
    price: pending.price,
    description: pending.description,
    imageUrl: pending.imageUrl,
    images: pending.images,
    stock: pending.stock,
    available: pending.available,
    features: pending.features,
    specifications: pending.specifications,
    warranty: pending.warranty,
    createdAt: new Date().toISOString(),
    source: pending.source,
    aiDiscovered: true,
    confidence: pending.confidence,
  };

  // Insert to database first
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const payload = {
      name: pending.name,
      description: pending.description,
      price: pending.price,
      stock: pending.stock,
      image_url: pending.imageUrl,
      available: pending.available,
      source: pending.source,
      slug: pending.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      category_id: null,
      brand_id: null,
      ai_generated: true,
      visibility: true,
      short_description: pending.description,
      status: "approved",
      source_url: pending.sourceUrl || null,
      metadata: {
        warranty: pending.warranty,
        confidence: pending.confidence,
        features: pending.features || [],
        specifications: pending.specifications || {},
      },
    };

    const { data, error } = await supabase
      .from("products")
      .insert(payload)
      .select();

    if (error) {
      console.error("DB INSERT FAILED", error);
      throw error;
    }

    // Only if DB insert succeeds, save to KV and mark approved
    await kv.set(`product:${productId}`, product);

    pending.status = "approved";

    if (adminNotes) {
      pending.adminNotes = adminNotes;
    }

    await kv.set(`pending-product:${pendingId}`, pending);

    console.log(
      `✅ Product approved: ${pending.name} → ${productId}`,
    );

  } catch (error) {
    console.error("DB INSERT FAILED", error);
    throw error;
  }
}

/**
 * Reject a pending product
 */
export async function rejectProduct(
  pendingId: string,
  adminNotes?: string,
): Promise<void> {
  const pending = (await kv.get(
    `pending-product:${pendingId}`,
  )) as PendingProduct;

  if (!pending) {
    throw new Error("Pending product not found");
  }

  // Update pending status
  pending.status = "rejected";
  pending.adminNotes = adminNotes || pending.adminNotes;
  await kv.set(`pending-product:${pendingId}`, pending);

  console.log(`❌ Product rejected: ${pending.name}`);
}

/**
 * Get all notifications
 */
export async function getNotifications(): Promise<any[]> {
  const notifications = await kv.getByPrefix("notification:");
  return notifications.sort(
    (a: any, b: any) =>
      new Date(b.timestamp).getTime() -
      new Date(a.timestamp).getTime(),
  );
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(
  notificationId: string,
): Promise<void> {
  const notification = await kv.get(
    `notification:${notificationId}`,
  );
  if (notification) {
    notification.read = true;
    await kv.set(
      `notification:${notificationId}`,
      notification,
    );
  }
}

/**
 * COUPON MANAGEMENT - AI discovers and suggests coupons
 */

interface PendingCoupon {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  description: string;
  minPurchase?: number;
  maxDiscount?: number;
  expiryDate: string;
  usageLimit?: number;
  applicableCategories?: string[];
  applicableBrands?: string[];
  couponType:
    | "calendar"
    | "brand"
    | "spending-threshold"
    | "festive"
    | "new-customer"
    | "category";
  activeDays?: string[]; // For day-specific coupons like "Sunday"
  startDate?: string; // For festive/occasion coupons
  reason: string;
  profitMargin: string; // Explanation of how this maintains profit
  confidence: number;
  discoveredAt: string;
  status: "pending" | "approved" | "rejected";
  adminNotes?: string;
}

// Helper to detect upcoming festivals and occasions
function getUpcomingOccasions(
  now: Date,
): Array<{ name: string; date: Date; code: string }> {
  const year = now.getFullYear();
  const month = now.getMonth();

  const occasions = [];

  // Christmas (December 25)
  if (month >= 10) {
    occasions.push({
      name: "Christmas",
      date: new Date(year, 11, 25),
      code: "XMAS",
    });
  }

  // New Year (January 1)
  if (month === 11 || month === 0) {
    occasions.push({
      name: "New Year",
      date: new Date(month === 11 ? year + 1 : year, 0, 1),
      code: "NEWYEAR",
    });
  }

  // Black Friday (4th Friday of November)
  if (month >= 9 && month <= 10) {
    const nov = new Date(year, 10, 1);
    const firstFriday = ((5 - nov.getDay() + 7) % 7) + 1;
    occasions.push({
      name: "Black Friday",
      date: new Date(year, 10, firstFriday + 21),
      code: "BLACKFRIDAY",
    });
  }

  // Cyber Monday (Monday after Black Friday)
  if (month >= 9 && month <= 10) {
    const nov = new Date(year, 10, 1);
    const firstFriday = ((5 - nov.getDay() + 7) % 7) + 1;
    occasions.push({
      name: "Cyber Monday",
      date: new Date(year, 10, firstFriday + 24),
      code: "CYBERMON",
    });
  }

  // Summer Sale (June-August)
  if (month >= 4 && month <= 7) {
    occasions.push({
      name: "Summer Sale",
      date: new Date(year, 5, 1),
      code: "SUMMER",
    });
  }

  return occasions;
}

async function generateSmartCoupons(): Promise<
  PendingCoupon[]
> {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
  const thirtyDaysLater = new Date(
    now.getTime() + 30 * 24 * 60 * 60 * 1000,
  );
  const sevenDaysLater = new Date(
    now.getTime() + 7 * 24 * 60 * 60 * 1000,
  );
  const sixtyDaysLater = new Date(
    now.getTime() + 60 * 24 * 60 * 60 * 1000,
  );

  const coupons: PendingCoupon[] = [];

  // 1. SUNDAY SPECIAL (Calendar-based)
  coupons.push({
    id: `pending-coupon-${Date.now()}-1`,
    code: "SUNDAY10",
    discountType: "percentage",
    discountValue: 10,
    description: "Sunday Special - 10% off all orders",
    minPurchase: 50,
    maxDiscount: 50,
    activeDays: ["Sunday"],
    expiryDate: thirtyDaysLater.toISOString(),
    usageLimit: 1000,
    couponType: "calendar",
    reason:
      "Calendar-based: Sundays typically have lower traffic. 10% discount drives weekend sales.",
    profitMargin:
      "Max discount capped at $50. With 30-40% product margins, store keeps 20-30% profit even after discount.",
    confidence: 92,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  // 2. WEEKEND WARRIOR (Calendar-based)
  coupons.push({
    id: `pending-coupon-${Date.now()}-2`,
    code: "WEEKEND15",
    discountType: "percentage",
    discountValue: 15,
    description:
      "Weekend Special - 15% off on Saturday & Sunday",
    minPurchase: 100,
    maxDiscount: 75,
    activeDays: ["Saturday", "Sunday"],
    expiryDate: thirtyDaysLater.toISOString(),
    usageLimit: 500,
    couponType: "calendar",
    reason:
      "Weekend traffic boost: Targets leisure shoppers with higher purchase intent.",
    profitMargin:
      "Min purchase $100, max discount $75. Average order value increase compensates for discount.",
    confidence: 88,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  // 3. HIGH SPENDER REWARD (Spending threshold)
  coupons.push({
    id: `pending-coupon-${Date.now()}-3`,
    code: "VIP500",
    discountType: "percentage",
    discountValue: 5,
    description: "VIP Discount - 5% off orders $500+",
    minPurchase: 500,
    maxDiscount: 100,
    expiryDate: sixtyDaysLater.toISOString(),
    usageLimit: 200,
    couponType: "spending-threshold",
    reason:
      "High-value customer retention: Small percentage on large orders maintains profit while rewarding loyalty.",
    profitMargin:
      "5% discount on $500+ order = $25 saved. Bulk purchase margins (35-40%) ensure $150+ profit per order.",
    confidence: 95,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  // 4. MEGA SPENDER (Spending threshold)
  coupons.push({
    id: `pending-coupon-${Date.now()}-4`,
    code: "MEGA1000",
    discountType: "fixed",
    discountValue: 75,
    description: "Mega Saver - $75 off orders $1000+",
    minPurchase: 1000,
    expiryDate: sixtyDaysLater.toISOString(),
    usageLimit: 100,
    couponType: "spending-threshold",
    reason:
      "Premium order incentive: $75 discount on $1000+ encourages bulk purchases from serious gamers.",
    profitMargin:
      "$75 off $1000 = 7.5% discount. On high-value orders, margins are 35-40%, leaving 27.5-32.5% profit.",
    confidence: 90,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  // 5. BRAND LOYALTY (Brand-based)
  coupons.push({
    id: `pending-coupon-${Date.now()}-5`,
    code: "RAZER18",
    discountType: "percentage",
    discountValue: 18,
    description: "Razer Week - 18% off all Razer products",
    minPurchase: 80,
    maxDiscount: 90,
    applicableBrands: ["Razer"],
    expiryDate: sevenDaysLater.toISOString(),
    usageLimit: 250,
    couponType: "brand",
    reason:
      "Brand partnership: Razer products have premium pricing. 18% discount attracts enthusiasts while maintaining margin.",
    profitMargin:
      "Premium brands have 40-45% margins. After 18% discount, 22-27% profit remains.",
    confidence: 87,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  // 6. CORSAIR EXCLUSIVE (Brand-based)
  coupons.push({
    id: `pending-coupon-${Date.now()}-6`,
    code: "CORSAIR20",
    discountType: "percentage",
    discountValue: 20,
    description: "Corsair Exclusive - 20% off Corsair gear",
    minPurchase: 100,
    maxDiscount: 100,
    applicableBrands: ["Corsair"],
    expiryDate: sevenDaysLater.toISOString(),
    usageLimit: 200,
    couponType: "brand",
    reason:
      "Category leader promotion: Corsair keyboards/peripherals move fast with discounts.",
    profitMargin:
      "Corsair margins 38-42%. With 20% discount, 18-22% profit maintained.",
    confidence: 89,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  // 7. CATEGORY BOOST (Category-based)
  coupons.push({
    id: `pending-coupon-${Date.now()}-7`,
    code: "HEADSET12",
    discountType: "percentage",
    discountValue: 12,
    description: "Gaming Audio - 12% off all headsets",
    minPurchase: 75,
    maxDiscount: 60,
    applicableCategories: ["Headsets"],
    expiryDate: thirtyDaysLater.toISOString(),
    usageLimit: 300,
    couponType: "category",
    reason:
      "High-margin category: Headsets have 45-50% margins, perfect for modest discount promotions.",
    profitMargin:
      "Headset margins 45-50%. After 12% discount, 33-38% profit per sale.",
    confidence: 91,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  // 8. FESTIVE/OCCASION COUPONS (Dynamic based on upcoming events)
  const occasions = getUpcomingOccasions(now);
  if (occasions.length > 0) {
    const occasion = occasions[0]; // Use the nearest occasion

    coupons.push({
      id: `pending-coupon-${Date.now()}-8`,
      code: `${occasion.code}25`,
      discountType: "percentage",
      discountValue: 25,
      description: `${occasion.name} Sale - 25% off sitewide`,
      minPurchase: 100,
      maxDiscount: 150,
      startDate: new Date(
        occasion.date.getTime() - 7 * 24 * 60 * 60 * 1000,
      ).toISOString(), // Start 7 days before
      expiryDate: new Date(
        occasion.date.getTime() + 3 * 24 * 60 * 60 * 1000,
      ).toISOString(), // End 3 days after
      usageLimit: 1000,
      couponType: "festive",
      reason: `${occasion.name} promotion: Major shopping events justify higher discounts. Sales volume compensates for margin reduction.`,
      profitMargin:
        "25% discount with $150 cap. Holiday volume (3-5x normal) and min $100 purchase ensures profitability through scale.",
      confidence: 94,
      discoveredAt: now.toISOString(),
      status: "pending",
    });
  }

  // 9. NEW CUSTOMER ACQUISITION
  coupons.push({
    id: `pending-coupon-${Date.now()}-9`,
    code: "WELCOME20",
    discountType: "percentage",
    discountValue: 20,
    description:
      "First-time Customer - 20% off your first order",
    minPurchase: 60,
    maxDiscount: 80,
    expiryDate: sixtyDaysLater.toISOString(),
    usageLimit: 1000,
    couponType: "new-customer",
    reason:
      "Customer acquisition: First purchase discount builds loyalty. Lifetime value justifies initial margin sacrifice.",
    profitMargin:
      "Customer lifetime value: $500+ over 2 years. 20% first-order discount is customer acquisition cost.",
    confidence: 93,
    discoveredAt: now.toISOString(),
    status: "pending",
  });

  return coupons;
}

export async function discoverCoupons(): Promise<{
  discovered: number;
  queued: number;
  duplicates: number;
}> {
  console.log("🤖 AI Agent: Starting coupon discovery...");

  const discoveredCoupons = await generateSmartCoupons();

  // Get existing coupons to check for duplicates
  const existingCoupons = await kv.getByPrefix("coupon:");
  const existingPendingCoupons = await kv.getByPrefix(
    "pending-coupon:",
  );

  const existingCouponCodes = new Set<string>();
  existingCoupons.forEach((c: any) =>
    existingCouponCodes.add(c.code.toLowerCase()),
  );
  existingPendingCoupons.forEach((c: any) =>
    existingCouponCodes.add(c.code.toLowerCase()),
  );

  let queuedCount = 0;
  let duplicateCount = 0;

  for (const coupon of discoveredCoupons) {
    try {
      if (existingCouponCodes.has(coupon.code.toLowerCase())) {
        console.log(
          `⚠️ DUPLICATE COUPON SKIPPED: ${coupon.code}`,
        );
        duplicateCount++;
        continue;
      }

      await kv.set(`pending-coupon:${coupon.id}`, coupon);
      existingCouponCodes.add(coupon.code.toLowerCase());
      queuedCount++;
      console.log(
        `✅ Queued coupon: ${coupon.code} - ${coupon.description}`,
      );
    } catch (error) {
      console.error(
        `❌ Failed to queue coupon: ${coupon.code}`,
        error,
      );
    }
  }

  // Create notification for admin
  const notification = {
    id: `notification-${Date.now()}`,
    type: "new_coupons_discovered",
    title: `🎟️ AI Agent: ${queuedCount} Smart Coupons Suggested`,
    message: `The AI agent has suggested ${queuedCount} strategic coupons based on market analysis.`,
    count: queuedCount,
    timestamp: new Date().toISOString(),
    read: false,
    actionUrl: "/admin/ai-coupons",
  };

  await kv.set(`notification:${notification.id}`, notification);

  console.log("🤖 AI Agent: Coupon discovery completed");
  console.log(
    `   Discovered: ${discoveredCoupons.length} coupons`,
  );
  console.log(`   Queued: ${queuedCount} coupons`);
  console.log(
    `   Duplicates Skipped: ${duplicateCount} coupons`,
  );

  return {
    discovered: discoveredCoupons.length,
    queued: queuedCount,
    duplicates: duplicateCount,
  };
}

export async function getPendingCoupons(): Promise<
  PendingCoupon[]
> {
  try {
    const pendingCoupons = await kv.getByPrefix(
      "pending-coupon:",
    );
    if (!Array.isArray(pendingCoupons)) {
      console.error(
        "getPendingCoupons: Expected array, got:",
        typeof pendingCoupons,
      );
      return [];
    }
    return pendingCoupons.filter(
      (c: PendingCoupon) => c && c.status === "pending",
    );
  } catch (error) {
    console.error("Error in getPendingCoupons:", error);
    throw new Error(
      `Failed to retrieve pending coupons from database: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export async function approveCoupon(
  pendingId: string,
  adminNotes?: string,
): Promise<void> {
  const pendingCoupon = await kv.get(
    `pending-coupon:${pendingId}`,
  );

  if (!pendingCoupon) {
    throw new Error("Pending coupon not found");
  }

  // Update pending coupon status
  pendingCoupon.status = "approved";
  pendingCoupon.adminNotes = adminNotes;
  await kv.set(`pending-coupon:${pendingId}`, pendingCoupon);

  // Create actual coupon in the store
  const coupon = {
    id: `coupon-${Date.now()}`,
    code: pendingCoupon.code,
    discountType: pendingCoupon.discountType,
    discountValue: pendingCoupon.discountValue,
    description: pendingCoupon.description,
    minPurchase: pendingCoupon.minPurchase || 0,
    maxDiscount: pendingCoupon.maxDiscount,
    expiryDate: pendingCoupon.expiryDate,
    usageLimit: pendingCoupon.usageLimit,
    usageCount: 0,
    active: true,
    applicableCategories: pendingCoupon.applicableCategories,
    applicableBrands: pendingCoupon.applicableBrands,
    createdBy: "AI Agent",
    createdAt: new Date().toISOString(),
  };

  await kv.set(`coupon:${coupon.id}`, coupon);
  console.log(
    `✅ Coupon approved and activated: ${coupon.code}`,
  );
}

export async function rejectCoupon(
  pendingId: string,
  adminNotes?: string,
): Promise<void> {
  const pendingCoupon = await kv.get(
    `pending-coupon:${pendingId}`,
  );

  if (!pendingCoupon) {
    throw new Error("Pending coupon not found");
  }

  pendingCoupon.status = "rejected";
  pendingCoupon.adminNotes = adminNotes;
  await kv.set(`pending-coupon:${pendingId}`, pendingCoupon);
  console.log(`❌ Coupon rejected: ${pendingCoupon.code}`);
}