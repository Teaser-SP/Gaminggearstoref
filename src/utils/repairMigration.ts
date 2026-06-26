/**
 * repairMigration.ts
 *
 * Repairs already-inserted products by filling in missing product_specs
 * and product_images. Does NOT insert new products.
 *
 * HOW TO RUN:
 *   Import and call repairCatalog() from a button in AdminDashboard.tsx:
 *     import { repairCatalog } from '../../utils/repairMigration';
 *     await repairCatalog();
 *
 *   Watch the browser console for per-product progress logs.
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

async function fetchAll(table: string, params = ""): Promise<any[]> {
  const res = await fetch(`${API_BASE}/${table}?select=*${params}`, { headers });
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

// ─── Catalog source (specs + images only — products with rich data) ──────────

interface CatalogProduct {
  name: string;
  imageUrl: string;
  specifications?: Record<string, string>;
}

const catalog: CatalogProduct[] = [
  { name: "ROG Azoth", imageUrl: "https://dlcdnwebimgs.asus.com/files/media/2C7F3DE4-F638-4ED3-8A25-83ABBBFF5F3F/v1/img/video/ROG-Azoth-unboxing-video-thumbnail.jpg", specifications: { Brand: "ASUS ROG", Model: "ROG Azoth", "Switch Type": "ROG NX Mechanical (Hot-swappable)", Layout: "75% Compact (84 keys)", Connectivity: "Tri-mode (2.4GHz, Bluetooth 5.1, USB-C)", "Battery Life": "Up to 900 hours (Bluetooth)", "Polling Rate": "1000Hz (Wired), 125Hz (Wireless)", "RGB Lighting": "Per-key RGB with Aura Sync", Keycaps: "PBT Doubleshot", Cable: "Detachable USB-C braided cable", Weight: "1.1kg", Dimensions: "326 x 138 x 40mm" } },
  { name: "Logitech G Pro X TKL", imageUrl: "https://i.ytimg.com/vi/HCH89Y0wQl4/maxresdefault.jpg", specifications: { Brand: "Logitech G", Model: "G Pro X TKL", "Switch Type": "GX Mechanical (Hot-swappable)", Layout: "Tenkeyless (87 keys)", Connectivity: "USB-C Wired", "Polling Rate": "1000Hz", "RGB Lighting": "Per-key LIGHTSYNC RGB", Keycaps: "PBT", Cable: "Detachable USB-C (1.8m)", Weight: "980g", Dimensions: "361 x 153 x 34mm", "Key Rollover": "N-key rollover (NKRO)" } },
  { name: "ASUS ROG Gladius III", imageUrl: "https://dlcdnwebimgs.asus.com/files/media/EE439FEA-4235-4FAB-B716-3013D4580D2A/V1/img/main/video-1.jpg", specifications: { Brand: "ASUS ROG", Model: "ROG Gladius III", Sensor: "Pixart PAW3370 Optical", "DPI Range": "100 - 26,000 DPI", "Polling Rate": "Up to 1000Hz", Buttons: "6 programmable buttons", Cable: "Paracord cable (2m)", "RGB Lighting": "Aura Sync RGB", Weight: "79g (without cable)", Dimensions: "127 x 67 x 45mm", "Grip Style": "Ergonomic right-handed" } },
  { name: "Razer DeathAdder V3 Pro", imageUrl: "https://i.ytimg.com/vi/PkRmgEs7QD0/maxresdefault.jpg", specifications: { Brand: "Razer", Model: "DeathAdder V3 Pro", Sensor: "Focus Pro 30K Optical", "DPI Range": "Up to 30,000 DPI", "Polling Rate": "1000Hz", Connectivity: "HyperSpeed Wireless + USB-C Wired", "Battery Life": "Up to 90 hours", Buttons: "8 programmable buttons", Weight: "63g", Dimensions: "128 x 68 x 44mm", Cable: "Razer Speedflex Cable (USB-C)" } },
  { name: "ASUS ROG Swift OLED", imageUrl: "https://i.ytimg.com/vi/OUHN7CAX2tM/maxresdefault.jpg" },
  { name: "Sony DualSense Edge", imageUrl: "https://i.ytimg.com/vi_webp/86NQplr16is/maxresdefault.webp" },
  { name: "SteelSeries Apex Pro TKL", imageUrl: "https://cdn.mos.cms.futurecdn.net/w8skZGMswxNDphVvE8oWwe-1200-80.jpg" },
  { name: "ROG Claymore II", imageUrl: "https://i.ytimg.com/vi/pZ3fIVXF_dI/maxresdefault.jpg" },
  { name: "ROG Strix Scope RX", imageUrl: "https://dlcdnwebimgs.asus.com/files/media/E8ACD830-BEE5-4EC2-A035-437FF86731E4/img/fal/ROG%20Strix%20Scope%20RX%20IP57.png" },
  { name: "ASUS ROG Keris Wireless", imageUrl: "https://i.ytimg.com/vi/EewuEtob60o/maxresdefault.jpg" },
  { name: "Razer Wolverine V2 Pro", imageUrl: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/667c17181051001.65153cebc45a1.png" },
  { name: "ASUS ROG Chakram X", imageUrl: "https://i.ytimg.com/vi/uDfWT8h4y3M/maxresdefault.jpg" },
  { name: "ASUS ROG Fusion II 500", imageUrl: "https://i.ytimg.com/vi/83RW6pNqL-0/maxresdefault.jpg" },
  { name: "Sony INZONE M9 II", imageUrl: "https://i.ytimg.com/vi/gwhhOrRlS00/hq720.jpg" },
  { name: "SCUF Instinct Pro", imageUrl: "https://i.ytimg.com/vi/wWSzZQBzbos/maxresdefault.jpg" },
  { name: "Logitech G Pro X Superlight 2", imageUrl: "https://i.ytimg.com/vi/gdfqvCcpciI/maxresdefault.jpg" },
  { name: "Sony INZONE H9", imageUrl: "https://images.squarespace-cdn.com/content/v1/62d8fdd58926e80bb016e15f/1659892032027-BTN0B3H3YGMJKZXITRE1/h903.jpeg" },
  { name: "Sony PS VR2", imageUrl: "https://www.rollingstone.com/wp-content/uploads/2023/02/PSVR2_Featured.png" },
  { name: "ASUS ROG Delta S Wireless", imageUrl: "https://i.ytimg.com/vi/t4qyQnk4GZ0/maxresdefault.jpg" },
  { name: "Xbox Elite Series 2", imageUrl: "https://i.ytimg.com/vi/CGt6BnOLUnc/hq720.jpg" },
  { name: "Razer Raptor 27", imageUrl: "https://uploads-us-west-2.insided.com/razer-us/attachment/531766_18169eb51c48d28f43abe018bb1fb1ab.png" },
  { name: "SteelSeries Arctis Nova Pro", imageUrl: "https://www.vortez.net/news_file/25931_steelseries-arctis-nova-pro-wireless-white-for-xbox-and-ps5.jpg" },
  { name: "Razer BlackShark V2 Pro", imageUrl: "https://assets2.razerzone.com/images/pnx.assets/0de78efe3441114d8a92590145fff4c8/razer-blackshark-v2-pro-2023_ogimage-1200x630.jpg" },
  { name: "Meta Quest 3", imageUrl: "https://www.livemint.com/lm-img/img/2023/06/02/600x338/meta_q3_1685698069565_1685698081212.jpg" },
  { name: "Corsair K70 RGB Pro", imageUrl: "https://images.unsplash.com/photo-1656711081969-9d16ebc2d210?w=1080", specifications: { Brand: "Corsair", Model: "K70 RGB Pro", "Switch Type": "Cherry MX (Red/Speed/Brown)", Layout: "Full-size (104 keys)", Connectivity: "USB 2.0 Type-A", "Polling Rate": "1000Hz", "RGB Lighting": "Per-key RGB with iCUE", Keycaps: "ABS Double-shot", Cable: "Braided USB cable (1.8m)", Weight: "1.2kg", Dimensions: "440 x 166 x 38mm", Durability: "50 million keystrokes" } },
  { name: "Logitech G502 X Plus", imageUrl: "https://images.unsplash.com/photo-1616296425622-4560a2ad83de?w=1080", specifications: { Brand: "Logitech G", Model: "G502 X Plus", Sensor: "HERO 25K Optical", "DPI Range": "100 - 25,600 DPI", "Polling Rate": "1000Hz", Connectivity: "LIGHTSPEED Wireless + USB-C", "Battery Life": "Up to 120 hours", Buttons: "13 programmable buttons", Weight: "102g", Dimensions: "131 x 79 x 42mm", Cable: "USB-C to USB-A charging cable" } },
  { name: "HyperX Cloud Alpha Wireless", imageUrl: "https://images.unsplash.com/photo-1629429407756-4a7703614972?w=1080", specifications: { Brand: "HyperX", Model: "Cloud Alpha Wireless", Driver: "Dual Chamber 50mm", "Frequency Response": "15Hz - 21kHz", Connectivity: "2.4GHz Wireless", "Battery Life": "Up to 300 hours", Microphone: "Detachable noise-cancelling", Weight: "318g", Cable: "USB-C charging cable", Compatibility: "PC, PS5, PS4, Switch" } },
  { name: "HyperX Fury S Pro", imageUrl: "https://images.unsplash.com/photo-1585920132811-81503adbc0c3?w=800" },
  { name: "Samsung Odyssey Neo G8", imageUrl: "https://images.unsplash.com/photo-1616763355548-1b606f439f86?w=800" },
  { name: "Samsung Odyssey Ark", imageUrl: "https://images.unsplash.com/photo-1585509133301-4bbf1d2cd6f4?w=800" },
  { name: "SCUF Reflex Pro", imageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800" },
  { name: "SCUF Envision Pro", imageUrl: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=800" },
  { name: "Xbox Wireless Headset", imageUrl: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcf?w=800" },
  { name: "Xbox Adaptive Controller", imageUrl: "https://images.unsplash.com/photo-1612835362596-343b3f7891e6?w=800" },
  { name: "Meta Quest 3 Elite Strap", imageUrl: "https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=800" },
  { name: "Meta Quest Pro", imageUrl: "https://images.unsplash.com/photo-1626387346567-b34d4ddf4fa7?w=800" },
  { name: "Secretlab OMEGA 2024", imageUrl: "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800" },
  { name: "Secretlab Magnus Pro", imageUrl: "https://images.unsplash.com/photo-1616627988732-e49115d59d42?w=800" },
  { name: "FlexiSpot E8", imageUrl: "https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?w=800" },
  { name: "FlexiSpot BS14", imageUrl: "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800" },
  { name: "Elgato Stream Deck", imageUrl: "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800" },
  { name: "Elgato Key Light", imageUrl: "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?w=800" },
  { name: "Samsung Odyssey G9", imageUrl: "https://images.unsplash.com/photo-1632064824547-e77c36851495?w=1080", specifications: { Brand: "Samsung", Model: "Odyssey G9", "Screen Size": "49 inches", Resolution: "5120 x 1440 (Dual QHD)", "Aspect Ratio": "32:9", Curvature: "1000R", "Refresh Rate": "240Hz", "Response Time": "1ms (GTG)", "Panel Type": "VA QLED", HDR: "HDR1000", Connectivity: "HDMI 2.0, DisplayPort 1.4, USB Hub", Weight: "14.1kg" } },
  { name: "Secretlab TITAN Evo 2024", imageUrl: "https://images.unsplash.com/photo-1636487658609-28282bb5a3a0?w=1080", specifications: { Brand: "Secretlab", Model: "TITAN Evo 2024", Material: "NEO™ Hybrid Leatherette", "Lumbar Support": "4-way L-ADAPT™", Recline: "Up to 165°", "Weight Capacity": "130kg (285 lbs)", Armrests: "4D adjustable", Wheelbase: "Aluminum (60mm wheels)", "Sizes Available": "Small, Regular, XL", Warranty: "5-year extended warranty" } },
  { name: "FlexiSpot E7 Pro Plus", imageUrl: "https://images.unsplash.com/photo-1594636797501-ef436e157819?w=1080", specifications: { Brand: "FlexiSpot", Model: "E7 Pro Plus", Motors: "Quad-motor system", "Height Range": "22\" - 48\"", "Weight Capacity": "355 lbs (161kg)", Speed: "1.5 inches per second", "Desktop Width": "48\" - 80\"", "Frame Material": "Carbon steel", "Noise Level": "<45dB", "Memory Presets": "4 positions" } },
  { name: "Razer Gigantus V2", imageUrl: "https://images.unsplash.com/photo-1629429408209-1f912961dbd8?w=1080", specifications: { Brand: "Razer", Model: "Gigantus V2 XXL", Size: "XXL (36\" x 17\")", Thickness: "4mm", Surface: "Textured micro-weave cloth", Base: "Anti-slip rubber", Edge: "Stitched", Weight: "680g" } },
  { name: "Elgato Facecam Pro", imageUrl: "https://images.unsplash.com/photo-1619190324856-af3f6eb55601?w=1080", specifications: { Brand: "Elgato", Model: "Facecam Pro", Resolution: "4K (3840 x 2160) at 60fps", Sensor: "Sony STARVIS CMOS", Lens: "Fixed focus, f/2.4 aperture", "Field of View": "82° diagonal", Connectivity: "USB 3.0 Type-C", Encoding: "Uncompressed", Mounting: "1/4\" tripod thread" } },
  { name: "Razer DeathAdder V3", imageUrl: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=800" },
  { name: "Razer BlackWidow V4", imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800" },
  { name: "Razer Kraken V3", imageUrl: "https://images.unsplash.com/photo-1545127398-14699f92334b?w=800" },
  { name: "Razer Firefly V2", imageUrl: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=800" },
  { name: "Corsair Dark Core RGB", imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800" },
  { name: "Corsair HS80 RGB", imageUrl: "https://images.unsplash.com/photo-1599669454699-248893623440?w=800" },
  { name: "Corsair MM700 RGB", imageUrl: "https://images.unsplash.com/photo-1593640495253-23196b27a87f?w=800" },
  { name: "Logitech G Pro X", imageUrl: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800" },
  { name: "Logitech G915 TKL", imageUrl: "https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=800" },
  { name: "Logitech G Pro X Wireless", imageUrl: "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800" },
  { name: "Logitech G440", imageUrl: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=800" },
  { name: "SteelSeries Rival 5", imageUrl: "https://images.unsplash.com/photo-1601445638532-3c6f6c3aa1d6?w=800" },
  { name: "SteelSeries Apex Pro", imageUrl: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800" },
  { name: "SteelSeries QcK Heavy", imageUrl: "https://images.unsplash.com/photo-1625957596528-f0ad89d1e6ec?w=800" },
  { name: "HyperX Pulsefire Haste", imageUrl: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800" },
  { name: "HyperX Alloy Origins", imageUrl: "https://images.unsplash.com/photo-1563297007-0686b7003af7?w=800" },
  { name: "HyperX Cloud Alpha", imageUrl: "https://images.unsplash.com/photo-1590658165737-15a047b7a742?w=800" },
  { name: "NVIDIA RTX 4090", imageUrl: "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800" },
  { name: "AMD Radeon RX 7900 XTX", imageUrl: "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=800" },
  { name: "Intel Core i9-14900K", imageUrl: "https://images.unsplash.com/photo-1555617981-dac3880eac6e?w=800" },
  { name: "AMD Ryzen 9 7950X", imageUrl: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=800" },
  { name: "ASUS ROG Maximus Z790", imageUrl: "https://images.unsplash.com/photo-1595006456565-a07e88d5f4a9?w=800" },
  { name: "Corsair Vengeance DDR5 64GB", imageUrl: "https://images.unsplash.com/photo-1541029071515-84cc54f84dc5?w=800" },
  { name: "Samsung 990 Pro 2TB NVMe", imageUrl: "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?w=800" },
  { name: "Corsair RM1000x 1000W PSU", imageUrl: "https://images.unsplash.com/photo-1609803384069-19f3e2a64c6f?w=800" },
  { name: "NZXT H7 Flow RGB", imageUrl: "https://images.unsplash.com/photo-1587202372583-49330a15584d?w=800" },
  { name: "Corsair iCUE H150i Elite", imageUrl: "https://images.unsplash.com/photo-1612852098516-55d01c75769a?w=800" },
  { name: "Logitech StreamCam", imageUrl: "https://images.unsplash.com/photo-1589395937772-c499e37c4b77?w=800" },
  { name: "Elgato HD60 X", imageUrl: "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=800" },
  { name: "Elgato Stream Deck MK.2", imageUrl: "https://images.unsplash.com/photo-1600453423532-93347f02991a?w=800" },
  { name: "Elgato Key Light Air", imageUrl: "https://images.unsplash.com/photo-1598327106026-d9521da673d1?w=800" },
  { name: "Elgato Green Screen", imageUrl: "https://images.unsplash.com/photo-1611162618071-b39a2ec055fb?w=800" },
  { name: "HyperX QuadCast S", imageUrl: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800" },
  { name: "Blue Yeti X", imageUrl: "https://images.unsplash.com/photo-1589003077984-894e133dabab?w=800" },
  { name: "Secretlab TITAN Evo 2022", imageUrl: "https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=800" },
  { name: "FlexiSpot E7 Pro", imageUrl: "https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?w=800" },
  { name: "ErgoChair Pro", imageUrl: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=800" },
  { name: "VIVO Dual Monitor Arm", imageUrl: "https://images.unsplash.com/photo-1616587226157-48e49175ee20?w=800" },
  { name: "Govee Glide RGBIC Wall Light", imageUrl: "https://images.unsplash.com/photo-1595278069441-2cf29f8005a4?w=800" },
  { name: "Corsair iCUE LS100", imageUrl: "https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=800" },
  { name: "Razer Extended Goliathus", imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800" },
  { name: "JOTO Cable Management", imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800" },
  { name: "ASUS RT-AX86U Pro", imageUrl: "https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=800" },
  { name: "TP-Link 8-Port Gigabit Switch", imageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800" },
  { name: "Cat 8 Ethernet Cable 10ft", imageUrl: "https://images.unsplash.com/photo-1625514210825-46a9025d0d51?w=800" },
  { name: "bHaptics TactSuit X40", imageUrl: "https://images.unsplash.com/photo-1633613286991-611fe299c4be?w=800" },
  { name: "SCUF Reflex Pro Console", imageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800" },
  { name: "PowerA Dual Charging Station", imageUrl: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=800" },
  { name: "Sony PS5 Cooling Stand", imageUrl: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800" },
  { name: "Razer Kishi V2", imageUrl: "https://images.unsplash.com/photo-1635514569146-9a9607ecf303?w=800" },
  { name: "Black Shark FunCooler 3 Pro", imageUrl: "https://images.unsplash.com/photo-1598327106026-d9521da673d1?w=800" },
  { name: "PUBG Mobile Triggers L1R1", imageUrl: "https://images.unsplash.com/photo-1533093818119-ac1fa47ea7a8?w=800" },
  { name: "HyperX Wrist Rest", imageUrl: "https://images.unsplash.com/photo-1587825140507-f363bbee5e7b?w=800" },
  { name: "Glorious GMMK Keycaps", imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800" },
  { name: "Razer Mouse Bungee V3", imageUrl: "https://images.unsplash.com/photo-1625923815189-c989ed8e0f5e?w=800" },
  { name: "OXO Deep Cleaning Brush Set", imageUrl: "https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=800" },
];

// Build lookup by lowercase name for O(1) matching
const catalogMap = new Map<string, CatalogProduct>(
  catalog.map((p) => [p.name.toLowerCase().trim(), p])
);

// ─── Main Repair ─────────────────────────────────────────────────────────────

export async function repairCatalog(): Promise<void> {
  console.log("=== REPAIR MIGRATION START ===");

  // 1. Fetch all products, existing specs, and existing images in parallel
  const [dbProducts, existingSpecs, existingImages] = await Promise.all([
    fetchAll("products"),
    fetchAll("product_specs"),
    fetchAll("product_images"),
  ]);

  console.log(`Products in DB: ${dbProducts.length}`);
  console.log(`Existing product_specs rows: ${existingSpecs.length}`);
  console.log(`Existing product_images rows: ${existingImages.length}`);

  // Build sets for O(1) skip checks
  // product_specs: keyed by "productId|specKey"
  const existingSpecKeys = new Set<string>(
    existingSpecs.map((s: any) => `${s.product_id}|${s.spec_key}`)
  );

  // product_images: keyed by product_id — tracks which products already have a primary image
  const existingImageProductIds = new Set<string>(
    existingImages
      .filter((img: any) => img.is_primary === true)
      .map((img: any) => img.product_id)
  );

  let specsInserted = 0;
  let specsSkipped = 0;
  let imagesInserted = 0;
  let imagesSkipped = 0;
  let notInCatalog = 0;
  let failed = 0;

  for (const dbProduct of dbProducts) {
    const nameKey = dbProduct.name?.toLowerCase().trim();
    const catalogProduct = catalogMap.get(nameKey);

    // No matching entry in catalog — skip entirely
    if (!catalogProduct) {
      console.log(`NO CATALOG MATCH: "${dbProduct.name}" — skipping`);
      notInCatalog++;
      continue;
    }

    const productId: string = dbProduct.id;

    try {
      // 2. Repair product_specs
      if (catalogProduct.specifications && Object.keys(catalogProduct.specifications).length > 0) {
        for (const [key, value] of Object.entries(catalogProduct.specifications)) {
          const specKey = `${productId}|${key}`;

          if (existingSpecKeys.has(specKey)) {
            specsSkipped++;
            continue;
          }

          await insert("product_specs", {
            product_id: productId,
            spec_key: key,
            spec_value: String(value),
          });

          existingSpecKeys.add(specKey);
          specsInserted++;
          console.log(`  SPEC ADDED: "${dbProduct.name}" → ${key}`);
        }
      }

      // 3. Repair product_images (primary only)
      if (existingImageProductIds.has(productId)) {
        imagesSkipped++;
      } else {
        await insert("product_images", {
          product_id: productId,
          image_url: catalogProduct.imageUrl,
          is_primary: true,
          display_order: 1,
        });

        existingImageProductIds.add(productId);
        imagesInserted++;
        console.log(`  IMAGE ADDED: "${dbProduct.name}"`);
      }

      console.log(`OK: "${dbProduct.name}"`);
    } catch (err: any) {
      console.error(`FAILED: "${dbProduct.name}" — ${err.message}`);
      failed++;
    }
  }

  console.log("=== REPAIR MIGRATION COMPLETE ===");
  console.log(`Products processed: ${dbProducts.length}`);
  console.log(`Not in catalog (skipped): ${notInCatalog}`);
  console.log(`Specs inserted: ${specsInserted}`);
  console.log(`Specs skipped (already exist): ${specsSkipped}`);
  console.log(`Images inserted: ${imagesInserted}`);
  console.log(`Images skipped (already exist): ${imagesSkipped}`);
  console.log(`Failed: ${failed}`);
}
