/**
 * migrateCatalog.ts
 *
 * Migrates all hardcoded products from Shop.tsx into Supabase.
 * Resolves brand_id and category_id by name lookup.
 * Inserts product_specs and product_images.
 * Skips products that already exist by name.
 *
 * HOW TO RUN:
 *   Import and call migrateFullCatalog() from a temporary button in App.tsx
 *   or from any component. Check the browser console for progress logs.
 *
 *   Example (in App.tsx or any component):
 *     import { migrateFullCatalog } from '../utils/migrateCatalog';
 *     await migrateFullCatalog();
 */

const API_BASE = "https://estallwaietqisfobttt.supabase.co/rest/v1";
const ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk";

const headers = {
  apikey: ANON_KEY,
  Authorization: `Bearer ${ANON_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function fetchAll(table: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/${table}?select=*`, { headers });
  if (!res.ok) throw new Error(`Failed to fetch ${table}: ${await res.text()}`);
  return res.json();
}

async function insert(table: string, payload: object): Promise<any> {
  const res = await fetch(`${API_BASE}/${table}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Insert into ${table} failed (${res.status}): ${text}`);
  const data = JSON.parse(text);
  return Array.isArray(data) ? data[0] : data;
}

// ─── Catalog ────────────────────────────────────────────────────────────────

interface CatalogProduct {
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  description: string;
  stock: number;
  available: boolean;
  brand?: string;
  features?: string[];
  specifications?: Record<string, string>;
  inTheBox?: string[];
  warranty?: string;
  compatibility?: string[];
  highlights?: string[];
}

