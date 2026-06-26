/**
 * generateMissingSpecs.ts
 *
 * Loads all products from Supabase, finds products with zero rows in
 * product_specs, generates category-appropriate specifications from
 * product name/brand/category, and inserts them.
 *
 * HOW TO RUN:
 *   Import and call generateMissingSpecs() from AdminDashboard or any component.
 *   import { generateMissingSpecs } from '../../utils/generateMissingSpecs';
 *   await generateMissingSpecs();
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

async function insertSpec(productId: string, key: string, value: string): Promise<void> {
  const res = await fetch(`${API_BASE}/product_specs`, {
    method: "POST",
    headers,
    body: JSON.stringify({ product_id: productId, spec_key: key, spec_value: value }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Insert spec failed (${res.status}): ${text}`);
  }
}

// ─── Per-product spec overrides ──────────────────────────────────────────────
// Products where we know exact specs — keyed by lowercase product name

const knownSpecs: Record<string, Record<string, string>> = {
  "asus rog swift oled": {
    Brand: "ASUS ROG", "Screen Size": "27 inches", Resolution: "2560 x 1440 (QHD)",
    "Refresh Rate": "240Hz", "Response Time": "0.1ms (GtG)", "Panel Type": "OLED",
    HDR: "HDR400 True Black", Connectivity: "2x HDMI 2.0, 1x DisplayPort 1.4, 2x USB 3.2",
    "Adaptive Sync": "NVIDIA G-Sync Compatible, AMD FreeSync Premium", Weight: "6.5kg",
  },
  "sony dualsense edge": {
    Brand: "Sony", Compatibility: "PlayStation 5, PC (via USB)", Connectivity: "USB-C, Bluetooth 5.1",
    "Battery Life": "Up to 6 hours", "Trigger Modes": "3 adjustable modes",
    "Back Buttons": "2 remappable back buttons", "Stick Caps": "Half-dome, Standard",
    "Profile Storage": "Up to 4 profiles onboard", Weight: "325g",
  },
  "steelseries apex pro tkl": {
    Brand: "SteelSeries", Model: "Apex Pro TKL", "Switch Type": "OmniPoint Adjustable Mechanical",
    Layout: "Tenkeyless (87 keys)", Connectivity: "USB-C Wired", "Polling Rate": "8000Hz",
    "RGB Lighting": "Per-key PRISM RGB", Display: "Mini OLED display", Keycaps: "ABS",
    "Cable": "Braided USB-C (2m)", Weight: "810g", "Actuation": "0.2–3.8mm adjustable",
  },
  "rog claymore ii": {
    Brand: "ASUS ROG", Model: "ROG Claymore II", "Switch Type": "ROG RX Red Optical",
    Layout: "Full-size / TKL (detachable numpad)", Connectivity: "2.4GHz Wireless, USB-C Wired",
    "Battery Life": "Up to 100 hours", "Polling Rate": "1000Hz",
    "RGB Lighting": "Per-key Aura Sync RGB", Keycaps: "PBT Doubleshot", Weight: "1.38kg",
  },
  "rog strix scope rx": {
    Brand: "ASUS ROG", Model: "ROG Strix Scope RX", "Switch Type": "ROG RX Red Optical",
    Layout: "Full-size (104 keys)", Connectivity: "USB-C Wired", "IP Rating": "IPX4 Water Resistant",
    "Polling Rate": "1000Hz", "RGB Lighting": "Per-key Aura Sync RGB", Keycaps: "PBT",
    Cable: "Braided USB-C (1.8m)", Weight: "1.1kg",
  },
  "asus rog keris wireless": {
    Brand: "ASUS ROG", Model: "ROG Keris Wireless", Sensor: "PixArt PAW3335 Optical",
    "DPI Range": "100–16,000 DPI", "Polling Rate": "1000Hz (Wired), 125Hz (Wireless)",
    Connectivity: "2.4GHz Wireless, Bluetooth, USB-C Wired", "Battery Life": "Up to 78 hours",
    Buttons: "7 programmable buttons", Weight: "79g", "RGB Lighting": "Aura Sync RGB",
    "Switch Type": "ROG Micro Switch (push-fit swappable)",
  },
  "razer wolverine v2 pro": {
    Brand: "Razer", Compatibility: "PlayStation 5, PC", Connectivity: "Razer HyperSpeed Wireless, USB-C",
    "Battery Life": "Up to 28 hours", "Remappable Buttons": "6 additional remappable buttons",
    "Trigger Type": "HyperTrigger — mechanical with hair-trigger mode",
    "Thumbstick": "Interchangeable thumbstick rings", Weight: "284g", "Profile Storage": "4 onboard profiles",
  },
  "asus rog chakram x": {
    Brand: "ASUS ROG", Model: "ROG Chakram X", Sensor: "PixArt PAW3335 Optical",
    "DPI Range": "100–36,000 DPI", "Polling Rate": "1000Hz",
    Connectivity: "2.4GHz Wireless, Bluetooth 5.1, USB-C Wired",
    "Battery Life": "Up to 70 hours", Buttons: "9 programmable buttons + joystick",
    Weight: "111g", "Special Feature": "Built-in analog joystick",
  },
  "asus rog fusion ii 500": {
    Brand: "ASUS ROG", Model: "ROG Fusion II 500", "Driver Size": "50mm ESS 9280 Quad DAC",
    "Frequency Response": "20Hz–40kHz", Connectivity: "USB-C, 3.5mm",
    Microphone: "AI noise-cancelling detachable", "Surround Sound": "7.1 virtual surround",
    "RGB Lighting": "Aura Sync RGB", Weight: "322g", "Impedance": "32 Ohm",
  },
  "sony inzone m9 ii": {
    Brand: "Sony", "Screen Size": "27 inches", Resolution: "3840 x 2160 (4K UHD)",
    "Refresh Rate": "144Hz", "Response Time": "1ms (GtG)", "Panel Type": "IPS",
    HDR: "HDRI certified, Full Array Local Dimming", "Adaptive Sync": "NVIDIA G-Sync Compatible",
    Connectivity: "2x HDMI 2.1, 1x DisplayPort 1.4", Weight: "5.6kg",
  },
  "scuf instinct pro": {
    Brand: "SCUF", Compatibility: "Xbox Series X/S, PC", Connectivity: "Wireless (Xbox), USB-C Wired",
    "Battery Life": "Up to 40 hours", "Remappable Paddles": "2 rear remappable paddles",
    "Trigger Control": "Adjustable hair-trigger locks", Grip: "Textured rubberized grip",
    Thumbsticks: "Interchangeable (standard, domed, concave)", Weight: "275g",
  },
  "logitech g pro x superlight 2": {
    Brand: "Logitech G", Model: "G Pro X Superlight 2", Sensor: "HERO 2 25K Optical",
    "DPI Range": "100–25,600 DPI", "Polling Rate": "2000Hz", Connectivity: "LIGHTSPEED Wireless",
    "Battery Life": "Up to 95 hours", Buttons: "5 programmable buttons",
    Weight: "60g", "Mouse Feet": "100% PTFE", "Zero Additive": "Yes",
  },
  "sony inzone h9": {
    Brand: "Sony", "Driver Size": "40mm", "Frequency Response": "5Hz–20kHz",
    Connectivity: "2.4GHz Wireless, 3.5mm", "Battery Life": "Up to 32 hours (ANC off)",
    Microphone: "Boom mic with noise cancelling", "Noise Cancellation": "Active Noise Cancelling (ANC)",
    "Surround Sound": "360 Spatial Sound", Weight: "335g", Compatibility: "PC, PlayStation 5",
  },
  "sony ps vr2": {
    Brand: "Sony", "Display Type": "OLED (per eye)", Resolution: "2000 x 2040 per eye",
    "Refresh Rate": "90Hz / 120Hz", "Field of View": "110°", Tracking: "Eye tracking, inside-out 4 cameras",
    Connectivity: "USB-C (single cable to PS5)", Controllers: "Sense controllers (haptic feedback)",
    Weight: "560g (headset)", Compatibility: "PlayStation 5 only",
  },
  "asus rog delta s wireless": {
    Brand: "ASUS ROG", Model: "ROG Delta S Wireless", "Driver Size": "50mm Hi-Res",
    "Frequency Response": "20Hz–40kHz", Connectivity: "2.4GHz Wireless, Bluetooth, USB-C",
    "Battery Life": "Up to 25 hours", Microphone: "AI noise-cancelling boom",
    "Noise Cancellation": "Active Noise Cancelling (ANC)", Weight: "320g",
    "Surround Sound": "7.1 virtual surround",
  },
  "xbox elite series 2": {
    Brand: "Microsoft", Compatibility: "Xbox Series X/S, Xbox One, PC (Windows 10/11)",
    Connectivity: "Wireless (Xbox), USB-C Wired", "Battery Life": "Up to 40 hours",
    "Trigger Locks": "3-position adjustable trigger locks", "Remappable Paddles": "4 rear paddles",
    Thumbsticks: "6 interchangeable components", "Profile Storage": "3 onboard profiles",
    "Charging": "USB-C or charging dock", Weight: "345g",
  },
  "razer raptor 27": {
    Brand: "Razer", "Screen Size": "27 inches", Resolution: "2560 x 1440 (QHD)",
    "Refresh Rate": "165Hz", "Response Time": "1ms (MPRT)", "Panel Type": "IPS",
    HDR: "HDR400", "Adaptive Sync": "AMD FreeSync Premium",
    Connectivity: "2x HDMI 2.0, 1x DisplayPort 1.2, 3x USB 3.0", Weight: "7.66kg",
  },
  "steelseries arctis nova pro": {
    Brand: "SteelSeries", Model: "Arctis Nova Pro Wireless", "Driver Size": "40mm",
    "Frequency Response": "10Hz–40kHz", Connectivity: "2.4GHz Wireless, Bluetooth, USB-C",
    "Battery Life": "Up to 22 hours per battery (hot-swap)", Microphone: "ClearCast Gen 2 retractable",
    "Noise Cancellation": "Active Noise Cancelling (ANC)", Weight: "338g",
    "Hot-swap Battery": "Yes — dual battery system",
  },
  "razer blackshark v2 pro": {
    Brand: "Razer", Model: "BlackShark V2 Pro (2023)", "Driver Size": "50mm TriForce Titanium",
    "Frequency Response": "12Hz–28kHz", Connectivity: "HyperSpeed Wireless 2.4GHz, Bluetooth",
    "Battery Life": "Up to 70 hours", Microphone: "HyperClear SuperCardioid detachable",
    "THX Spatial Audio": "Yes", Weight: "320g", Compatibility: "PC, PlayStation, Switch",
  },
  "meta quest 3": {
    Brand: "Meta", "Display Type": "LCD Pancake Lens", Resolution: "2064 x 2208 per eye",
    "Refresh Rate": "90Hz / 120Hz", Processor: "Snapdragon XR2 Gen 2",
    RAM: "8GB", Storage: "128GB / 512GB", "Battery Life": "Up to 2.5 hours",
    "Mixed Reality": "Full color passthrough", Weight: "515g",
  },
  "hyperx fury s pro": {
    Brand: "HyperX", Model: "Fury S Pro", Size: "XL (900 x 420mm)",
    Thickness: "4mm", Surface: "Micro-weave cloth", Base: "Natural rubber anti-slip",
    Edge: "Stitched anti-fray", Compatibility: "All mouse sensors",
  },
  "samsung odyssey neo g8": {
    Brand: "Samsung", "Screen Size": "32 inches", Resolution: "3840 x 2160 (4K UHD)",
    "Refresh Rate": "240Hz", "Response Time": "1ms (GtG)", "Panel Type": "VA Quantum Mini-LED",
    HDR: "HDR2000 (2000 nits peak)", "Curvature": "1000R",
    "Adaptive Sync": "NVIDIA G-Sync Compatible, AMD FreeSync Premium Pro",
    Connectivity: "2x HDMI 2.1, 1x DisplayPort 1.4", Weight: "8.4kg",
  },
  "samsung odyssey ark": {
    Brand: "Samsung", "Screen Size": "55 inches", Resolution: "3840 x 2160 (4K UHD)",
    "Refresh Rate": "165Hz", "Response Time": "1ms (GtG)", "Panel Type": "VA Quantum Mini-LED",
    HDR: "HDR10+", "Curvature": "1000R", "Special Feature": "Cockpit mode — rotates 90°",
    Connectivity: "4x HDMI 2.1, 1x Mini DisplayPort 1.4", Weight: "44kg",
  },
  "scuf reflex pro": {
    Brand: "SCUF", Compatibility: "PlayStation 5", Connectivity: "USB-C Wired",
    "Remappable Paddles": "4 rear paddles", "Trigger Control": "Instant triggers",
    Grip: "Non-slip textured grip", Thumbsticks: "2 interchangeable thumbsticks",
    "Profile Switching": "Instant profile switch button", Weight: "280g",
  },
  "scuf envision pro": {
    Brand: "SCUF", Compatibility: "PC (Windows 10/11)", Connectivity: "USB-C Wired",
    "Remappable Buttons": "4 remappable buttons", "Instant Triggers": "Yes",
    "Grip Style": "Ergonomic with textured grip", Thumbsticks: "Adjustable tension thumbsticks",
    Weight: "260g", "Software": "SCUF Controller Companion App",
  },
  "xbox wireless headset": {
    Brand: "Microsoft", "Driver Size": "40mm", "Frequency Response": "20Hz–20kHz",
    Connectivity: "Xbox Wireless, Bluetooth, 3.5mm", "Battery Life": "Up to 15 hours",
    Microphone: "Flip-to-mute boom mic", "Auto-mute": "Yes (voice detection)",
    "Surround Sound": "Windows Sonic / Dolby Atmos", Weight: "312g",
    Compatibility: "Xbox Series X/S, Xbox One, PC, Mobile",
  },
  "xbox adaptive controller": {
    Brand: "Microsoft", Compatibility: "Xbox Series X/S, Xbox One, PC (Windows 10/11)",
    Connectivity: "USB-C, 3.5mm headset jack", "External Ports": "19x 3.5mm inputs, 2x USB-A",
    "Profile Storage": "3 onboard profiles", "Remappable": "Fully remappable inputs",
    Weight: "281g", "Special Feature": "Designed for limited mobility gaming",
  },
  "meta quest 3 elite strap": {
    Brand: "Meta", Compatibility: "Meta Quest 3", "Battery Capacity": "4324 mAh",
    "Extra Playtime": "Up to 2+ additional hours", Material: "Rigid plastic with foam padding",
    "Charging": "Via USB-C on headset", Weight: "179g (strap only)",
  },
  "meta quest pro": {
    Brand: "Meta", "Display Type": "LCD Pancake Lens", Resolution: "1800 x 1920 per eye",
    "Refresh Rate": "90Hz", Processor: "Snapdragon XR2+ Gen 1",
    RAM: "12GB", Storage: "256GB", "Eye Tracking": "Yes", "Face Tracking": "Yes",
    "Mixed Reality": "Full color passthrough", Weight: "722g",
  },
  "secretlab omega 2024": {
    Brand: "Secretlab", Material: "NEO™ Hybrid Leatherette", "Lumbar Support": "Integrated adjustable",
    Recline: "Up to 165°", "Weight Capacity": "125kg (275 lbs)",
    Armrests: "4D adjustable", Wheelbase: "Aluminum (60mm wheels)",
    "Seat Height": "42–52cm adjustable", "Foam": "Cold-cure memory foam", Sizes: "Small, Regular",
  },
  "secretlab magnus pro": {
    Brand: "Secretlab", Material: "Cold-rolled steel", "Desk Height": "60–123cm adjustable",
    "Desktop Size": "160 x 80cm or 200 x 80cm", "Weight Capacity": "100kg",
    "Cable Management": "Built-in magnetic cable management",
    "RGB": "Optional MagConnect RGB lighting strip", "Legs": "Aluminum powder-coated",
    Weight: "32.5kg",
  },
  "flexispot e8": {
    Brand: "FlexiSpot", Model: "E8", Motors: "Dual motor",
    "Height Range": "22.8\" - 48.4\"", "Weight Capacity": "275 lbs (125kg)",
    Speed: "1.4 inches per second", "Memory Presets": "4 positions",
    "Frame Material": "Steel", "Noise Level": "<50dB", "Desktop Options": "48\" to 80\" wide",
  },
  "flexispot bs14": {
    Brand: "FlexiSpot", Model: "BS14", Material: "Mesh back, foam seat",
    Armrests: "3D adjustable", "Lumbar Support": "Built-in adjustable",
    Recline: "Up to 135°", "Weight Capacity": "130kg",
    "Seat Height": "43.5–52.5cm", "Headrest": "Adjustable 3D", Weight: "18kg",
  },
  "elgato stream deck": {
    Brand: "Elgato", Model: "Stream Deck MK.1", Keys: "15 customizable LCD keys",
    Connectivity: "USB 2.0", Compatibility: "Windows 10, Mac OS 10.13+",
    "Key Resolution": "72 x 72 px per key", Software: "Elgato Stream Deck app",
    "App Integrations": "OBS, Streamlabs, Twitch, YouTube, Spotify and more",
    Dimensions: "118 x 84 x 21mm", Weight: "200g",
  },
  "elgato key light": {
    Brand: "Elgato", "Light Type": "LED panel", Brightness: "2500 lumens",
    "Color Temperature": "2900K–7000K adjustable", Connectivity: "WiFi 2.4GHz",
    Control: "Elgato Control Center app / Stream Deck", "Bulb Life": "50,000 hours",
    "Mount": "Desk clamp included", Power: "45W", Dimensions: "320 x 290mm panel",
  },
  "razer deathadder v3": {
    Brand: "Razer", Model: "DeathAdder V3", Sensor: "Focus Pro 30K Optical",
    "DPI Range": "100–30,000 DPI", "Polling Rate": "1000Hz",
    Connectivity: "USB-C Wired", Buttons: "6 programmable buttons",
    Weight: "55g", "Mouse Feet": "100% PTFE", "Grip Style": "Ergonomic right-handed",
  },
  "razer blackwidow v4": {
    Brand: "Razer", Model: "BlackWidow V4", "Switch Type": "Razer Green Mechanical",
    Layout: "Full-size (110 keys)", Connectivity: "USB-A Wired", "Polling Rate": "1000Hz",
    "RGB Lighting": "Per-key Chroma RGB", Keycaps: "Doubleshot ABS",
    Cable: "Braided USB (2.1m)", "Macro Keys": "6 dedicated", Weight: "1.42kg",
  },
  "razer kraken v3": {
    Brand: "Razer", Model: "Kraken V3", "Driver Size": "50mm",
    "Frequency Response": "12Hz–28kHz", Connectivity: "USB-A Wired",
    Microphone: "HyperClear cardioid detachable", "THX Spatial Audio": "Yes",
    "Chroma RGB": "Yes", Weight: "322g", Compatibility: "PC",
  },
  "razer firefly v2": {
    Brand: "Razer", Model: "Firefly V2", Surface: "Hard micro-textured",
    Size: "355 x 255mm", Lighting: "19-zone Chroma RGB underglow",
    Base: "Anti-slip rubber", Edge: "Powered USB passthrough port",
    Compatibility: "All mouse sensors", Thickness: "4mm",
  },
  "corsair dark core rgb": {
    Brand: "Corsair", Model: "Dark Core RGB Pro SE", Sensor: "PixArt PAW3392 18,000 DPI",
    "DPI Range": "100–18,000 DPI", "Polling Rate": "2000Hz",
    Connectivity: "Slipstream Wireless, Bluetooth, USB-C Wired",
    "Wireless Charging": "Qi wireless charging compatible", "Battery Life": "Up to 50 hours",
    Buttons: "8 programmable buttons", Weight: "133g",
  },
  "corsair hs80 rgb": {
    Brand: "Corsair", Model: "HS80 RGB Wireless", "Driver Size": "50mm custom-tuned",
    "Frequency Response": "20Hz–20kHz", Connectivity: "Slipstream 2.4GHz Wireless",
    "Battery Life": "Up to 20 hours", Microphone: "Omni-directional detachable",
    "Surround Sound": "Dolby Atmos", Weight: "336g",
    Compatibility: "PC, PlayStation 4/5",
  },
  "corsair mm700 rgb": {
    Brand: "Corsair", Model: "MM700 RGB Extended", Size: "930 x 400mm (XL)",
    Thickness: "4mm", Surface: "Micro-weave cloth speed surface",
    Base: "Anti-slip rubber", Lighting: "3-zone RGB underglow",
    "USB Passthrough": "Yes (2x USB-A)", Edge: "Stitched anti-fray",
  },
  "logitech g pro x": {
    Brand: "Logitech G", Model: "G Pro X Superlight", Sensor: "HERO 25K Optical",
    "DPI Range": "100–25,600 DPI", "Polling Rate": "1000Hz",
    Connectivity: "LIGHTSPEED Wireless", "Battery Life": "Up to 70 hours",
    Buttons: "5 programmable buttons", Weight: "61g", "Mouse Feet": "100% PTFE",
  },
  "logitech g915 tkl": {
    Brand: "Logitech G", Model: "G915 TKL", "Switch Type": "GL Clicky / Tactile / Linear (low-profile)",
    Layout: "Tenkeyless (87 keys)", Connectivity: "LIGHTSPEED Wireless, Bluetooth, USB",
    "Battery Life": "Up to 40 hours", "Polling Rate": "1000Hz",
    "RGB Lighting": "Per-key LIGHTSYNC RGB", Keycaps: "ABS", Weight: "810g",
  },
  "logitech g pro x wireless": {
    Brand: "Logitech G", Model: "G Pro X 2 Lightspeed", "Driver Size": "50mm PRO-G graphite",
    "Frequency Response": "20Hz–20kHz", Connectivity: "LIGHTSPEED Wireless, Bluetooth, 3.5mm",
    "Battery Life": "Up to 50 hours", Microphone: "Blue VO!CE detachable cardioid",
    "DTS:X 2.0": "Yes", Weight: "345g", Compatibility: "PC, PlayStation",
  },
  "logitech g440": {
    Brand: "Logitech G", Model: "G440", Surface: "Hard polymer",
    Size: "340 x 280mm", Thickness: "3mm",
    Base: "Natural rubber anti-slip", Compatibility: "Optimized for high DPI gaming",
  },
  "steelseries rival 5": {
    Brand: "SteelSeries", Model: "Rival 5", Sensor: "TrueMove Air Optical",
    "DPI Range": "100–18,000 DPI", "Polling Rate": "1000Hz",
    Connectivity: "USB-C Wired", Buttons: "9 programmable buttons",
    Weight: "85g", "RGB Lighting": "9-zone PrismSync RGB",
  },
  "steelseries apex pro": {
    Brand: "SteelSeries", Model: "Apex Pro", "Switch Type": "OmniPoint 2.0 Adjustable (0.1–4.0mm)",
    Layout: "Full-size (104 keys)", Connectivity: "USB-A Wired", "Polling Rate": "8000Hz",
    "RGB Lighting": "Per-key PRISM RGB", Display: "Mini OLED display",
    Keycaps: "ABS", Cable: "Braided USB (2m)", Weight: "1.4kg",
  },
  "steelseries qck heavy": {
    Brand: "SteelSeries", Model: "QcK Heavy", Size: "450 x 400mm (Medium) / 900 x 300mm (XL)",
    Thickness: "6mm", Surface: "Micro-weave cloth", Base: "Natural rubber anti-slip",
    Edge: "Stitched anti-fray", Compatibility: "All mouse sensors and DPI settings",
  },
  "hyperx pulsefire haste": {
    Brand: "HyperX", Model: "Pulsefire Haste 2", Sensor: "HyperX 26K Optical",
    "DPI Range": "400–26,000 DPI", "Polling Rate": "2000Hz",
    Connectivity: "USB-C Wired", Buttons: "6 programmable buttons",
    Weight: "53g", Shell: "Honeycomb hex shell", "Mouse Feet": "100% PTFE",
  },
  "hyperx alloy origins": {
    Brand: "HyperX", Model: "Alloy Origins 65", "Switch Type": "HyperX Red / Aqua / Blue",
    Layout: "65% Compact (68 keys)", Connectivity: "USB-C Wired", "Polling Rate": "1000Hz",
    "RGB Lighting": "Per-key RGB (3 brightness)", Keycaps: "PBT",
    Cable: "Braided USB-C (1.8m)", Frame: "Aluminum", Weight: "862g",
  },
  "hyperx cloud alpha": {
    Brand: "HyperX", Model: "Cloud Alpha", "Driver Size": "Dual Chamber 50mm",
    "Frequency Response": "13Hz–27kHz", Connectivity: "3.5mm + USB audio box",
    Microphone: "Detachable noise-cancelling cardioid", Weight: "298g",
    "Frame": "Aluminum", "Ear Cushions": "Leatherette + velour",
    Compatibility: "PC, PlayStation, Xbox, Nintendo Switch, Mobile",
  },
  "nvidia rtx 4090": {
    Brand: "NVIDIA", Chipset: "AD102 (Ada Lovelace)", VRAM: "24GB GDDR6X",
    "Memory Bus": "384-bit", "Boost Clock": "2.52 GHz", "CUDA Cores": "16,384",
    "Power Draw": "450W TDP", Interface: "PCIe 4.0 x16", Outputs: "3x DisplayPort 1.4a, 1x HDMI 2.1",
    "Ray Tracing": "3rd gen RT cores", "DLSS": "DLSS 3.0 (Frame Generation)",
  },
  "amd radeon rx 7900 xtx": {
    Brand: "AMD", Chipset: "Navi 31 (RDNA 3)", VRAM: "24GB GDDR6",
    "Memory Bus": "384-bit", "Boost Clock": "2.5 GHz", "Stream Processors": "6,144",
    "Power Draw": "355W TDP", Interface: "PCIe 4.0 x16",
    Outputs: "2x DisplayPort 2.1, 1x HDMI 2.1, 1x USB-C", "Ray Tracing": "2nd gen",
  },
  "intel core i9-14900k": {
    Brand: "Intel", "Core Architecture": "Raptor Lake Refresh",
    Cores: "24 (8P + 16E)", Threads: "32", "Base Clock": "3.2 GHz",
    "Boost Clock": "6.0 GHz", "Cache": "36MB L3", TDP: "125W (PBP) / 253W (MTP)",
    Socket: "LGA 1700", "Memory Support": "DDR4-3200 / DDR5-5600",
  },
  "amd ryzen 9 7950x": {
    Brand: "AMD", "Core Architecture": "Zen 4", Cores: "16", Threads: "32",
    "Base Clock": "4.5 GHz", "Boost Clock": "5.7 GHz", "Cache": "64MB L3",
    TDP: "170W", Socket: "AM5", "Memory Support": "DDR5-5200",
    "Process Node": "TSMC 5nm",
  },
  "asus rog maximus z790": {
    Brand: "ASUS ROG", Model: "Maximus Z790 Hero", Socket: "LGA 1700",
    Chipset: "Intel Z790", "Memory Slots": "4x DDR5 (up to 192GB)",
    "PCIe Slots": "2x PCIe 5.0 x16", "M.2 Slots": "5x M.2 (PCIe 5.0 + 4.0)",
    "USB Ports": "USB 3.2 Gen 2x2 Type-C, Thunderbolt 4", "WiFi": "WiFi 6E",
    Bluetooth: "Bluetooth 5.3", "Audio": "SupremeFX 7.1 HD Audio",
  },
  "corsair vengeance ddr5 64gb": {
    Brand: "Corsair", Model: "Vengeance DDR5", Capacity: "64GB (2x32GB)",
    Speed: "6000MHz", Latency: "CL36-36-36-76", Voltage: "1.35V",
    "XMP Profile": "XMP 3.0", "RGB Lighting": "Dynamic DDR RGB", Height: "44.5mm",
    Compatibility: "Intel 600/700 series, AMD AM5",
  },
  "samsung 990 pro 2tb nvme": {
    Brand: "Samsung", Model: "990 Pro", Capacity: "2TB",
    Interface: "PCIe 4.0 x4 NVMe 2.0", "Sequential Read": "7,450 MB/s",
    "Sequential Write": "6,900 MB/s", "Random Read (4K)": "1,600K IOPS",
    "NAND Type": "Samsung V-NAND 3-bit MLC", "Form Factor": "M.2 2280",
    Encryption: "AES 256-bit",
  },
  "corsair rm1000x 1000w psu": {
    Brand: "Corsair", Model: "RM1000x", Wattage: "1000W",
    "Efficiency": "80 PLUS Gold", Modular: "Fully modular",
    "Fan Size": "135mm rifle bearing", "Fan Noise": "Zero RPM mode at low load",
    Connectors: "4x EPS, 6x PCIe 6+2, 12x SATA", Warranty: "10-year",
    Dimensions: "150 x 86 x 170mm",
  },
  "nzxt h7 flow rgb": {
    Brand: "NZXT", Model: "H7 Flow RGB", "Form Factor": "Mid-Tower ATX",
    "Motherboard Support": "ATX, mATX, Mini-ITX", "Included Fans": "3x 120mm RGB",
    "Max Radiator": "360mm front / top", "GPU Clearance": "400mm",
    "CPU Cooler Height": "185mm", "Drive Bays": "2x 3.5\", 4x 2.5\"",
    "Front Panel": "USB-C, 2x USB-A, Audio", Weight: "8.2kg",
  },
  "corsair icue h150i elite": {
    Brand: "Corsair", Model: "iCUE H150i Elite Capellix XT", "Radiator Size": "360mm",
    Fans: "3x 120mm AF120 RGB Elite", "Pump Head": "Copper base iCUE Commander CORE",
    "Lighting": "33x ultra-bright RGB LEDs in pump head",
    Compatibility: "Intel LGA 1700/1200/115x, AMD AM5/AM4",
    "Software": "iCUE", Warranty: "5-year",
  },
  "logitech streamcam": {
    Brand: "Logitech", Model: "StreamCam", Resolution: "1080p Full HD",
    "Frame Rate": "60fps", "Focus": "AI-powered autofocus", "Field of View": "78°",
    Connectivity: "USB-C 3.1 Gen 1", "Auto-Exposure": "Yes", "Auto White Balance": "Yes",
    Software: "Logitech Capture", Mounting: "Tripod mount + monitor clip",
  },
  "elgato hd60 x": {
    Brand: "Elgato", Model: "HD60 X", "Capture Resolution": "4K30 / 1080p60",
    "Passthrough": "4K60 HDR10 VRR zero-lag", Interface: "USB 3.0",
    Connectivity: "2x HDMI 2.0", Compatibility: "PS5, Xbox Series X/S, PC",
    Software: "4K Capture Utility / OBS", "Encoding": "H.264 / H.265",
    "Flash Storage": "No (streams to PC)", Dimensions: "112 x 64 x 16mm",
  },
  "elgato stream deck mk.2": {
    Brand: "Elgato", Model: "Stream Deck MK.2", Keys: "15 customizable LCD keys",
    Connectivity: "USB 2.0", Compatibility: "Windows 10/11, macOS 10.15+",
    "Key Resolution": "72 x 72 px", Software: "Stream Deck app",
    "Customizable Faceplate": "Yes (swappable)", Dimensions: "118 x 84 x 21mm", Weight: "200g",
  },
  "elgato key light air": {
    Brand: "Elgato", "Light Type": "LED panel", Brightness: "1400 lumens",
    "Color Temperature": "2900K–7000K", Connectivity: "WiFi 2.4GHz",
    Control: "Control Center app / Stream Deck", "Bulb Life": "50,000 hours",
    Power: "18W", Mount: "Desk clamp included", Dimensions: "222 x 185mm panel",
  },
  "elgato green screen": {
    Brand: "Elgato", Model: "Green Screen", "Fabric Size": "148 x 180cm",
    Material: "Wrinkle-resistant chroma key fabric", "Setup Time": "< 1 second (collapsible)",
    "Retract Speed": "Motorized pull-up / collapse",
    Compatibility: "OBS, Streamlabs, XSplit, Teams, Zoom",
    Mount: "Floor stand included", Weight: "2.8kg",
  },
  "hyperx quadcast s": {
    Brand: "HyperX", Model: "QuadCast S", "Polar Patterns": "Stereo, Omnidirectional, Cardioid, Bidirectional",
    "Frequency Response": "20Hz–20kHz", "Sample Rate": "48kHz / 16-bit",
    Connectivity: "USB-A / USB-C", "Tap-to-mute": "Yes with LED indicator",
    "Shock Mount": "Built-in internal shock mount", "RGB Lighting": "Dynamic RGB",
    Weight: "254g (mic only)",
  },
  "blue yeti x": {
    Brand: "Logitech (Blue)", Model: "Yeti X", "Polar Patterns": "Cardioid, Omnidirectional, Bidirectional, Stereo",
    "Frequency Response": "20Hz–20kHz", "Sample Rate": "48kHz / 24-bit",
    Connectivity: "USB-A", "LED Metering": "11-segment LED level metering",
    "Blue VO!CE": "Yes — real-time voice effects", Weight: "552g",
    "Mount": "Adjustable desktop stand included",
  },
  "secretlab titan evo 2022": {
    Brand: "Secretlab", Material: "NEO™ Hybrid Leatherette / SoftWeave Fabric",
    "Lumbar Support": "4-way L-ADAPT™", Recline: "Up to 165°",
    "Weight Capacity": "130kg (285 lbs)", Armrests: "4D adjustable",
    Wheelbase: "Aluminum (60mm wheels)", Sizes: "Small, Regular, XL",
    Warranty: "5-year extended",
  },
  "flexispot e7 pro": {
    Brand: "FlexiSpot", Model: "E7 Pro", Motors: "Dual motor",
    "Height Range": "22.8\" - 48.4\"", "Weight Capacity": "355 lbs (161kg)",
    Speed: "1.5 inches per second", "Memory Presets": "4 positions",
    "Frame Material": "Carbon steel", "Noise Level": "<45dB",
    "Anti-collision": "Yes",
  },
  "ergochair pro": {
    Brand: "Autonomous (ErgoChair)", "Lumbar Support": "Fully adjustable 5-point",
    Material: "Woven mesh back", "Seat Foam": "High-density moldable foam",
    Armrests: "4D adjustable", Recline: "Up to 135°",
    "Weight Capacity": "136kg (300 lbs)", "Seat Height": "44–52cm",
    Headrest: "Adjustable", Weight: "20kg",
  },
  "vivo dual monitor arm": {
    Brand: "VIVO", Model: "STAND-V002", "Monitor Support": "Dual (2 screens)",
    "Screen Size": "13\"–27\" per arm", "Weight Capacity": "4.5kg per arm",
    "VESA": "75x75mm and 100x100mm", Mount: "Grommet + desk clamp",
    Articulation: "Full rotation, tilt, swivel", Dimensions: "Arm reach: 460mm",
  },
  "govee glide rgbic wall light": {
    Brand: "Govee", Model: "Glide RGBIC", "Light Type": "LED bar segments",
    "Color": "RGBIC (multi-color per segment)", Connectivity: "WiFi 2.4GHz + Bluetooth",
    Control: "Govee Home app, Alexa, Google Assistant",
    "Modes": "Music sync, scene modes, timer", Power: "30W", "Segments": "10 connectable bars",
  },
  "corsair icue ls100": {
    Brand: "Corsair", Model: "iCUE LS100 Starter Kit", "Light Type": "RGB LED strip",
    "Strips Included": "2x 450mm LED strips", Connectivity: "USB",
    Control: "iCUE software", "Camera Capture": "Ambient screen capture",
    Compatibility: "PC (Windows only)", "Extension Kit": "Sold separately",
  },
  "razer extended goliathus": {
    Brand: "Razer", Model: "Goliathus Extended", Size: "920 x 294mm",
    Thickness: "3mm", Surface: "Micro-weave cloth (speed/control variants)",
    Base: "Anti-slip natural rubber", Edge: "Stitched anti-fray",
    Compatibility: "All mouse sensors",
  },
  "joto cable management": {
    Brand: "JOTO", Type: "Under-desk cable organizer tray",
    Material: "ABS plastic", Mount: "Adhesive + screw mount",
    Capacity: "Holds multiple power strips and cables",
    Dimensions: "14.5\" x 3.1\" x 3.5\"", Color: "Black",
  },
  "asus rt-ax86u pro": {
    Brand: "ASUS ROG", Model: "RT-AX86U Pro", "WiFi Standard": "WiFi 6 (802.11ax)",
    "Max Speed": "5700 Mbps (2.4GHz + 5GHz)", Processor: "Quad-core 1.8GHz",
    RAM: "512MB", Ports: "1x 2.5G WAN, 4x Gigabit LAN, 1x USB 3.0",
    "Gaming Features": "Mobile Game Mode, Adaptive QoS, Port Forwarding",
    Antennas: "4 external", Security: "AiProtection Pro (Trend Micro)",
  },
  "tp-link 8-port gigabit switch": {
    Brand: "TP-Link", Model: "TL-SG108", Ports: "8x Gigabit RJ45",
    Speed: "10/100/1000 Mbps per port", "Switching Capacity": "16 Gbps",
    "MAC Table": "4K", Managed: "Unmanaged (plug and play)",
    Power: "External 5V/0.6A adapter", Dimensions: "158 x 101 x 25mm",
  },
  "cat 8 ethernet cable 10ft": {
    Brand: "Cable Matters", Standard: "Cat 8 (IEEE 802.3bq)", Speed: "Up to 40Gbps",
    "Bandwidth": "2000MHz", Length: "10ft (3m)", Connector: "RJ45 (shielded)",
    Shielding: "S/FTP (double shielded)", Jacket: "PVC", Color: "Black",
  },
  "bhaptics tactsuit x40": {
    Brand: "bHaptics", Model: "TactSuit X40", "Feedback Points": "40 ERM actuators",
    Connectivity: "Bluetooth 5.0", "Battery Life": "Up to 4 hours",
    Compatibility: "SteamVR, Meta Quest (via link), PC VR",
    Material: "Lightweight fabric vest", Sizes: "S/M, L/XL",
    "Haptic SDK": "Available for custom integration",
  },
  "scuf reflex pro console": {
    Brand: "SCUF", Compatibility: "PlayStation 5", Connectivity: "USB-C Wired",
    "Remappable Paddles": "4 rear paddles", "Instant Triggers": "Yes",
    Grip: "Non-slip textured", Thumbsticks: "2 interchangeable",
    Weight: "280g", "Faceplate": "Customizable",
  },
  "powera dual charging station": {
    Brand: "PowerA", Compatibility: "Xbox Series X/S controllers",
    "Ports": "2 simultaneous charge slots", "Charge Time": "~4 hours",
    "Indicator": "LED charge status", Power: "5V/1A", Connectivity: "USB-A",
    "Included": "2x rechargeable battery packs",
  },
  "sony ps5 cooling stand": {
    Brand: "Sony", Compatibility: "PlayStation 5 (Disc + Digital)",
    "Controller Ports": "2x USB-A charging ports", Cooling: "Built-in USB fan",
    Orientation: "Vertical stand only", "Indicator": "LED charge indicator",
    Power: "Powered via PS5 USB", Weight: "280g",
  },
  "razer kishi v2": {
    Brand: "Razer", Compatibility: "Android (USB-C), iOS version sold separately",
    Connectivity: "USB-C passthrough", "Form Factor": "Clip-on expandable",
    Buttons: "L3/R3 clickable thumbsticks, 2 extra buttons", Latency: "Ultra-low wired",
    "Haptic Feedback": "Yes (Razer Sensa HD Haptics)", Weight: "96g",
    "Phone Size": "Supports most modern smartphones",
  },
  "black shark funcooler 3 pro": {
    Brand: "Black Shark", "Cooling Type": "Active semiconductor cooling",
    "Fan Blades": "7-blade turbofan", "Temperature Drop": "Up to -20°C",
    Attachment: "Magnetic clip + case compatibility",
    Connectivity: "USB-C", "RGB Lighting": "Yes", Compatibility: "Most USB-C phones",
    Noise: "<25dB", Weight: "88g",
  },
  "pubg mobile triggers l1r1": {
    Brand: "Generic", Type: "Clip-on trigger buttons",
    Compatibility: "Most smartphones (adjustable clip)",
    Triggers: "L1 + R1 trigger buttons", Material: "ABS plastic",
    "Attachment": "Clip to phone edges", Weight: "15g",
    "Ideal For": "PUBG Mobile, Call of Duty Mobile, Free Fire",
  },
  "hyperx wrist rest": {
    Brand: "HyperX", Material: "Memory foam with cooling gel",
    Size: "Keyboard wrist rest (full-size)", Cover: "Anti-slip base + soft fabric top",
    Thickness: "20mm", Dimensions: "430 x 100 x 20mm",
    "Washing": "Removable washable cover", Weight: "280g",
  },
  "glorious gmmk keycaps": {
    Brand: "Glorious", Material: "PBT doubleshot", "Legend Type": "Shine-through",
    Layout: "ANSI US", Keys: "105-key (full-size kit)", Profile: "Cherry profile",
    Thickness: "1.5mm", Compatibility: "MX-compatible switches",
  },
  "razer mouse bungee v3": {
    Brand: "Razer", Model: "Mouse Bungee V3", "Spring Arm": "360° rotating",
    Base: "Weighted non-slip rubber base", "Chroma RGB": "Yes — underglow",
    "Cable Diameter": "Up to 5mm cable", Height: "150mm", Weight: "290g",
  },
  "oxo deep cleaning brush set": {
    Brand: "OXO", "Contents": "5-piece brush set",
    Brushes: "Detail brush, crevice brush, bristle brush, microfiber cloth, keyboard pick",
    Material: "Soft-tip and nylon bristles", Use: "Keyboards, electronics, vents, fans",
    Handle: "Ergonomic non-slip grip",
  },
};

// ─── Category-based spec generator fallback ──────────────────────────────────

function generateSpecsForProduct(product: { name: string; brand?: string; category: string }): Record<string, string> | null {
  const nameKey = product.name.toLowerCase().trim();

  // Try exact known specs first
  if (knownSpecs[nameKey]) return knownSpecs[nameKey];

  const brand = product.brand ?? "Unknown";
  const model = product.name;
  const cat = product.category.toLowerCase();

  if (cat === "mice") {
    return { Brand: brand, Model: model, Sensor: "Optical", "DPI Range": "100–16,000 DPI", "Polling Rate": "1000Hz", Connectivity: "USB Wired", Buttons: "6 programmable buttons", Weight: "~90g", "RGB Lighting": "Yes" };
  }
  if (cat === "keyboards") {
    return { Brand: brand, Model: model, "Switch Type": "Mechanical", Layout: "Full-size", Connectivity: "USB Wired", "Polling Rate": "1000Hz", "RGB Lighting": "Per-key RGB", Keycaps: "ABS Doubleshot", Cable: "Braided USB (1.8m)" };
  }
  if (cat === "headsets") {
    return { Brand: brand, Model: model, "Driver Size": "50mm", "Frequency Response": "20Hz–20kHz", Connectivity: "USB / 3.5mm", Microphone: "Detachable noise-cancelling", "Surround Sound": "7.1 virtual", Weight: "~320g" };
  }
  if (cat === "monitors") {
    return { Brand: brand, Model: model, "Screen Size": "27 inches", Resolution: "2560 x 1440 (QHD)", "Refresh Rate": "165Hz", "Response Time": "1ms", "Panel Type": "IPS", HDR: "HDR400", "Adaptive Sync": "FreeSync / G-Sync Compatible" };
  }
  if (cat === "controllers") {
    return { Brand: brand, Model: model, Connectivity: "Wireless + USB-C Wired", "Battery Life": "Up to 40 hours", "Remappable Buttons": "Yes", "Rumble": "Dual vibration motors", Compatibility: "PC, Console" };
  }
  if (cat === "graphics cards") {
    return { Brand: brand, Model: model, Interface: "PCIe 4.0 x16", VRAM: "8GB GDDR6", "Boost Clock": "~2.0 GHz", "Power Draw": "~200W TDP", Outputs: "3x DisplayPort 1.4, 1x HDMI 2.1" };
  }
  if (cat === "processors") {
    return { Brand: brand, Model: model, Cores: "8", Threads: "16", "Base Clock": "3.5 GHz", "Boost Clock": "5.0 GHz", TDP: "125W", "Memory Support": "DDR4/DDR5" };
  }
  if (cat === "motherboards") {
    return { Brand: brand, Model: model, "Memory Slots": "4x DDR5", "PCIe Slots": "PCIe 5.0 x16", "M.2 Slots": "3x M.2", "USB Ports": "USB 3.2 Gen 2", WiFi: "WiFi 6E", Bluetooth: "Bluetooth 5.3" };
  }
  if (cat === "ram") {
    return { Brand: brand, Model: model, Capacity: "32GB (2x16GB)", Speed: "5200MHz", Latency: "CL38", Voltage: "1.35V", "XMP Profile": "XMP 3.0", "Form Factor": "DIMM" };
  }
  if (cat === "storage") {
    return { Brand: brand, Model: model, Interface: "PCIe 4.0 NVMe", "Sequential Read": "7,000 MB/s", "Sequential Write": "6,500 MB/s", "Form Factor": "M.2 2280", "NAND Type": "3D TLC" };
  }
  if (cat === "power supplies") {
    return { Brand: brand, Model: model, Wattage: "850W", Efficiency: "80 PLUS Gold", Modular: "Fully modular", Fan: "135mm silent fan", Connectors: "PCIe 6+2, EPS, SATA" };
  }
  if (cat === "pc cases") {
    return { Brand: brand, Model: model, "Form Factor": "Mid-Tower", "Motherboard Support": "ATX, mATX, Mini-ITX", "Included Fans": "3x 120mm", "GPU Clearance": "380mm", "Radiator Support": "360mm" };
  }
  if (cat === "cooling systems") {
    return { Brand: brand, Model: model, Type: "AIO Liquid Cooler", "Radiator Size": "360mm", Fans: "3x 120mm", Compatibility: "Intel LGA 1700 / AMD AM5", Warranty: "5-year" };
  }
  if (cat === "webcams") {
    return { Brand: brand, Model: model, Resolution: "1080p Full HD", "Frame Rate": "60fps", Connectivity: "USB", "Field of View": "78°", "Auto Focus": "Yes", "Auto Exposure": "Yes" };
  }
  if (cat === "capture cards") {
    return { Brand: brand, Model: model, "Capture Resolution": "4K30 / 1080p60", "Passthrough": "4K60 HDR", Interface: "USB 3.0", Connectivity: "HDMI 2.0" };
  }
  if (cat === "stream decks") {
    return { Brand: brand, Model: model, Keys: "15 LCD keys", Connectivity: "USB", Compatibility: "Windows 10, macOS 10.13+", Software: "Stream Deck app" };
  }
  if (cat === "microphones") {
    return { Brand: brand, Model: model, "Polar Pattern": "Cardioid", "Frequency Response": "20Hz–20kHz", "Sample Rate": "48kHz / 16-bit", Connectivity: "USB", "Mute Button": "Yes" };
  }
  if (cat === "gaming chairs") {
    return { Brand: brand, Model: model, Material: "PU Leather", "Lumbar Support": "Adjustable", Recline: "Up to 155°", "Weight Capacity": "120kg", Armrests: "4D adjustable" };
  }
  if (cat === "gaming desks") {
    return { Brand: brand, Model: model, "Height Range": "72–120cm", "Desktop Size": "160 x 80cm", "Weight Capacity": "100kg", Material: "Steel frame", "Cable Management": "Built-in tray" };
  }
  if (cat === "monitor arms") {
    return { Brand: brand, Model: model, "Monitor Support": "Single/Dual", "Screen Size": "13\"–32\"", "Weight Capacity": "9kg per arm", "VESA": "75x75 / 100x100mm", Mount: "Desk clamp + grommet" };
  }
  if (cat === "vr headsets") {
    return { Brand: brand, Model: model, "Display Type": "LCD / OLED", Resolution: "2K per eye", "Refresh Rate": "90Hz", "Field of View": "110°", Tracking: "6DOF inside-out", Connectivity: "Standalone / PC VR" };
  }
  if (cat === "haptic feedback") {
    return { Brand: brand, Model: model, "Feedback Points": "Motorized actuators", Connectivity: "Bluetooth / USB", Compatibility: "PC VR, Console", Battery: "Rechargeable" };
  }
  if (cat === "console controllers") {
    return { Brand: brand, Model: model, Connectivity: "USB-C Wired / Wireless", "Remappable": "Yes", Compatibility: "PlayStation 5 / Xbox" };
  }
  if (cat === "controller chargers") {
    return { Brand: brand, Model: model, "Charge Ports": "2 simultaneous", "Charge Time": "~4 hours", Compatibility: "Xbox / PlayStation controllers" };
  }
  if (cat === "console stands") {
    return { Brand: brand, Model: model, Compatibility: "PlayStation 5 / Xbox", Orientation: "Vertical", "Extra Ports": "USB charging ports for controllers" };
  }
  if (cat === "mobile controllers") {
    return { Brand: brand, Model: model, Connectivity: "USB-C / Lightning", Compatibility: "Android / iOS", "Form Factor": "Clip-on expandable" };
  }
  if (cat === "phone cooling") {
    return { Brand: brand, Model: model, "Cooling Type": "Active semiconductor / fan", Connectivity: "USB-C", "Temperature Drop": "Up to -20°C", Attachment: "Magnetic / clip" };
  }
  if (cat === "gaming triggers") {
    return { Brand: brand, Model: model, Type: "Clip-on trigger buttons", Compatibility: "Universal smartphones", Material: "ABS plastic" };
  }
  if (cat === "wrist rests") {
    return { Brand: brand, Model: model, Material: "Memory foam", Cover: "Soft fabric top, anti-slip base", "Dimensions": "~430 x 100 x 20mm" };
  }
  if (cat === "keycaps") {
    return { Brand: brand, Model: model, Material: "PBT doubleshot", Layout: "ANSI US", Profile: "Cherry", Compatibility: "MX-compatible switches" };
  }
  if (cat === "mouse bungees") {
    return { Brand: brand, Model: model, "Spring Arm": "Flexible spring arm", Base: "Weighted non-slip", "Cable Diameter": "Up to 5mm" };
  }
  if (cat === "cleaning kits") {
    return { Brand: brand, Model: model, Contents: "Multi-piece cleaning set", Use: "Keyboards, electronics, vents", Material: "Soft bristle / microfiber" };
  }
  if (cat === "rgb lighting") {
    return { Brand: brand, Model: model, "Light Type": "RGBIC LED", Connectivity: "WiFi / Bluetooth / USB", Control: "App + voice control", "Music Sync": "Yes" };
  }
  if (cat === "desk mats") {
    return { Brand: brand, Model: model, Surface: "Micro-weave cloth", Base: "Anti-slip rubber", Size: "900 x 400mm", Thickness: "4mm", Edge: "Stitched anti-fray" };
  }
  if (cat === "cable management") {
    return { Brand: brand, Model: model, Type: "Cable organizer", Mount: "Adhesive / screw", Material: "ABS plastic" };
  }
  if (cat === "routers") {
    return { Brand: brand, Model: model, "WiFi Standard": "WiFi 6 (802.11ax)", Ports: "1x WAN, 4x LAN Gigabit", "USB Ports": "1x USB 3.0", Antennas: "4 external" };
  }
  if (cat === "network switches") {
    return { Brand: brand, Model: model, Ports: "8x Gigabit RJ45", Speed: "10/100/1000 Mbps", Managed: "Unmanaged" };
  }
  if (cat === "ethernet cables") {
    return { Brand: brand, Model: model, Standard: "Cat 8", Speed: "Up to 40Gbps", Length: "10ft (3m)", Connector: "RJ45 shielded" };
  }
  if (cat === "accessories") {
    return { Brand: brand, Model: model, Category: product.category, Compatibility: "Universal gaming setup" };
  }

  return null;
}

// ─── Main function ────────────────────────────────────────────────────────────

export async function generateMissingSpecs(): Promise<void> {
  console.log("=== GENERATE MISSING SPECS START ===");

  const [products, existingSpecs] = await Promise.all([
    fetchAll("products"),
    fetchAll("product_specs"),
  ]);

  console.log(`Products in DB: ${products.length}`);
  console.log(`Existing spec rows: ${existingSpecs.length}`);

  // Build set of product IDs that already have at least one spec row
  const productsWithSpecs = new Set<string>(existingSpecs.map((s: any) => s.product_id));

  const needsSpecs = products.filter((p: any) => !productsWithSpecs.has(p.id));
  console.log(`Products with zero specs: ${needsSpecs.length}`);

  let generated = 0;
  let skipped = 0;
  let failed = 0;

  for (const product of needsSpecs) {
    const specs = generateSpecsForProduct({
      name: product.name,
      brand: product.brand,
      category: product.category,
    });

    if (!specs || Object.keys(specs).length === 0) {
      console.log(`SKIP (no spec template): "${product.name}" [${product.category}]`);
      skipped++;
      continue;
    }

    try {
      for (const [key, value] of Object.entries(specs)) {
        await insertSpec(product.id, key, String(value));
      }
      console.log(`OK (${Object.keys(specs).length} specs): "${product.name}"`);
      generated++;
    } catch (err: any) {
      console.error(`FAILED: "${product.name}" — ${err.message}`);
      failed++;
    }
  }

  console.log("=== GENERATE MISSING SPECS COMPLETE ===");
  console.log(`Products processed: ${needsSpecs.length}`);
  console.log(`Specs generated for: ${generated} products`);
  console.log(`Skipped (no template): ${skipped}`);
  console.log(`Failed: ${failed}`);
}