const catalog: CatalogProduct[] = [
  { name: "ROG Azoth", price: 129.99, imageUrl: "https://dlcdnwebimgs.asus.com/files/media/2C7F3DE4-F638-4ED3-8A25-83ABBBFF5F3F/v1/img/video/ROG-Azoth-unboxing-video-thumbnail.jpg", category: "Keyboards", description: "The ROG Azoth is a premium mechanical keyboard with a customizable OLED display, gasket mount design, and top-tier switches for ultimate performance.", stock: 50, available: true, brand: "ASUS ROG", specifications: { Brand: "ASUS ROG", Model: "ROG Azoth", "Switch Type": "ROG NX Mechanical (Hot-swappable)", Layout: "75% Compact (84 keys)", Connectivity: "Tri-mode (2.4GHz, Bluetooth 5.1, USB-C)", "Battery Life": "Up to 900 hours (Bluetooth)", "Polling Rate": "1000Hz (Wired), 125Hz (Wireless)", "RGB Lighting": "Per-key RGB with Aura Sync", Keycaps: "PBT Doubleshot", Cable: "Detachable USB-C braided cable", Weight: "1.1kg", Dimensions: "326 x 138 x 40mm" }, warranty: "2-year international warranty with premium support" },
  { name: "Logitech G Pro X TKL", price: 89.99, imageUrl: "https://i.ytimg.com/vi/HCH89Y0wQl4/maxresdefault.jpg", category: "Keyboards", description: "A high-performance tenkeyless keyboard designed for pro gamers. Features swappable switches, LIGHTSYNC RGB, and durable build quality.", stock: 50, available: true, brand: "Logitech G", specifications: { Brand: "Logitech G", Model: "G Pro X TKL", "Switch Type": "GX Mechanical (Hot-swappable)", Layout: "Tenkeyless (87 keys)", Connectivity: "USB-C Wired", "Polling Rate": "1000Hz", "RGB Lighting": "Per-key LIGHTSYNC RGB", Keycaps: "PBT", Cable: "Detachable USB-C (1.8m)", Weight: "980g", Dimensions: "361 x 153 x 34mm", "Key Rollover": "N-key rollover (NKRO)" }, warranty: "2-year limited hardware warranty" },
  { name: "ASUS ROG Gladius III", price: 49.99, imageUrl: "https://dlcdnwebimgs.asus.com/files/media/EE439FEA-4235-4FAB-B716-3013D4580D2A/V1/img/main/video-1.jpg", category: "Mice", description: "A premium gaming mouse with ultra-fast optical switches, ergonomic design, and swappable switches for customization.", stock: 50, available: true, brand: "ASUS ROG", specifications: { Brand: "ASUS ROG", Model: "ROG Gladius III", Sensor: "Pixart PAW3370 Optical", "DPI Range": "100 - 26,000 DPI", "Polling Rate": "Up to 1000Hz", Buttons: "6 programmable buttons", Cable: "Paracord cable (2m)", "RGB Lighting": "Aura Sync RGB", Weight: "79g (without cable)", Dimensions: "127 x 67 x 45mm", "Grip Style": "Ergonomic right-handed" }, warranty: "2-year international warranty" },
  { name: "Razer DeathAdder V3 Pro", price: 59.99, imageUrl: "https://i.ytimg.com/vi/PkRmgEs7QD0/maxresdefault.jpg", category: "Mice", description: "A lightweight wireless gaming mouse with Focus Pro 30K Optical Sensor, ergonomic shape, and HyperSpeed wireless technology.", stock: 50, available: true, brand: "Razer", specifications: { Brand: "Razer", Model: "DeathAdder V3 Pro", Sensor: "Focus Pro 30K Optical", "DPI Range": "Up to 30,000 DPI", "Polling Rate": "1000Hz", Connectivity: "HyperSpeed Wireless + USB-C Wired", "Battery Life": "Up to 90 hours", Buttons: "8 programmable buttons", Weight: "63g", Dimensions: "128 x 68 x 44mm", Cable: "Razer Speedflex Cable (USB-C)" }, warranty: "2-year manufacturer warranty" },
  { name: "ASUS ROG Swift OLED", price: 299.99, imageUrl: "https://i.ytimg.com/vi/OUHN7CAX2tM/maxresdefault.jpg", category: "Monitors", description: "A cutting-edge OLED gaming monitor with ultra-fast response time, 144Hz refresh rate, and HDR support.", stock: 50, available: true, brand: "ASUS ROG" },
  { name: "Sony DualSense Edge", price: 199.99, imageUrl: "https://i.ytimg.com/vi_webp/86NQplr16is/maxresdefault.webp", category: "Controllers", description: "The Sony DualSense Edge is a high-performance customizable controller for PlayStation 5, offering enhanced ergonomics, adjustable triggers, and modular stick components for pro-level gaming.", stock: 50, available: true, brand: "Sony" },
  { name: "SteelSeries Apex Pro TKL", price: 129.99, imageUrl: "https://cdn.mos.cms.futurecdn.net/w8skZGMswxNDphVvE8oWwe-1200-80.jpg", category: "Keyboards", description: "Features adjustable OmniPoint switches for customizable actuation, an OLED display, and premium build quality.", stock: 50, available: true, brand: "SteelSeries" },
  { name: "ROG Claymore II", price: 89.99, imageUrl: "https://i.ytimg.com/vi/pZ3fIVXF_dI/maxresdefault.jpg", category: "Keyboards", description: "A modular mechanical keyboard with wireless capability, customizable keys, and a detachable numpad.", stock: 50, available: true, brand: "ASUS ROG" },
  { name: "ROG Strix Scope RX", price: 89.99, imageUrl: "https://dlcdnwebimgs.asus.com/files/media/E8ACD830-BEE5-4EC2-A035-437FF86731E4/img/fal/ROG%20Strix%20Scope%20RX%20IP57.png", category: "Keyboards", description: "A durable mechanical keyboard with optical switches, customizable RGB lighting, and IP57 water resistance.", stock: 50, available: true, brand: "ASUS ROG" },
  { name: "ASUS ROG Keris Wireless", price: 49.99, imageUrl: "https://i.ytimg.com/vi/EewuEtob60o/maxresdefault.jpg", category: "Mice", description: "A lightweight wireless gaming mouse with precision optical sensor, ergonomic design, and swappable micro switches.", stock: 50, available: true, brand: "ASUS ROG" },
  { name: "Razer Wolverine V2 Pro", price: 149.99, imageUrl: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/667c17181051001.65153cebc45a1.png", category: "Accessories", description: "The Razer Wolverine V2 Pro is an elite gaming controller featuring remappable buttons, mecha-tactile action buttons, and Razer HyperTrigger for competitive edge in esports.", stock: 50, available: true, brand: "Razer" },
  { name: "ASUS ROG Chakram X", price: 159.99, imageUrl: "https://i.ytimg.com/vi/uDfWT8h4y3M/maxresdefault.jpg", category: "Mice", description: "ASUS ROG Chakram X is a premium wireless gaming mouse with a built-in joystick, adjustable DPI, and optical switches for ultra-responsive gameplay.", stock: 50, available: true, brand: "ASUS ROG" },
  { name: "ASUS ROG Fusion II 500", price: 179.99, imageUrl: "https://i.ytimg.com/vi/83RW6pNqL-0/maxresdefault.jpg", category: "Headsets", description: "The ASUS ROG Fusion II 500 is a high-fidelity gaming headset with AI noise-canceling microphone, immersive surround sound, and ergonomic ear cushions for long gaming sessions.", stock: 50, available: true, brand: "ASUS ROG" },
  { name: "Sony INZONE M9 II", price: 899.99, imageUrl: "https://i.ytimg.com/vi/gwhhOrRlS00/hq720.jpg", category: "Monitors", description: "The Sony INZONE M9 II is a premium gaming monitor with 4K resolution, 144Hz refresh rate, HDR support, and NVIDIA G-Sync for a flawless gaming experience.", stock: 50, available: true, brand: "Sony" },
  { name: "SCUF Instinct Pro", price: 229.99, imageUrl: "https://i.ytimg.com/vi/wWSzZQBzbos/maxresdefault.jpg", category: "Accessories", description: "The SCUF Instinct Pro is a high-end gaming controller for Xbox and PC, featuring remappable paddles, adjustable triggers, and enhanced grip for superior performance.", stock: 50, available: true, brand: "SCUF" },
  { name: "Logitech G Pro X Superlight 2", price: 159.99, imageUrl: "https://i.ytimg.com/vi/gdfqvCcpciI/maxresdefault.jpg", category: "Mice", description: "The Logitech G Pro X Superlight 2 is an ultra-lightweight wireless gaming mouse with HERO 25K sensor, zero-additive PTFE feet, and pro-grade performance.", stock: 50, available: true, brand: "Logitech G" },
  { name: "Sony INZONE H9", price: 299.99, imageUrl: "https://images.squarespace-cdn.com/content/v1/62d8fdd58926e80bb016e15f/1659892032027-BTN0B3H3YGMJKZXITRE1/h903.jpeg", category: "Headsets", description: "A premium wireless gaming headset with 3D spatial audio, noise cancellation, and long battery life.", stock: 50, available: true, brand: "Sony" },
  { name: "Sony PS VR2", price: 39.99, imageUrl: "https://www.rollingstone.com/wp-content/uploads/2023/02/PSVR2_Featured.png", category: "Accessories", description: "A next-generation virtual reality headset designed for PlayStation 5, featuring 4K HDR visuals and eye-tracking technology.", stock: 50, available: true, brand: "Sony" },
  { name: "ASUS ROG Delta S Wireless", price: 199.99, imageUrl: "https://i.ytimg.com/vi/t4qyQnk4GZ0/maxresdefault.jpg", category: "Headsets", description: "ASUS ROG Delta S Wireless is a top-tier gaming headset featuring lossless 2.4GHz connectivity, AI noise cancellation, and immersive hi-fi audio quality.", stock: 50, available: true, brand: "ASUS ROG" },
  { name: "Xbox Elite Series 2", price: 179.99, imageUrl: "https://i.ytimg.com/vi/CGt6BnOLUnc/hq720.jpg", category: "Accessories", description: "The Microsoft Xbox Elite Series 2 Wireless Controller is designed for competitive gamers, featuring adjustable tension thumbsticks, shorter hair trigger locks, and interchangeable components for a customized gaming experience.", stock: 50, available: true, brand: "Microsoft" },
  { name: "Razer Raptor 27", price: 699.99, imageUrl: "https://uploads-us-west-2.insided.com/razer-us/attachment/531766_18169eb51c48d28f43abe018bb1fb1ab.png", category: "Monitors", description: "The Razer Raptor 27 is a high-performance gaming monitor with a 165Hz refresh rate, HDR400 support, and ultra-low motion blur for smooth gameplay.", stock: 50, available: true, brand: "Razer" },
  { name: "SteelSeries Arctis Nova Pro", price: 349.99, imageUrl: "https://www.vortez.net/news_file/25931_steelseries-arctis-nova-pro-wireless-white-for-xbox-and-ps5.jpg", category: "Headsets", description: "The SteelSeries Arctis Nova Pro is a wireless gaming headset with active noise cancellation, premium audio drivers, and 360-degree spatial sound.", stock: 50, available: true, brand: "SteelSeries" },
  { name: "Razer BlackShark V2 Pro", price: 179.99, imageUrl: "https://assets2.razerzone.com/images/pnx.assets/0de78efe3441114d8a92590145fff4c8/razer-blackshark-v2-pro-2023_ogimage-1200x630.jpg", category: "Headsets", description: "The Razer BlackShark V2 Pro is a wireless esports headset with THX Spatial Audio, HyperClear supercardioid mic, and memory foam ear cushions for comfort.", stock: 50, available: true, brand: "Razer" },
  { name: "Meta Quest 3", price: 499.99, imageUrl: "https://www.livemint.com/lm-img/img/2023/06/02/600x338/meta_q3_1685698069565_1685698081212.jpg", category: "VR Headsets", description: "The Meta Quest 3 is an advanced standalone VR headset featuring high-resolution mixed reality, improved processing power, and a slimmer design for immersive gaming.", stock: 20, available: true, brand: "Meta" },
  { name: "Corsair K70 RGB Pro", price: 169.99, imageUrl: "https://images.unsplash.com/photo-1656711081969-9d16ebc2d210?w=1080", category: "Keyboards", description: "Premium mechanical gaming keyboard with Cherry MX switches, per-key RGB lighting, tournament switch, and durable aluminum frame for competitive gaming.", stock: 50, available: true, brand: "Corsair", specifications: { Brand: "Corsair", Model: "K70 RGB Pro", "Switch Type": "Cherry MX (Red/Speed/Brown)", Layout: "Full-size (104 keys)", Connectivity: "USB 2.0 Type-A", "Polling Rate": "1000Hz", "RGB Lighting": "Per-key RGB with iCUE", Keycaps: "ABS Double-shot", Cable: "Braided USB cable (1.8m)", Weight: "1.2kg", Dimensions: "440 x 166 x 38mm", Durability: "50 million keystrokes" }, warranty: "2-year warranty with 24/7 customer support" },
  { name: "Logitech G502 X Plus", price: 159.99, imageUrl: "https://images.unsplash.com/photo-1616296425622-4560a2ad83de?w=1080", category: "Mice", description: "Advanced wireless gaming mouse with HERO 25K sensor, LIGHTFORCE hybrid switches, and LIGHTSYNC RGB. Features 13 programmable buttons and up to 120 hours of battery life.", stock: 50, available: true, brand: "Logitech G", specifications: { Brand: "Logitech G", Model: "G502 X Plus", Sensor: "HERO 25K Optical", "DPI Range": "100 - 25,600 DPI", "Polling Rate": "1000Hz", Connectivity: "LIGHTSPEED Wireless + USB-C", "Battery Life": "Up to 120 hours", Buttons: "13 programmable buttons", Weight: "102g", Dimensions: "131 x 79 x 42mm", Cable: "USB-C to USB-A charging cable" }, warranty: "2-year limited hardware warranty" },
  { name: "HyperX Cloud Alpha Wireless", price: 199.99, imageUrl: "https://images.unsplash.com/photo-1629429407756-4a7703614972?w=1080", category: "Headsets", description: "Wireless gaming headset with industry-leading 300-hour battery life, dual chamber drivers for immersive audio, and DTS Headphone:X spatial audio technology.", stock: 50, available: true, brand: "HyperX", specifications: { Brand: "HyperX", Model: "Cloud Alpha Wireless", Driver: "Dual Chamber 50mm", "Frequency Response": "15Hz - 21kHz", Connectivity: "2.4GHz Wireless", "Battery Life": "Up to 300 hours", Microphone: "Detachable noise-cancelling", Weight: "318g", Cable: "USB-C charging cable", Compatibility: "PC, PS5, PS4, Switch" }, warranty: "2-year warranty" },
  { name: "HyperX Fury S Pro", price: 34.99, imageUrl: "https://images.unsplash.com/photo-1585920132811-81503adbc0c3?w=800", category: "Accessories", description: "Professional gaming mouse pad with anti-fray stitching.", stock: 50, available: true, brand: "HyperX" },
  { name: "Samsung Odyssey Neo G8", price: 1199.99, imageUrl: "https://images.unsplash.com/photo-1616763355548-1b606f439f86?w=800", category: "Monitors", description: "32-inch 4K curved gaming monitor with 240Hz refresh rate and Quantum Mini-LED technology.", stock: 50, available: true, brand: "Samsung" },
  { name: "Samsung Odyssey Ark", price: 2999.99, imageUrl: "https://images.unsplash.com/photo-1585509133301-4bbf1d2cd6f4?w=800", category: "Monitors", description: "55-inch curved cockpit gaming screen with rotating display and Quantum Matrix technology.", stock: 50, available: true, brand: "Samsung" },
  { name: "SCUF Reflex Pro", price: 259.99, imageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800", category: "Controllers", description: "High-performance PS5 controller with adaptive triggers and customizable paddles.", stock: 50, available: true, brand: "SCUF" },
  { name: "SCUF Envision Pro", price: 279.99, imageUrl: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=800", category: "Controllers", description: "Premium wired gaming controller for PC with instant triggers and remappable buttons.", stock: 50, available: true, brand: "SCUF" },
  { name: "Xbox Wireless Headset", price: 99.99, imageUrl: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcf?w=800", category: "Headsets", description: "Official Xbox wireless gaming headset with spatial audio and auto-mute.", stock: 50, available: true, brand: "Microsoft" },
  { name: "Xbox Adaptive Controller", price: 89.99, imageUrl: "https://images.unsplash.com/photo-1612835362596-343b3f7891e6?w=800", category: "Controllers", description: "Unified hub for devices that makes gaming more accessible.", stock: 50, available: true, brand: "Microsoft" },
  { name: "Meta Quest 3 Elite Strap", price: 69.99, imageUrl: "https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=800", category: "Accessories", description: "Enhanced comfort strap with battery for extended VR gaming sessions.", stock: 50, available: true, brand: "Meta" },
  { name: "Meta Quest Pro", price: 999.99, imageUrl: "https://images.unsplash.com/photo-1626387346567-b34d4ddf4fa7?w=800", category: "Accessories", description: "Advanced VR headset with mixed reality capabilities and eye tracking for professional gaming.", stock: 50, available: true, brand: "Meta" },
  { name: "Secretlab OMEGA 2024", price: 469.99, imageUrl: "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800", category: "Gaming Chairs", description: "Premium gaming chair with NEO™ Hybrid Leatherette and built-in lumbar support.", stock: 50, available: true, brand: "Secretlab" },
  { name: "Secretlab Magnus Pro", price: 799.99, imageUrl: "https://images.unsplash.com/photo-1616627988732-e49115d59d42?w=800", category: "Gaming Desks", description: "Metal gaming desk with cable management system and customizable RGB lighting.", stock: 50, available: true, brand: "Secretlab" },
  { name: "FlexiSpot E8", price: 549.99, imageUrl: "https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?w=800", category: "Gaming Desks", description: "Standing desk with dual motor system and programmable height presets.", stock: 50, available: true, brand: "FlexiSpot" },
  { name: "FlexiSpot BS14", price: 249.99, imageUrl: "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800", category: "Gaming Chairs", description: "Ergonomic gaming chair with breathable mesh and 3D adjustable armrests.", stock: 50, available: true, brand: "FlexiSpot" },
  { name: "Elgato Stream Deck", price: 149.99, imageUrl: "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800", category: "Stream Decks", description: "15-key customizable controller for streaming with LCD keys and app integration.", stock: 50, available: true, brand: "Elgato" },
  { name: "Elgato Key Light", price: 199.99, imageUrl: "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?w=800", category: "Ring Lights", description: "Professional LED panel light with app control for streaming and content creation.", stock: 50, available: true, brand: "Elgato" },
  { name: "Samsung Odyssey G9", price: 1299.99, imageUrl: "https://images.unsplash.com/photo-1632064824547-e77c36851495?w=1080", category: "Monitors", description: "49-inch super ultra-wide curved gaming monitor with QLED technology, 240Hz refresh rate, 1ms response time, and G-Sync compatibility for the ultimate immersive gaming experience.", stock: 50, available: true, brand: "Samsung", specifications: { Brand: "Samsung", Model: "Odyssey G9", "Screen Size": "49 inches", Resolution: "5120 x 1440 (Dual QHD)", "Aspect Ratio": "32:9", Curvature: "1000R", "Refresh Rate": "240Hz", "Response Time": "1ms (GTG)", "Panel Type": "VA QLED", HDR: "HDR1000", Connectivity: "HDMI 2.0, DisplayPort 1.4, USB Hub", Weight: "14.1kg" }, warranty: "3-year manufacturer warranty" },
  { name: "Secretlab TITAN Evo 2024", price: 549.99, imageUrl: "https://images.unsplash.com/photo-1636487658609-28282bb5a3a0?w=1080", category: "Gaming Chairs", description: "Award-winning gaming chair with NEO™ Hybrid Leatherette, 4-way L-ADAPT™ lumbar support, and magnetic memory foam head pillow. Designed for 12+ hour gaming sessions.", stock: 50, available: true, brand: "Secretlab", specifications: { Brand: "Secretlab", Model: "TITAN Evo 2024", Material: "NEO™ Hybrid Leatherette", "Lumbar Support": "4-way L-ADAPT™", Recline: "Up to 165°", "Weight Capacity": "130kg (285 lbs)", Armrests: "4D adjustable", Wheelbase: "Aluminum (60mm wheels)", "Sizes Available": "Small, Regular, XL", Warranty: "5-year extended warranty" }, warranty: "5-year extended warranty on all parts" },
  { name: "FlexiSpot E7 Pro Plus", price: 699.99, imageUrl: "https://images.unsplash.com/photo-1594636797501-ef436e157819?w=1080", category: "Gaming Desks", description: "Premium electric standing desk with quad motors, smooth height adjustment (22-48 inches), anti-collision technology, and 4 memory presets.", stock: 50, available: true, brand: "FlexiSpot", specifications: { Brand: "FlexiSpot", Model: "E7 Pro Plus", Motors: "Quad-motor system", "Height Range": "22\" - 48\"", "Weight Capacity": "355 lbs (161kg)", Speed: "1.5 inches per second", "Desktop Width": "48\" - 80\"", "Frame Material": "Carbon steel", "Noise Level": "<45dB", "Memory Presets": "4 positions" }, warranty: "10-year warranty on frame, 5-year warranty on motors" },
  { name: "Razer Gigantus V2", price: 49.99, imageUrl: "https://images.unsplash.com/photo-1629429408209-1f912961dbd8?w=1080", category: "Desk Mats", description: "XXL textured micro-weave cloth gaming mouse pad designed for pixel-precise targeting and optimized tracking.", stock: 50, available: true, brand: "Razer", specifications: { Brand: "Razer", Model: "Gigantus V2 XXL", Size: "XXL (36\" x 17\")", Thickness: "4mm", Surface: "Textured micro-weave cloth", Base: "Anti-slip rubber", Edge: "Stitched", Weight: "680g" }, warranty: "2-year manufacturer warranty" },
  { name: "Elgato Facecam Pro", price: 299.99, imageUrl: "https://images.unsplash.com/photo-1619190324856-af3f6eb55601?w=1080", category: "Webcams", description: "Professional 4K60 webcam with Sony STARVIS sensor, advanced light correction, and raw uncompressed video output.", stock: 50, available: true, brand: "Elgato", specifications: { Brand: "Elgato", Model: "Facecam Pro", Resolution: "4K (3840 x 2160) at 60fps", Sensor: "Sony STARVIS CMOS", Lens: "Fixed focus, f/2.4 aperture", "Field of View": "82° diagonal", Connectivity: "USB 3.0 Type-C", Encoding: "Uncompressed", Mounting: "1/4\" tripod thread" }, warranty: "2-year warranty" },
  { name: "Razer DeathAdder V3", price: 69.99, imageUrl: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=800", category: "Mice", description: "Ultra-lightweight ergonomic gaming mouse with Focus Pro sensor.", stock: 50, available: true, brand: "Razer" },
  { name: "Razer BlackWidow V4", price: 179.99, imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800", category: "Keyboards", description: "Mechanical gaming keyboard with Green switches and Chroma RGB.", stock: 50, available: true, brand: "Razer" },
  { name: "Razer Kraken V3", price: 99.99, imageUrl: "https://images.unsplash.com/photo-1545127398-14699f92334b?w=800", category: "Headsets", description: "7.1 surround sound gaming headset with THX Spatial Audio.", stock: 50, available: true, brand: "Razer" },
  { name: "Razer Firefly V2", price: 59.99, imageUrl: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=800", category: "Desk Mats", description: "Hard gaming mouse mat with customizable Chroma RGB lighting.", stock: 50, available: true, brand: "Razer" },
  { name: "Corsair Dark Core RGB", price: 89.99, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800", category: "Mice", description: "Wireless gaming mouse with Qi charging and 18,000 DPI.", stock: 50, available: true, brand: "Corsair" },
  { name: "Corsair HS80 RGB", price: 129.99, imageUrl: "https://images.unsplash.com/photo-1599669454699-248893623440?w=800", category: "Headsets", description: "Premium wireless gaming headset with Dolby Atmos.", stock: 50, available: true, brand: "Corsair" },
  { name: "Corsair MM700 RGB", price: 69.99, imageUrl: "https://images.unsplash.com/photo-1593640495253-23196b27a87f?w=800", category: "Desk Mats", description: "Extended RGB gaming mouse pad with USB passthrough.", stock: 50, available: true, brand: "Corsair" },
  { name: "Logitech G Pro X", price: 149.99, imageUrl: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800", category: "Mice", description: "Ultra-lightweight wireless gaming mouse with HERO 25K sensor.", stock: 50, available: true, brand: "Logitech G" },
  { name: "Logitech G915 TKL", price: 229.99, imageUrl: "https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=800", category: "Keyboards", description: "Low-profile wireless mechanical gaming keyboard.", stock: 50, available: true, brand: "Logitech G" },
  { name: "Logitech G Pro X Wireless", price: 199.99, imageUrl: "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800", category: "Headsets", description: "Premium gaming headset with Blue VO!CE technology.", stock: 50, available: true, brand: "Logitech G" },
  { name: "Logitech G440", price: 39.99, imageUrl: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=800", category: "Desk Mats", description: "Hard polymer gaming mouse pad for precise movements.", stock: 50, available: true, brand: "Logitech G" },
  { name: "SteelSeries Rival 5", price: 59.99, imageUrl: "https://images.unsplash.com/photo-1601445638532-3c6f6c3aa1d6?w=800", category: "Mice", description: "Multi-genre gaming mouse with 9 programmable buttons.", stock: 50, available: true, brand: "SteelSeries" },
  { name: "SteelSeries Apex Pro", price: 199.99, imageUrl: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800", category: "Keyboards", description: "Adjustable mechanical gaming keyboard with OmniPoint switches.", stock: 50, available: true, brand: "SteelSeries" },
  { name: "SteelSeries QcK Heavy", price: 29.99, imageUrl: "https://images.unsplash.com/photo-1625957596528-f0ad89d1e6ec?w=800", category: "Desk Mats", description: "Extra-thick gaming mouse pad for ultimate comfort.", stock: 50, available: true, brand: "SteelSeries" },
  { name: "HyperX Pulsefire Haste", price: 49.99, imageUrl: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800", category: "Mice", description: "Ultra-lightweight honeycomb shell gaming mouse.", stock: 50, available: true, brand: "HyperX" },
  { name: "HyperX Alloy Origins", price: 109.99, imageUrl: "https://images.unsplash.com/photo-1563297007-0686b7003af7?w=800", category: "Keyboards", description: "Compact mechanical gaming keyboard with HyperX switches.", stock: 50, available: true, brand: "HyperX" },
  { name: "HyperX Cloud Alpha", price: 99.99, imageUrl: "https://images.unsplash.com/photo-1590658165737-15a047b7a742?w=800", category: "Headsets", description: "Award-winning gaming headset with dual chamber drivers.", stock: 50, available: true, brand: "HyperX" },
  { name: "NVIDIA RTX 4090", price: 1599.99, imageUrl: "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800", category: "Graphics Cards", description: "Flagship graphics card with 24GB GDDR6X, ray tracing, and DLSS 3.0.", stock: 15, available: true, brand: "NVIDIA" },
  { name: "AMD Radeon RX 7900 XTX", price: 999.99, imageUrl: "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=800", category: "Graphics Cards", description: "High-performance AMD GPU with 24GB GDDR6 memory.", stock: 20, available: true, brand: "AMD" },
  { name: "Intel Core i9-14900K", price: 589.99, imageUrl: "https://images.unsplash.com/photo-1555617981-dac3880eac6e?w=800", category: "Processors", description: "24-core processor with 6.0 GHz max turbo for extreme gaming.", stock: 30, available: true, brand: "Intel" },
  { name: "AMD Ryzen 9 7950X", price: 699.99, imageUrl: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=800", category: "Processors", description: "16-core, 32-thread CPU with 5.7 GHz boost clock.", stock: 25, available: true, brand: "AMD" },
  { name: "ASUS ROG Maximus Z790", price: 599.99, imageUrl: "https://images.unsplash.com/photo-1595006456565-a07e88d5f4a9?w=800", category: "Motherboards", description: "Premium ATX motherboard with DDR5, PCIe 5.0, and WiFi 6E.", stock: 20, available: true, brand: "ASUS ROG" },
  { name: "Corsair Vengeance DDR5 64GB", price: 279.99, imageUrl: "https://images.unsplash.com/photo-1541029071515-84cc54f84dc5?w=800", category: "RAM", description: "64GB (2x32GB) DDR5 6000MHz RGB RAM for high-end builds.", stock: 40, available: true, brand: "Corsair" },
  { name: "Samsung 990 Pro 2TB NVMe", price: 199.99, imageUrl: "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?w=800", category: "Storage", description: "Ultra-fast Gen 4 NVMe SSD with 7,450 MB/s read speeds.", stock: 50, available: true, brand: "Samsung" },
  { name: "Corsair RM1000x 1000W PSU", price: 189.99, imageUrl: "https://images.unsplash.com/photo-1609803384069-19f3e2a64c6f?w=800", category: "Power Supplies", description: "80+ Gold fully modular power supply for high-end systems.", stock: 30, available: true, brand: "Corsair" },
  { name: "NZXT H7 Flow RGB", price: 139.99, imageUrl: "https://images.unsplash.com/photo-1587202372583-49330a15584d?w=800", category: "PC Cases", description: "Mid-tower case with panoramic glass and RGB lighting.", stock: 25, available: true, brand: "NZXT" },
  { name: "Corsair iCUE H150i Elite", price: 189.99, imageUrl: "https://images.unsplash.com/photo-1612852098516-55d01c75769a?w=800", category: "Cooling Systems", description: "360mm AIO liquid cooler with RGB pump and fans.", stock: 35, available: true, brand: "Corsair" },
  { name: "Logitech StreamCam", price: 169.99, imageUrl: "https://images.unsplash.com/photo-1589395937772-c499e37c4b77?w=800", category: "Webcams", description: "1080p 60fps webcam with smart auto-framing and exposure.", stock: 40, available: true, brand: "Logitech G" },
  { name: "Elgato HD60 X", price: 199.99, imageUrl: "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=800", category: "Capture Cards", description: "4K60 HDR10 capture card with zero-lag passthrough.", stock: 30, available: true, brand: "Elgato" },
  { name: "Elgato Stream Deck MK.2", price: 149.99, imageUrl: "https://images.unsplash.com/photo-1600453423532-93347f02991a?w=800", category: "Stream Decks", description: "15 customizable LCD keys for streamlined content creation.", stock: 45, available: true, brand: "Elgato" },
  { name: "Elgato Key Light Air", price: 129.99, imageUrl: "https://images.unsplash.com/photo-1598327106026-d9521da673d1?w=800", category: "Ring Lights", description: "Edge-lit LED panel with 1400 lumens and WiFi control.", stock: 35, available: true, brand: "Elgato" },
  { name: "Elgato Green Screen", price: 159.99, imageUrl: "https://images.unsplash.com/photo-1611162618071-b39a2ec055fb?w=800", category: "Green Screens", description: "Collapsible chroma key panel for professional backgrounds.", stock: 25, available: true, brand: "Elgato" },
  { name: "HyperX QuadCast S", price: 159.99, imageUrl: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800", category: "Microphones", description: "RGB USB condenser mic with tap-to-mute and shock mount.", stock: 40, available: true, brand: "HyperX" },
  { name: "Blue Yeti X", price: 169.99, imageUrl: "https://images.unsplash.com/photo-1589003077984-894e133dabab?w=800", category: "Microphones", description: "Professional USB microphone with high-res LED metering.", stock: 35, available: true, brand: "Logitech G" },
  { name: "Secretlab TITAN Evo 2022", price: 549.99, imageUrl: "https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=800", category: "Gaming Chairs", description: "Premium gaming chair with magnetic memory foam head pillow.", stock: 20, available: true, brand: "Secretlab" },
  { name: "FlexiSpot E7 Pro", price: 599.99, imageUrl: "https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?w=800", category: "Gaming Desks", description: "Electric standing desk with dual motor and 355lb capacity.", stock: 15, available: true, brand: "FlexiSpot" },
  { name: "ErgoChair Pro", price: 399.99, imageUrl: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=800", category: "Gaming Chairs", description: "Ergonomic office chair with adjustable lumbar support.", stock: 30, available: true, brand: "Secretlab" },
  { name: "VIVO Dual Monitor Arm", price: 39.99, imageUrl: "https://images.unsplash.com/photo-1616587226157-48e49175ee20?w=800", category: "Monitor Arms", description: "Adjustable dual monitor mount for 13-27 inch screens.", stock: 50, available: true, brand: "VIVO" },
  { name: "Govee Glide RGBIC Wall Light", price: 89.99, imageUrl: "https://images.unsplash.com/photo-1595278069441-2cf29f8005a4?w=800", category: "RGB Lighting", description: "Modular wall-mounted RGB light bars with music sync.", stock: 40, available: true, brand: "Govee" },
  { name: "Corsair iCUE LS100", price: 79.99, imageUrl: "https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=800", category: "RGB Lighting", description: "Smart lighting starter kit with ambient PC backlighting.", stock: 35, available: true, brand: "Corsair" },
  { name: "Razer Extended Goliathus", price: 34.99, imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800", category: "Desk Mats", description: "XXL gaming mouse mat with textured micro-weave cloth.", stock: 60, available: true, brand: "Razer" },
  { name: "JOTO Cable Management", price: 12.99, imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800", category: "Cable Management", description: "Under-desk cable organizer tray for clean setups.", stock: 80, available: true, brand: "JOTO" },
  { name: "ASUS RT-AX86U Pro", price: 249.99, imageUrl: "https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=800", category: "Routers", description: "WiFi 6 gaming router with 5700 Mbps and mobile game mode.", stock: 25, available: true, brand: "ASUS ROG" },
  { name: "TP-Link 8-Port Gigabit Switch", price: 29.99, imageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800", category: "Network Switches", description: "Unmanaged 8-port Gigabit Ethernet switch.", stock: 50, available: true, brand: "TP-Link" },
  { name: "Cat 8 Ethernet Cable 10ft", price: 14.99, imageUrl: "https://images.unsplash.com/photo-1625514210825-46a9025d0d51?w=800", category: "Ethernet Cables", description: "40Gbps shielded RJ45 cable for high-speed gaming.", stock: 100, available: true, brand: "Cable Matters" },
  { name: "bHaptics TactSuit X40", price: 299.99, imageUrl: "https://images.unsplash.com/photo-1633613286991-611fe299c4be?w=800", category: "Haptic Feedback", description: "Haptic vest with 40 feedback points for VR immersion.", stock: 15, available: true, brand: "bHaptics" },
  { name: "SCUF Reflex Pro Console", price: 259.99, imageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800", category: "Console Controllers", description: "Customizable PS5 controller with remappable paddles.", stock: 25, available: true, brand: "SCUF" },
  { name: "PowerA Dual Charging Station", price: 29.99, imageUrl: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=800", category: "Controller Chargers", description: "Simultaneous dual controller charging dock for Xbox.", stock: 40, available: true, brand: "PowerA" },
  { name: "Sony PS5 Cooling Stand", price: 39.99, imageUrl: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800", category: "Console Stands", description: "Vertical stand with dual controller charging and cooling.", stock: 30, available: true, brand: "Sony" },
  { name: "Razer Kishi V2", price: 99.99, imageUrl: "https://images.unsplash.com/photo-1635514569146-9a9607ecf303?w=800", category: "Mobile Controllers", description: "Universal mobile gaming controller with low latency.", stock: 35, available: true, brand: "Razer" },
  { name: "Black Shark FunCooler 3 Pro", price: 49.99, imageUrl: "https://images.unsplash.com/photo-1598327106026-d9521da673d1?w=800", category: "Phone Cooling", description: "Magnetic phone cooler with RGB and 7-blade turbofan.", stock: 40, available: true, brand: "Black Shark" },
  { name: "PUBG Mobile Triggers L1R1", price: 9.99, imageUrl: "https://images.unsplash.com/photo-1533093818119-ac1fa47ea7a8?w=800", category: "Gaming Triggers", description: "Clip-on gaming triggers for mobile shooters.", stock: 100, available: true, brand: "Generic" },
  { name: "HyperX Wrist Rest", price: 19.99, imageUrl: "https://images.unsplash.com/photo-1587825140507-f363bbee5e7b?w=800", category: "Wrist Rests", description: "Cool gel memory foam wrist rest for keyboards.", stock: 60, available: true, brand: "HyperX" },
  { name: "Glorious GMMK Keycaps", price: 49.99, imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800", category: "Keycaps", description: "Premium PBT keycap set with shine-through legends.", stock: 45, available: true, brand: "Glorious" },
  { name: "Razer Mouse Bungee V3", price: 19.99, imageUrl: "https://images.unsplash.com/photo-1625923815189-c989ed8e0f5e?w=800", category: "Mouse Bungees", description: "Cable management with spring arm and weighted base.", stock: 50, available: true, brand: "Razer" },
  { name: "OXO Deep Cleaning Brush Set", price: 24.99, imageUrl: "https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=800", category: "Cleaning Kits", description: "Keyboard and electronics cleaning kit with tools.", stock: 70, available: true, brand: "OXO" },
];

// ─── Main Migration ──────────────────────────────────────────────────────────

export async function migrateFullCatalog(): Promise<void> {
  console.log("=== CATALOG MIGRATION START ===");
  console.log(`Total products to migrate: ${catalog.length}`);

  // 1. Load existing brands and categories from DB
  console.log("Fetching brands and categories from Supabase...");
  const [brands, categories, existingProducts] = await Promise.all([
    fetchAll("brands"),
    fetchAll("categories"),
    fetchAll("products"),
  ]);

  // Build lookup maps (case-insensitive by name)
  const brandMap = new Map<string, string>();
  for (const b of brands) {
    brandMap.set(b.name.toLowerCase(), b.id);
  }

  const categoryMap = new Map<string, string>();
  for (const c of categories) {
    categoryMap.set(c.name.toLowerCase(), c.id);
  }

  // Build set of existing product names to skip duplicates
  const existingNames = new Set<string>(
    existingProducts.map((p: any) => p.name?.toLowerCase().trim())
  );

  console.log(`Brands in DB: ${brands.length}`);
  console.log(`Categories in DB: ${categories.length}`);
  console.log(`Existing products in DB: ${existingProducts.length}`);

  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (const product of catalog) {
    const nameKey = product.name.toLowerCase().trim();

    // Skip if already exists
    if (existingNames.has(nameKey)) {
      console.log(`SKIP (duplicate): ${product.name}`);
      skipped++;
      continue;
    }

    const brandId = product.brand
      ? (brandMap.get(product.brand.toLowerCase()) ?? null)
      : null;

    const categoryId = product.category
      ? (categoryMap.get(product.category.toLowerCase()) ?? null)
      : null;

    if (!brandId) {
      console.warn(`WARN: No brand_id found for brand="${product.brand}" on product="${product.name}"`);
    }
    if (!categoryId) {
      console.warn(`WARN: No category_id found for category="${product.category}" on product="${product.name}"`);
    }

    try {
      // 2. Insert product
      const productPayload = {
        name: product.name,
        slug: slugify(product.name),
        description: product.description ?? null,
        short_description: product.description
          ? product.description.slice(0, 160)
          : null,
        price: product.price,
        image_url: product.imageUrl,
        stock: product.stock ?? 0,
        available: product.available ?? true,
        status: "approved",
        visibility: true,
        brand_id: brandId,
        category_id: categoryId,
        brand: product.brand ?? null,
        category: product.category ?? null,
      };

      const insertedProduct = await insert("products", productPayload);
      const productId: string = insertedProduct.id;

      // 3. Insert product_specs
      if (product.specifications && Object.keys(product.specifications).length > 0) {
        const specRows = Object.entries(product.specifications).map(
          ([key, value]) => ({
            product_id: productId,
            spec_key: key,
            spec_value: String(value),
          })
        );
        for (const spec of specRows) {
          await insert("product_specs", spec);
        }
      }

      // 4. Insert product_images
      await insert("product_images", {
        product_id: productId,
        image_url: product.imageUrl,
        is_primary: true,
        display_order: 1,
      });

      console.log(`OK: ${product.name} (id=${productId}, brand_id=${brandId ?? "null"}, category_id=${categoryId ?? "null"})`);
      inserted++;
      existingNames.add(nameKey);
    } catch (err: any) {
      console.error(`FAILED: ${product.name} — ${err.message}`);
      failed++;
    }
  }

  console.log("=== CATALOG MIGRATION COMPLETE ===");
  console.log(`Inserted: ${inserted}`);
  console.log(`Skipped (duplicates): ${skipped}`);
  console.log(`Failed: ${failed}`);
}
