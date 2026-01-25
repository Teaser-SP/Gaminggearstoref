import { useState, useEffect } from 'react';
import { ProductDetailsModal } from './ProductDetailsModal';
import { X, DollarSign, Tag, Grid3x3, Zap, Search, SlidersHorizontal, ArrowUpDown } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  description: string;
  stock: number;
  available: boolean;
  brand?: string;
  createdAt?: string;
  features?: string[];
  specifications?: { [key: string]: string };
  inTheBox?: string[];
  warranty?: string;
  compatibility?: string[];
  highlights?: string[];
}

interface ShopProps {
  onAddToCart: (item: { name: string; price: number }) => void;
  initialCategory?: string;
  initialBrand?: string;
}

// Default products to initialize the store
const defaultProducts = [
  {
    name: "ROG Azoth",
    price: 129.99,
    imageUrl: "https://dlcdnwebimgs.asus.com/files/media/2C7F3DE4-F638-4ED3-8A25-83ABBBFF5F3F/v1/img/video/ROG-Azoth-unboxing-video-thumbnail.jpg",
    category: "Keyboards",
    description: "The ROG Azoth is a premium mechanical keyboard with a customizable OLED display, gasket mount design, and top-tier switches for ultimate performance.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG',
    features: [
      'Customizable OLED display for real-time system stats and custom animations',
      'Gasket mount design for superior typing acoustics and cushioned feel',
      'Hot-swappable ROG NX mechanical switches (Red, Blue, or Brown)',
      'Three-layer dampening foam for quieter operation',
      'Tri-mode connectivity: 2.4GHz wireless, Bluetooth, and USB-C wired',
      'Per-key RGB lighting with Aura Sync compatibility',
      'PBT doubleshot keycaps for long-lasting durability',
      'Built-in control knob for volume and media control',
      'Mac and Windows layout support with dedicated keycaps',
      'Up to 900 hours battery life in Bluetooth mode'
    ],
    specifications: {
      'Brand': 'ASUS ROG',
      'Model': 'ROG Azoth',
      'Switch Type': 'ROG NX Mechanical (Hot-swappable)',
      'Layout': '75% Compact (84 keys)',
      'Connectivity': 'Tri-mode (2.4GHz, Bluetooth 5.1, USB-C)',
      'Battery Life': 'Up to 900 hours (Bluetooth)',
      'Polling Rate': '1000Hz (Wired), 125Hz (Wireless)',
      'RGB Lighting': 'Per-key RGB with Aura Sync',
      'Keycaps': 'PBT Doubleshot',
      'Cable': 'Detachable USB-C braided cable',
      'Weight': '1.1kg',
      'Dimensions': '326 x 138 x 40mm'
    },
    inTheBox: [
      '1x ROG Azoth Mechanical Keyboard',
      '1x USB-C to USB-A Cable (1.8m)',
      '1x ROG USB RF 2.4GHz Dongle',
      '1x Switch Puller Tool',
      '1x Keycap Puller Tool',
      '1x Extra Keycap Set (Mac layout)',
      '1x Quick Start Guide',
      '1x Warranty Card',
      '1x ROG Thank You Card'
    ],
    warranty: '2-year international warranty with premium support',
    compatibility: ['Windows 10/11', 'Mac OS', 'Linux', 'PlayStation 5', 'Xbox Series X/S'],
    highlights: [
      'Premium gasket mount for superior typing experience',
      'OLED display for customization and stats',
      'Hot-swappable switches for easy customization',
      'Three connectivity modes for maximum flexibility'
    ]
  },
  {
    name: "Logitech G Pro X TKL",
    price: 89.99,
    imageUrl: "https://i.ytimg.com/vi/HCH89Y0wQl4/maxresdefault.jpg",
    category: "Keyboards",
    description: "A high-performance tenkeyless keyboard designed for pro gamers. Features swappable switches, LIGHTSYNC RGB, and durable build quality.",
    stock: 50,
    available: true,
    brand: 'Logitech G',
    features: [
      'GX mechanical switches with hot-swappable design (Red, Blue, Brown)',
      'Tenkeyless compact design for more mouse space',
      'LIGHTSYNC RGB per-key lighting with custom effects',
      'Detachable USB-C cable for portability',
      'Tournament-tested durability and reliability',
      'Onboard memory for storing lighting profiles',
      'Aircraft-grade aluminum top case',
      'Professional esports ready performance',
      'G HUB software for advanced customization',
      'Anti-ghosting with full key rollover'
    ],
    specifications: {
      'Brand': 'Logitech G',
      'Model': 'G Pro X TKL',
      'Switch Type': 'GX Mechanical (Hot-swappable)',
      'Layout': 'Tenkeyless (87 keys)',
      'Connectivity': 'USB-C Wired',
      'Polling Rate': '1000Hz',
      'RGB Lighting': 'Per-key LIGHTSYNC RGB',
      'Keycaps': 'PBT',
      'Cable': 'Detachable USB-C (1.8m)',
      'Weight': '980g',
      'Dimensions': '361 x 153 x 34mm',
      'Key Rollover': 'N-key rollover (NKRO)'
    },
    inTheBox: [
      '1x Logitech G Pro X TKL Keyboard',
      '1x Detachable USB-C Cable',
      '1x Switch Puller',
      '1x User Documentation',
      '1x Warranty Information'
    ],
    warranty: '2-year limited hardware warranty',
    compatibility: ['Windows 7 or later', 'Mac OS X 10.11 or later'],
    highlights: [
      'Used by professional esports players worldwide',
      'Compact tenkeyless design saves desk space',
      'Hot-swappable switches for customization',
      'Durable aluminum construction'
    ]
  },
  {
    name: "ASUS ROG Gladius III",
    price: 49.99,
    imageUrl: "https://dlcdnwebimgs.asus.com/files/media/EE439FEA-4235-4FAB-B716-3013D4580D2A/V1/img/main/video-1.jpg",
    category: "Mouses",
    description: "A premium gaming mouse with ultra-fast optical switches, ergonomic design, and swappable switches for customization.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG',
    features: [
      'ROG Micro Switch with 70-million-click durability',
      'Hot-swappable socket design for easy switch replacement',
      'Pixart PAW3370 optical sensor up to 26,000 DPI',
      'Ergonomic right-handed design with textured side grips',
      'Aura Sync RGB lighting with customizable effects',
      'Ultra-lightweight 79g design for quick movements',
      'DPI On-The-Scroll button for instant sensitivity changes',
      'Paracord cable for minimal drag',
      'PTFE mouse feet for smooth gliding',
      'Exclusive push-fit switch socket design for easy modding'
    ],
    specifications: {
      'Brand': 'ASUS ROG',
      'Model': 'ROG Gladius III',
      'Sensor': 'Pixart PAW3370 Optical',
      'DPI Range': '100 - 26,000 DPI',
      'Polling Rate': 'Up to 1000Hz',
      'Buttons': '6 programmable buttons',
      'Cable': 'Paracord cable (2m)',
      'RGB Lighting': 'Aura Sync RGB',
      'Weight': '79g (without cable)',
      'Dimensions': '127 x 67 x 45mm',
      'Grip Style': 'Ergonomic right-handed'
    },
    inTheBox: [
      '1x ROG Gladius III Gaming Mouse',
      '1x Paracord Cable',
      '2x Extra ROG Micro Switches',
      '1x Switch Installation Guide',
      '1x ROG Sticker',
      '1x Quick Start Guide',
      '1x Warranty Card'
    ],
    warranty: '2-year international warranty',
    compatibility: ['Windows 10 or later', 'Mac OS'],
    highlights: [
      'Hot-swappable switches for ultimate customization',
      'Ultra-precise 26,000 DPI sensor',
      'Lightweight 79g design for speed',
      'Ergonomic shape for all-day comfort'
    ]
  },
  {
    name: "Razer DeathAdder V3 Pro",
    price: 59.99,
    imageUrl: "https://i.ytimg.com/vi/PkRmgEs7QD0/maxresdefault.jpg",
    category: "Mouses",
    description: "A lightweight wireless gaming mouse with Focus Pro 30K Optical Sensor, ergonomic shape, and HyperSpeed wireless technology.",
    stock: 50,
    available: true,
    brand: 'Razer',
    features: [
      'Focus Pro 30K optical sensor with 30,000 DPI',
      'Razer HyperSpeed Wireless technology for lag-free performance',
      'Ultra-lightweight 63g design for fast movements',
      'Optical mouse switches Gen-3 for instant actuation',
      'Up to 90 hours of battery life',
      'Dual wireless and wired connectivity',
      'Ergonomic right-handed shape',
      'Razer Chroma RGB lighting',
      'PTFE mouse feet for smooth gliding',
      '8 programmable buttons via Razer Synapse 3'
    ],
    specifications: {
      'Brand': 'Razer',
      'Model': 'DeathAdder V3 Pro',
      'Sensor': 'Focus Pro 30K Optical',
      'DPI Range': 'Up to 30,000 DPI',
      'Polling Rate': '1000Hz',
      'Connectivity': 'HyperSpeed Wireless + USB-C Wired',
      'Battery Life': 'Up to 90 hours',
      'Buttons': '8 programmable buttons',
      'Weight': '63g',
      'Dimensions': '128 x 68 x 44mm',
      'Cable': 'Razer Speedflex Cable (USB-C)'
    },
    inTheBox: [
      '1x Razer DeathAdder V3 Pro',
      '1x HyperSpeed Wireless USB Dongle',
      '1x USB-C Speedflex Cable',
      '1x Important Product Information Guide'
    ],
    warranty: '2-year manufacturer warranty',
    compatibility: ['Windows 10 (64-bit) or later', 'Mac OS'],
    highlights: [
      'Incredibly lightweight at only 63g',
      'Best-in-class 30K DPI sensor',
      '90-hour battery life for extended gaming',
      'Iconic ergonomic DeathAdder shape'
    ]
  },
  {
    name: "ASUS ROG Swift OLED",
    price: 299.99,
    imageUrl: "https://i.ytimg.com/vi/OUHN7CAX2tM/maxresdefault.jpg",
    category: "Monitors",
    description: "A cutting-edge OLED gaming monitor with ultra-fast response time, 144Hz refresh rate, and HDR support.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG'
  },
  {
    name: "Sony DualSense Edge",
    price: 199.99,
    imageUrl: "https://i.ytimg.com/vi_webp/86NQplr16is/maxresdefault.webp",
    category: "Controllers",
    description: "The Sony DualSense Edge is a high-performance customizable controller for PlayStation 5, offering enhanced ergonomics, adjustable triggers, and modular stick components for pro-level gaming.",
    stock: 50,
    available: true,
    brand: 'Sony'
  },
  {
    name: "SteelSeries Apex Pro TKL",
    price: 129.99,
    imageUrl: "https://cdn.mos.cms.futurecdn.net/w8skZGMswxNDphVvE8oWwe-1200-80.jpg",
    category: "Keyboards",
    description: "Features adjustable OmniPoint switches for customizable actuation, an OLED display, and premium build quality.",
    stock: 50,
    available: true,
    brand: 'SteelSeries'
  },
  {
    name: "ROG Claymore II",
    price: 89.99,
    imageUrl: "https://i.ytimg.com/vi/pZ3fIVXF_dI/maxresdefault.jpg",
    category: "Keyboards",
    description: "A modular mechanical keyboard with wireless capability, customizable keys, and a detachable numpad.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG'
  },
  {
    name: "ROG Strix Scope RX",
    price: 89.99,
    imageUrl: "https://dlcdnwebimgs.asus.com/files/media/E8ACD830-BEE5-4EC2-A035-437FF86731E4/img/fal/ROG%20Strix%20Scope%20RX%20IP57.png",
    category: "Keyboards",
    description: "A durable mechanical keyboard with optical switches, customizable RGB lighting, and IP57 water resistance.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG'
  },
  {
    name: "ASUS ROG Keris Wireless",
    price: 49.99,
    imageUrl: "https://i.ytimg.com/vi/EewuEtob60o/maxresdefault.jpg",
    category: "Mouses",
    description: "A lightweight wireless gaming mouse with precision optical sensor, ergonomic design, and swappable micro switches.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG'
  },
  {
    name: "Razer Wolverine V2 Pro",
    price: 149.99,
    imageUrl: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/667c17181051001.65153cebc45a1.png",
    category: "Accessories",
    description: "The Razer Wolverine V2 Pro is an elite gaming controller featuring remappable buttons, mecha-tactile action buttons, and Razer HyperTrigger for competitive edge in esports.",
    stock: 50,
    available: true,
    brand: 'Razer'
  },
  {
    name: "ASUS ROG Chakram X",
    price: 159.99,
    imageUrl: "https://i.ytimg.com/vi/uDfWT8h4y3M/maxresdefault.jpg",
    category: "Mouses",
    description: "ASUS ROG Chakram X is a premium wireless gaming mouse with a built-in joystick, adjustable DPI, and optical switches for ultra-responsive gameplay.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG'
  },
  {
    name: "ASUS ROG Fusion II 500",
    price: 179.99,
    imageUrl: "https://i.ytimg.com/vi/83RW6pNqL-0/maxresdefault.jpg",
    category: "Headsets",
    description: "The ASUS ROG Fusion II 500 is a high-fidelity gaming headset with AI noise-canceling microphone, immersive surround sound, and ergonomic ear cushions for long gaming sessions.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG'
  },
  {
    name: "Sony INZONE M9 II",
    price: 899.99,
    imageUrl: "https://i.ytimg.com/vi/gwhhOrRlS00/hq720.jpg?sqp=-oaymwEhCK4FEIIDSFryq4qpAxMIARUAAAAAGAElAADIQj0AgKJD&rs=AOn4CLAupaUaLxhQl_F-IUkNkzW9TVfEpA",
    category: "Monitors",
    description: "The Sony INZONE M9 II is a premium gaming monitor with 4K resolution, 144Hz refresh rate, HDR support, and NVIDIA G-Sync for a flawless gaming experience.",
    stock: 50,
    available: true,
    brand: 'Sony'
  },
  {
    name: "SCUF Instinct Pro",
    price: 229.99,
    imageUrl: "https://i.ytimg.com/vi/wWSzZQBzbos/maxresdefault.jpg",
    category: "Accessories",
    description: "The SCUF Instinct Pro is a high-end gaming controller for Xbox and PC, featuring remappable paddles, adjustable triggers, and enhanced grip for superior performance.",
    stock: 50,
    available: true,
    brand: 'SCUF'
  },
  {
    name: "Logitech G Pro X Superlight 2",
    price: 159.99,
    imageUrl: "https://i.ytimg.com/vi/gdfqvCcpciI/maxresdefault.jpg",
    category: "Mouses",
    description: "The Logitech G Pro X Superlight 2 is an ultra-lightweight wireless gaming mouse with HERO 25K sensor, zero-additive PTFE feet, and pro-grade performance.",
    stock: 50,
    available: true,
    brand: 'Logitech G'
  },
  {
    name: "Sony INZONE H9",
    price: 299.99,
    imageUrl: "https://images.squarespace-cdn.com/content/v1/62d8fdd58926e80bb016e15f/1659892032027-BTN0B3H3YGMJKZXITRE1/h903.jpeg",
    category: "Headsets",
    description: "A premium wireless gaming headset with 3D spatial audio, noise cancellation, and long battery life.",
    stock: 50,
    available: true,
    brand: 'Sony'
  },
  {
    name: "Sony PS VR2",
    price: 39.99,
    imageUrl: "https://www.rollingstone.com/wp-content/uploads/2023/02/PSVR2_Featured.png",
    category: "Accessories",
    description: "A next-generation virtual reality headset designed for PlayStation 5, featuring 4K HDR visuals and eye-tracking technology.",
    stock: 50,
    available: true,
    brand: 'Sony'
  },
  {
    name: "ASUS ROG Delta S Wireless",
    price: 199.99,
    imageUrl: "https://i.ytimg.com/vi/t4qyQnk4GZ0/maxresdefault.jpg",
    category: "Headsets",
    description: "ASUS ROG Delta S Wireless is a top-tier gaming headset featuring lossless 2.4GHz connectivity, AI noise cancellation, and immersive hi-fi audio quality.",
    stock: 50,
    available: true,
    brand: 'ASUS ROG'
  },
  {
    name: "Xbox Elite Series 2",
    price: 179.99,
    imageUrl: "https://i.ytimg.com/vi/CGt6BnOLUnc/hq720.jpg?sqp=-oaymwEhCK4FEIIDSFryq4qpAxMIARUAAAAAGAElAADIQj0AgKJD&rs=AOn4CLAX-EiPJWfC29TE0XBgthllOqtAIg",
    category: "Accessories",
    description: "The Microsoft Xbox Elite Series 2 Wireless Controller is designed for competitive gamers, featuring adjustable tension thumbsticks, shorter hair trigger locks, and interchangeable components for a customized gaming experience.",
    stock: 50,
    available: true,
    brand: 'Microsoft'
  },
  {
    name: "Razer Raptor 27",
    price: 699.99,
    imageUrl: "https://uploads-us-west-2.insided.com/razer-us/attachment/531766_18169eb51c48d28f43abe018bb1fb1ab.png",
    category: "Monitors",
    description: "The Razer Raptor 27 is a high-performance gaming monitor with a 165Hz refresh rate, HDR400 support, and ultra-low motion blur for smooth gameplay.",
    stock: 50,
    available: true,
    brand: 'Razer'
  },
  {
    name: "SteelSeries Arctis Nova Pro",
    price: 349.99,
    imageUrl: "https://www.vortez.net/news_file/25931_steelseries-arctis-nova-pro-wireless-white-for-xbox-and-ps5.jpg",
    category: "Headsets",
    description: "The SteelSeries Arctis Nova Pro is a wireless gaming headset with active noise cancellation, premium audio drivers, and 360-degree spatial sound.",
    stock: 50,
    available: true,
    brand: 'SteelSeries'
  },
  {
    name: "Razer BlackShark V2 Pro",
    price: 179.99,
    imageUrl: "https://assets2.razerzone.com/images/pnx.assets/0de78efe3441114d8a92590145fff4c8/razer-blackshark-v2-pro-2023_ogimage-1200x630.jpg",
    category: "Headsets",
    description: "The Razer BlackShark V2 Pro is a wireless esports headset with THX Spatial Audio, HyperClear supercardioid mic, and memory foam ear cushions for comfort.",
    stock: 50,
    available: true,
    brand: 'Razer'
  },
  {
    name: "Meta Quest 3",
    price: 499.99,
    imageUrl: "https://www.livemint.com/lm-img/img/2023/06/02/600x338/meta_q3_1685698069565_1685698081212.jpg",
    category: "Accessories",
    description: "The Meta Quest 3 is an advanced standalone VR headset featuring high-resolution mixed reality, improved processing power, and a slimmer design for immersive gaming and entertainment without the need for a PC or console.",
    stock: 50,
    available: true,
    brand: 'Meta'
  },
  {
    name: "Corsair K70 RGB Pro",
    price: 169.99,
    imageUrl: "https://images.unsplash.com/photo-1656711081969-9d16ebc2d210?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBrZXlib2FyZCUyMG1lY2hhbmljYWx8ZW58MXx8fHwxNzY4OTIxNTg5fDA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Keyboards",
    description: "Premium mechanical gaming keyboard with Cherry MX switches, per-key RGB lighting, tournament switch, and durable aluminum frame for competitive gaming.",
    stock: 50,
    available: true,
    brand: 'Corsair',
    features: [
      'Genuine Cherry MX mechanical switches for precise actuation',
      'Per-key RGB backlighting with dynamic lighting effects',
      'Tournament switch for instant profile switching',
      'Durable brushed aluminum frame',
      'Dedicated media keys and volume wheel',
      '100% anti-ghosting with full key rollover',
      'Detachable soft-touch wrist rest',
      'USB pass-through port for convenience',
      'iCUE software for advanced customization',
      'Textured keycaps for better grip'
    ],
    specifications: {
      'Brand': 'Corsair',
      'Model': 'K70 RGB Pro',
      'Switch Type': 'Cherry MX (Red/Speed/Brown)',
      'Layout': 'Full-size (104 keys)',
      'Connectivity': 'USB 2.0 Type-A',
      'Polling Rate': '1000Hz',
      'RGB Lighting': 'Per-key RGB with iCUE',
      'Keycaps': 'ABS Double-shot',
      'Cable': 'Braided USB cable (1.8m)',
      'Weight': '1.2kg',
      'Dimensions': '440 x 166 x 38mm',
      'Durability': '50 million keystrokes'
    },
    inTheBox: [
      '1x Corsair K70 RGB Pro Keyboard',
      '1x Detachable Wrist Rest',
      '1x Braided USB Cable',
      '1x Keycap Puller',
      '1x Quick Start Guide',
      '1x Warranty Information'
    ],
    warranty: '2-year warranty with 24/7 customer support',
    compatibility: ['Windows 10/11', 'Mac OS'],
    highlights: [
      'Premium Cherry MX switches',
      'Tournament-grade aluminum construction',
      'Advanced iCUE RGB customization',
      'Professional esports ready'
    ]
  },
  {
    name: "Logitech G502 X Plus",
    price: 159.99,
    imageUrl: "https://images.unsplash.com/photo-1616296425622-4560a2ad83de?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBtb3VzZSUyMHJnYnxlbnwxfHx8fDE3Njg5MTc2Mzd8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Mouses",
    description: "Advanced wireless gaming mouse with HERO 25K sensor, LIGHTFORCE hybrid switches, and LIGHTSYNC RGB. Features 13 programmable buttons and up to 120 hours of battery life.",
    stock: 50,
    available: true,
    brand: 'Logitech G',
    features: [
      'HERO 25K sensor with 1:1 tracking accuracy',
      'LIGHTFORCE hybrid optical-mechanical switches',
      'LIGHTSPEED wireless technology (1ms response)',
      '13 programmable buttons for complex macros',
      'Dual-mode scroll wheel (ratchet and free-spin)',
      'LIGHTSYNC RGB with 16.8 million colors',
      'Up to 120 hours of battery life',
      'POWERPLAY wireless charging compatible',
      'Adjustable weight system (optional)',
      'G HUB software for full customization'
    ],
    specifications: {
      'Brand': 'Logitech G',
      'Model': 'G502 X Plus',
      'Sensor': 'HERO 25K Optical',
      'DPI Range': '100 - 25,600 DPI',
      'Polling Rate': '1000Hz',
      'Connectivity': 'LIGHTSPEED Wireless + USB-C',
      'Battery Life': 'Up to 120 hours',
      'Buttons': '13 programmable buttons',
      'Weight': '102g',
      'Dimensions': '131 x 79 x 42mm',
      'Cable': 'USB-C to USB-A charging cable'
    },
    inTheBox: [
      '1x Logitech G502 X Plus Mouse',
      '1x LIGHTSPEED USB Receiver',
      '1x USB-C Charging Cable',
      '1x User Documentation'
    ],
    warranty: '2-year limited hardware warranty',
    compatibility: ['Windows 10 or later', 'Mac OS', 'Chrome OS'],
    highlights: [
      'Iconic G502 design with modern upgrades',
      'Hybrid optical-mechanical switches',
      '13 programmable buttons',
      '120-hour battery life'
    ]
  },
  {
    name: "HyperX Cloud Alpha Wireless",
    price: 199.99,
    imageUrl: "https://images.unsplash.com/photo-1629429407756-4a7703614972?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBoZWFkc2V0fGVufDF8fHx8MTc2ODkyNTE0MXww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Headsets",
    description: "Wireless gaming headset with industry-leading 300-hour battery life, dual chamber drivers for immersive audio, and DTS Headphone:X spatial audio technology.",
    stock: 50,
    available: true,
    brand: 'HyperX',
    features: [
      'Incredible 300-hour battery life on single charge',
      'HyperX Dual Chamber Drivers for distinct audio',
      'DTS Headphone:X spatial audio for immersion',
      '2.4GHz lossless wireless connection',
      'Detachable noise-cancelling microphone',
      'Durable aluminum frame construction',
      'Memory foam ear cushions for comfort',
      'LED battery indicator on earcup',
      'Compatible with PC, PS5, PS4, and Nintendo Switch',
      'HyperX NGENUITY software support'
    ],
    specifications: {
      'Brand': 'HyperX',
      'Model': 'Cloud Alpha Wireless',
      'Driver': 'Dual Chamber 50mm',
      'Frequency Response': '15Hz - 21kHz',
      'Connectivity': '2.4GHz Wireless',
      'Battery Life': 'Up to 300 hours',
      'Microphone': 'Detachable noise-cancelling',
      'Weight': '318g',
      'Cable': 'USB-C charging cable',
      'Compatibility': 'PC, PS5, PS4, Switch'
    },
    inTheBox: [
      '1x HyperX Cloud Alpha Wireless Headset',
      '1x Detachable Microphone',
      '1x USB Wireless Adapter',
      '1x USB-C to USB-A Charging Cable',
      '1x Quick Start Guide'
    ],
    warranty: '2-year warranty',
    compatibility: ['PC', 'PlayStation 5', 'PlayStation 4', 'Nintendo Switch'],
    highlights: [
      '300-hour battery life - longest in class',
      'DTS Headphone:X spatial audio',
      'Dual chamber drivers',
      'Premium comfort for marathon sessions'
    ]
  },
  {
    name: "HyperX Fury S Pro",
    price: 34.99,
    imageUrl: "https://images.unsplash.com/photo-1585920132811-81503adbc0c3?w=800",
    category: "Accessories",
    description: "Professional gaming mouse pad with anti-fray stitching.",
    stock: 50,
    available: true,
    brand: 'HyperX'
  },
  // Samsung Brand Products
  {
    name: "Samsung Odyssey Neo G8",
    price: 1199.99,
    imageUrl: "https://images.unsplash.com/photo-1616763355548-1b606f439f86?w=800",
    category: "Monitors",
    description: "32-inch 4K curved gaming monitor with 240Hz refresh rate and Quantum Mini-LED technology.",
    stock: 50,
    available: true,
    brand: 'Samsung'
  },
  {
    name: "Samsung Odyssey Ark",
    price: 2999.99,
    imageUrl: "https://images.unsplash.com/photo-1585509133301-4bbf1d2cd6f4?w=800",
    category: "Monitors",
    description: "55-inch curved cockpit gaming screen with rotating display and Quantum Matrix technology.",
    stock: 50,
    available: true,
    brand: 'Samsung'
  },
  // SCUF Brand Products
  {
    name: "SCUF Reflex Pro",
    price: 259.99,
    imageUrl: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=800",
    category: "Controllers",
    description: "High-performance PS5 controller with adaptive triggers and customizable paddles.",
    stock: 50,
    available: true,
    brand: 'SCUF'
  },
  {
    name: "SCUF Envision Pro",
    price: 279.99,
    imageUrl: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=800",
    category: "Controllers",
    description: "Premium wired gaming controller for PC with instant triggers and remappable buttons.",
    stock: 50,
    available: true,
    brand: 'SCUF'
  },
  // Microsoft Brand Products
  {
    name: "Xbox Wireless Headset",
    price: 99.99,
    imageUrl: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcf?w=800",
    category: "Headsets",
    description: "Official Xbox wireless gaming headset with spatial audio and auto-mute.",
    stock: 50,
    available: true,
    brand: 'Microsoft'
  },
  {
    name: "Xbox Adaptive Controller",
    price: 89.99,
    imageUrl: "https://images.unsplash.com/photo-1612835362596-343b3f7891e6?w=800",
    category: "Controllers",
    description: "Unified hub for devices that makes gaming more accessible.",
    stock: 50,
    available: true,
    brand: 'Microsoft'
  },
  // Meta Brand Products
  {
    name: "Meta Quest 3 Elite Strap",
    price: 69.99,
    imageUrl: "https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=800",
    category: "Accessories",
    description: "Enhanced comfort strap with battery for extended VR gaming sessions.",
    stock: 50,
    available: true,
    brand: 'Meta'
  },
  {
    name: "Meta Quest Pro",
    price: 999.99,
    imageUrl: "https://images.unsplash.com/photo-1626387346567-b34d4ddf4fa7?w=800",
    category: "Accessories",
    description: "Advanced VR headset with mixed reality capabilities and eye tracking for professional gaming.",
    stock: 50,
    available: true,
    brand: 'Meta'
  },
  // Secretlab Brand Products
  {
    name: "Secretlab OMEGA 2024",
    price: 469.99,
    imageUrl: "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800",
    category: "Accessories",
    description: "Premium gaming chair with NEO™ Hybrid Leatherette and built-in lumbar support.",
    stock: 50,
    available: true,
    brand: 'Secretlab'
  },
  {
    name: "Secretlab Magnus Pro",
    price: 799.99,
    imageUrl: "https://images.unsplash.com/photo-1616627988732-e49115d59d42?w=800",
    category: "Accessories",
    description: "Metal gaming desk with cable management system and customizable RGB lighting.",
    stock: 50,
    available: true,
    brand: 'Secretlab'
  },
  // FlexiSpot Brand Products
  {
    name: "FlexiSpot E8",
    price: 549.99,
    imageUrl: "https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?w=800",
    category: "Accessories",
    description: "Standing desk with dual motor system and programmable height presets.",
    stock: 50,
    available: true,
    brand: 'FlexiSpot'
  },
  {
    name: "FlexiSpot BS14",
    price: 249.99,
    imageUrl: "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800",
    category: "Accessories",
    description: "Ergonomic gaming chair with breathable mesh and 3D adjustable armrests.",
    stock: 50,
    available: true,
    brand: 'FlexiSpot'
  },
  // Elgato Brand Products
  {
    name: "Elgato Stream Deck",
    price: 149.99,
    imageUrl: "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800",
    category: "Accessories",
    description: "15-key customizable controller for streaming with LCD keys and app integration.",
    stock: 50,
    available: true,
    brand: 'Elgato'
  },
  {
    name: "Elgato Key Light",
    price: 199.99,
    imageUrl: "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?w=800",
    category: "Accessories",
    description: "Professional LED panel light with app control for streaming and content creation.",
    stock: 50,
    available: true,
    brand: 'Elgato'
  },
  // Additional products from original brands
  {
    name: "Samsung Odyssey G9",
    price: 1299.99,
    imageUrl: "https://images.unsplash.com/photo-1632064824547-e77c36851495?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBtb25pdG9yJTIwdWx0cmF3aWRlfGVufDF8fHx8MTc2ODkyNTE0Mnww&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Monitors",
    description: "49-inch super ultra-wide curved gaming monitor with QLED technology, 240Hz refresh rate, 1ms response time, and G-Sync compatibility for the ultimate immersive gaming experience.",
    stock: 50,
    available: true,
    brand: 'Samsung',
    features: [
      'Massive 49-inch super ultra-wide display (32:9 aspect ratio)',
      '1000R curved screen for maximum immersion',
      'Dual QHD resolution (5120 x 1440)',
      'Quantum Dot QLED technology for vivid colors',
      'Blazing fast 240Hz refresh rate',
      '1ms response time (GTG)',
      'NVIDIA G-Sync and AMD FreeSync Premium Pro',
      'HDR1000 certification for stunning visuals',
      'Picture-by-Picture and Picture-in-Picture modes',
      'Eye Saver Mode and Flicker Free technology'
    ],
    specifications: {
      'Brand': 'Samsung',
      'Model': 'Odyssey G9',
      'Screen Size': '49 inches',
      'Resolution': '5120 x 1440 (Dual QHD)',
      'Aspect Ratio': '32:9',
      'Curvature': '1000R',
      'Refresh Rate': '240Hz',
      'Response Time': '1ms (GTG)',
      'Panel Type': 'VA QLED',
      'HDR': 'HDR1000',
      'Connectivity': 'HDMI 2.0, DisplayPort 1.4, USB Hub',
      'Weight': '14.1kg'
    },
    inTheBox: [
      '1x Samsung Odyssey G9 Monitor',
      '1x Power Cable',
      '1x DisplayPort Cable',
      '1x HDMI Cable',
      '1x USB Cable',
      '1x Quick Setup Guide',
      '1x Warranty Card'
    ],
    warranty: '3-year manufacturer warranty',
    compatibility: ['Windows PC', 'Mac', 'PlayStation 5', 'Xbox Series X'],
    highlights: [
      'Massive 49-inch super ultra-wide display',
      '240Hz refresh rate for ultra-smooth gaming',
      '1000R curve wraps around your field of view',
      'HDR1000 for stunning visual quality'
    ]
  },
  {
    name: "Secretlab TITAN Evo 2024",
    price: 549.99,
    imageUrl: "https://images.unsplash.com/photo-1636487658609-28282bb5a3a0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBjaGFpcnxlbnwxfHx8fDE3Njg4ODcxOTJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Accessories",
    description: "Award-winning gaming chair with NEO™ Hybrid Leatherette, 4-way L-ADAPT™ lumbar support, and magnetic memory foam head pillow. Designed for 12+ hour gaming sessions.",
    stock: 50,
    available: true,
    brand: 'Secretlab',
    features: [
      'NEO™ Hybrid Leatherette - 12x more durable than PU leather',
      '4-way L-ADAPT™ lumbar support system',
      'Magnetic memory foam head pillow',
      'Multi-tilt mechanism with up to 165° recline',
      'CloudSwap™ seat cushioning for ultimate comfort',
      'Cold-cure foam that retains shape for years',
      '60mm PU-coated wheels (carpet and hard floors)',
      'Aluminum wheelbase for maximum stability',
      'Full metal 4D armrests',
      'Supports up to 285 lbs (130kg)'
    ],
    specifications: {
      'Brand': 'Secretlab',
      'Model': 'TITAN Evo 2024',
      'Material': 'NEO™ Hybrid Leatherette',
      'Lumbar Support': '4-way L-ADAPT™',
      'Recline': 'Up to 165°',
      'Weight Capacity': '130kg (285 lbs)',
      'Armrests': '4D adjustable',
      'Wheelbase': 'Aluminum (60mm wheels)',
      'Sizes Available': 'Small, Regular, XL',
      'Warranty': '5-year extended warranty'
    },
    inTheBox: [
      '1x Secretlab TITAN Evo 2024 Chair',
      '1x Magnetic Memory Foam Head Pillow',
      '1x Assembly Tools',
      '1x Assembly Instructions',
      '1x Warranty Card'
    ],
    warranty: '5-year extended warranty on all parts',
    compatibility: ['Universal - fits all desk setups'],
    highlights: [
      'Award-winning design by esports pros',
      '12+ hours of comfort for marathon sessions',
      '4-way adaptive lumbar support',
      '5-year warranty for peace of mind'
    ]
  },
  {
    name: "FlexiSpot E7 Pro Plus",
    price: 699.99,
    imageUrl: "https://images.unsplash.com/photo-1594636797501-ef436e157819?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBkZXNrJTIwc2V0dXB8ZW58MXx8fHwxNzY4ODI0NDQxfDA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Accessories",
    description: "Premium electric standing desk with quad motors, smooth height adjustment (22-48 inches), anti-collision technology, and 4 memory presets. Perfect for gaming and productivity.",
    stock: 50,
    available: true,
    brand: 'FlexiSpot',
    features: [
      'Quad-motor system for ultra-smooth, silent operation',
      'Height range: 22" to 48" for sitting and standing',
      'Anti-collision technology for safety',
      '4 memory presets for instant height adjustment',
      'LED control panel with USB charging ports',
      'Solid carbon steel frame (355 lbs capacity)',
      'Dual crossbars for maximum stability',
      'Cable management tray included',
      'Desktop sizes from 48" to 80" wide',
      'Child lock function for safety'
    ],
    specifications: {
      'Brand': 'FlexiSpot',
      'Model': 'E7 Pro Plus',
      'Motors': 'Quad-motor system',
      'Height Range': '22" - 48" (55.9cm - 121.9cm)',
      'Weight Capacity': '355 lbs (161kg)',
      'Speed': '1.5 inches per second',
      'Desktop Width': '48" - 80"',
      'Desktop Depth': '24" - 30"',
      'Frame Material': 'Carbon steel',
      'Noise Level': '<45dB',
      'Memory Presets': '4 positions'
    },
    inTheBox: [
      '1x FlexiSpot E7 Pro Plus Frame',
      '1x Desktop (if bundle purchased)',
      '1x LED Control Panel',
      '1x Cable Management Tray',
      '1x Assembly Hardware',
      '1x Installation Manual'
    ],
    warranty: '10-year warranty on frame, 5-year warranty on motors',
    compatibility: ['Universal - all gaming/office setups'],
    highlights: [
      'Quad-motor system for silent operation',
      '355 lbs weight capacity',
      'Anti-collision safety feature',
      '10-year warranty on frame'
    ]
  },
  {
    name: "Razer Gigantus V2",
    price: 49.99,
    imageUrl: "https://images.unsplash.com/photo-1629429408209-1f912961dbd8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBtb3VzZXBhZHxlbnwxfHx8fDE3Njg5MjUxNDJ8MA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Accessories",
    description: "XXL textured micro-weave cloth gaming mouse pad designed for pixel-precise targeting and optimized tracking. Features anti-slip rubber base and thick cushioning.",
    stock: 50,
    available: true,
    brand: 'Razer',
    features: [
      'XXL size for keyboard and mouse (36" x 17")',
      'Textured micro-weave cloth surface',
      'Optimized for all mouse sensors and sensitivity settings',
      'Thick, high-density rubber foam base',
      'Anti-slip rubber base prevents movement',
      'Highly portable with rollable design',
      'Stitched edges prevent fraying',
      'Water-resistant coating',
      'Easy to clean surface',
      'Compatible with all gaming mice'
    ],
    specifications: {
      'Brand': 'Razer',
      'Model': 'Gigantus V2 XXL',
      'Size': 'XXL (36" x 17" / 940mm x 410mm)',
      'Thickness': '4mm',
      'Surface': 'Textured micro-weave cloth',
      'Base': 'Anti-slip rubber',
      'Edge': 'Stitched',
      'Weight': '680g',
      'Compatibility': 'All mouse sensors'
    },
    inTheBox: [
      '1x Razer Gigantus V2 XXL Mouse Pad',
      '1x Product Information Guide'
    ],
    warranty: '2-year manufacturer warranty',
    compatibility: ['All gaming mice and keyboards'],
    highlights: [
      'XXL size accommodates full setup',
      'Optimized for pixel-precise accuracy',
      'Anti-slip base for stability',
      'Stitched edges prevent fraying'
    ]
  },
  {
    name: "Elgato Facecam Pro",
    price: 299.99,
    imageUrl: "https://images.unsplash.com/photo-1619190324856-af3f6eb55601?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3ZWJjYW0lMjBzdHJlYW1pbmd8ZW58MXx8fHwxNzY4OTI1MTQzfDA&ixlib=rb-4.1.0&q=80&w=1080",
    category: "Accessories",
    description: "Professional 4K60 webcam with Sony STARVIS sensor, advanced light correction, and raw uncompressed video output. Perfect for streaming and content creation.",
    stock: 50,
    available: true,
    brand: 'Elgato',
    features: [
      'True 4K resolution at 60fps',
      'Sony STARVIS CMOS sensor for superior low-light performance',
      'Fixed focus lens with f/2.4 aperture',
      'Advanced light correction technology',
      'Uncompressed video output via USB 3.0',
      'Flash memory for firmware updates',
      'Premium all-metal construction',
      'Camera Hub software for complete control',
      'Privacy shutter included',
      'Tripod-ready with standard 1/4" mount'
    ],
    specifications: {
      'Brand': 'Elgato',
      'Model': 'Facecam Pro',
      'Resolution': '4K (3840 x 2160) at 60fps',
      'Sensor': 'Sony STARVIS CMOS',
      'Lens': 'Fixed focus, f/2.4 aperture',
      'Field of View': '82° diagonal',
      'Connectivity': 'USB 3.0 Type-C',
      'Encoding': 'Uncompressed',
      'Compatibility': 'Windows 10/11 (64-bit), Mac OS 11+',
      'Mounting': '1/4" tripod thread'
    },
    inTheBox: [
      '1x Elgato Facecam Pro',
      '1x Monitor Mount',
      '1x Lens Cap',
      '1x USB-C Cable (6.5 ft)',
      '1x Quick Start Guide'
    ],
    warranty: '2-year warranty',
    compatibility: ['Windows 10/11 (64-bit)', 'Mac OS 11 or later', 'OBS', 'Streamlabs', 'XSplit'],
    highlights: [
      'Professional 4K60 streaming quality',
      'Sony STARVIS sensor for low-light excellence',
      'Uncompressed video for maximum quality',
      'Premium metal construction'
    ]
  },
  // Razer Brand Products
  {
    name: "Razer DeathAdder V3",
    price: 69.99,
    imageUrl: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=800",
    category: "Mouses",
    description: "Ultra-lightweight ergonomic gaming mouse with Focus Pro sensor.",
    stock: 50,
    available: true,
    brand: 'Razer'
  },
  {
    name: "Razer BlackWidow V4",
    price: 179.99,
    imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800",
    category: "Keyboards",
    description: "Mechanical gaming keyboard with Green switches and Chroma RGB.",
    stock: 50,
    available: true,
    brand: 'Razer'
  },
  {
    name: "Razer Kraken V3",
    price: 99.99,
    imageUrl: "https://images.unsplash.com/photo-1545127398-14699f92334b?w=800",
    category: "Headsets",
    description: "7.1 surround sound gaming headset with THX Spatial Audio.",
    stock: 50,
    available: true,
    brand: 'Razer'
  },
  {
    name: "Razer Firefly V2",
    price: 59.99,
    imageUrl: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=800",
    category: "Accessories",
    description: "Hard gaming mouse mat with customizable Chroma RGB lighting.",
    stock: 50,
    available: true,
    brand: 'Razer'
  },
  // Corsair Brand Products
  {
    name: "Corsair Dark Core RGB",
    price: 89.99,
    imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800",
    category: "Mouses",
    description: "Wireless gaming mouse with Qi charging and 18,000 DPI.",
    stock: 50,
    available: true,
    brand: 'Corsair'
  },
  {
    name: "Corsair HS80 RGB",
    price: 129.99,
    imageUrl: "https://images.unsplash.com/photo-1599669454699-248893623440?w=800",
    category: "Headsets",
    description: "Premium wireless gaming headset with Dolby Atmos.",
    stock: 50,
    available: true,
    brand: 'Corsair'
  },
  {
    name: "Corsair MM700 RGB",
    price: 69.99,
    imageUrl: "https://images.unsplash.com/photo-1593640495253-23196b27a87f?w=800",
    category: "Accessories",
    description: "Extended RGB gaming mouse pad with USB passthrough.",
    stock: 50,
    available: true,
    brand: 'Corsair'
  },
  // Logitech G Brand Products
  {
    name: "Logitech G Pro X",
    price: 149.99,
    imageUrl: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800",
    category: "Mouses",
    description: "Ultra-lightweight wireless gaming mouse with HERO 25K sensor.",
    stock: 50,
    available: true,
    brand: 'Logitech G'
  },
  {
    name: "Logitech G915 TKL",
    price: 229.99,
    imageUrl: "https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=800",
    category: "Keyboards",
    description: "Low-profile wireless mechanical gaming keyboard.",
    stock: 50,
    available: true,
    brand: 'Logitech G'
  },
  {
    name: "Logitech G Pro X Wireless",
    price: 199.99,
    imageUrl: "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800",
    category: "Headsets",
    description: "Premium gaming headset with Blue VO!CE technology.",
    stock: 50,
    available: true,
    brand: 'Logitech G'
  },
  {
    name: "Logitech G440",
    price: 39.99,
    imageUrl: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=800",
    category: "Accessories",
    description: "Hard polymer gaming mouse pad for precise movements.",
    stock: 50,
    available: true,
    brand: 'Logitech G'
  },
  // SteelSeries Brand Products
  {
    name: "SteelSeries Rival 5",
    price: 59.99,
    imageUrl: "https://images.unsplash.com/photo-1601445638532-3c6f6c3aa1d6?w=800",
    category: "Mouses",
    description: "Multi-genre gaming mouse with 9 programmable buttons.",
    stock: 50,
    available: true,
    brand: 'SteelSeries'
  },
  {
    name: "SteelSeries Apex Pro",
    price: 199.99,
    imageUrl: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800",
    category: "Keyboards",
    description: "Adjustable mechanical gaming keyboard with OmniPoint switches.",
    stock: 50,
    available: true,
    brand: 'SteelSeries'
  },
  {
    name: "SteelSeries QcK Heavy",
    price: 29.99,
    imageUrl: "https://images.unsplash.com/photo-1625957596528-f0ad89d1e6ec?w=800",
    category: "Accessories",
    description: "Extra-thick gaming mouse pad for ultimate comfort.",
    stock: 50,
    available: true,
    brand: 'SteelSeries'
  },
  // HyperX Brand Products
  {
    name: "HyperX Pulsefire Haste",
    price: 49.99,
    imageUrl: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800",
    category: "Mouses",
    description: "Ultra-lightweight honeycomb shell gaming mouse.",
    stock: 50,
    available: true,
    brand: 'HyperX'
  },
  {
    name: "HyperX Alloy Origins",
    price: 109.99,
    imageUrl: "https://images.unsplash.com/photo-1563297007-0686b7003af7?w=800",
    category: "Keyboards",
    description: "Compact mechanical gaming keyboard with HyperX switches.",
    stock: 50,
    available: true,
    brand: 'HyperX'
  },
  {
    name: "HyperX Cloud Alpha",
    price: 99.99,
    imageUrl: "https://images.unsplash.com/photo-1590658165737-15a047b7a742?w=800",
    category: "Headsets",
    description: "Award-winning gaming headset with dual chamber drivers.",
    stock: 50,
    available: true,
    brand: 'HyperX'
  }
];

export function Shop({ onAddToCart, initialCategory = '', initialBrand = '' }: ShopProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default'); // default, price-low, price-high, name, newest
  
  // Filter states
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 3000]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [productType, setProductType] = useState<string>('all'); // all, professional, gaming, premium
  const [inStock, setInStock] = useState<boolean>(false);

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategories([initialCategory]);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (initialBrand) {
      setSelectedBrands([initialBrand]);
    }
  }, [initialBrand]);

  const loadProducts = () => {
    try {
      const savedProducts = JSON.parse(localStorage.getItem('products') || '[]');
      
      // Create products with IDs from default products
      const defaultProductsWithIds = defaultProducts.map((product, index) => ({
        ...product,
        id: `product-${product.name.replace(/\s+/g, '-').toLowerCase()}`,
        createdAt: new Date().toISOString()
      }));
      
      // FORCE REFRESH: Always reload with latest products
      localStorage.setItem('products', JSON.stringify(defaultProductsWithIds));
      setProducts(defaultProductsWithIds);
    } catch (error) {
      console.error('Error loading products:', error);
      setProducts([]);
    }
  };

  const categories = ['All', 'Keyboards', 'Mouses', 'Headsets', 'Monitors', 'Accessories'];
  const brands = ['ASUS ROG', 'Razer', 'Logitech G', 'Corsair', 'SteelSeries', 'HyperX', 'Sony', 'Samsung', 'SCUF', 'Microsoft', 'Meta', 'Secretlab', 'FlexiSpot', 'Elgato'];

  // Toggle brand selection
  const toggleBrand = (brand: string) => {
    if (selectedBrands.includes(brand)) {
      setSelectedBrands(selectedBrands.filter(b => b !== brand));
    } else {
      setSelectedBrands([...selectedBrands, brand]);
    }
  };

  // Toggle category selection
  const toggleCategory = (category: string) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter(c => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  // Clear all filters
  const clearFilters = () => {
    setPriceRange([0, 3000]);
    setSelectedBrands([]);
    setSelectedCategories([]);
    setProductType('all');
    setInStock(false);
    setSearchQuery('');
  };

  // Remove individual filter
  const removeFilter = (type: string, value: string) => {
    if (type === 'brand') {
      setSelectedBrands(selectedBrands.filter(b => b !== value));
    } else if (type === 'category') {
      setSelectedCategories(selectedCategories.filter(c => c !== value));
    } else if (type === 'productType') {
      setProductType('all');
    } else if (type === 'inStock') {
      setInStock(false);
    }
  };

  // Count active filters
  const activeFiltersCount = 
    selectedBrands.length + 
    selectedCategories.length + 
    (productType !== 'all' ? 1 : 0) + 
    (inStock ? 1 : 0) +
    (priceRange[0] !== 0 || priceRange[1] !== 3000 ? 1 : 0);

  // Filter products with all filter parameters
  const filteredProducts = products
    .filter(p => p.available !== false) // Only show available products
    .filter(p => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query) ||
          p.brand?.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .filter(p => {
      // Old category filter (from top buttons)
      if (selectedCategory !== '' && selectedCategory !== 'All') {
        if (p.category !== selectedCategory) return false;
      }
      // Old brand filter (from initialBrand)
      if (selectedBrand !== '' && selectedBrand !== 'All Brands') {
        if (p.brand !== selectedBrand) return false;
      }
      
      // New Filters
      // Price range filter
      if (p.price < priceRange[0] || p.price > priceRange[1]) {
        return false;
      }
      
      // Brand filter (new)
      if (selectedBrands.length > 0 && p.brand && !selectedBrands.includes(p.brand)) {
        return false;
      }
      
      // Category filter (new)
      if (selectedCategories.length > 0 && !selectedCategories.includes(p.category)) {
        return false;
      }
      
      // Product type filter
      if (productType !== 'all') {
        if (productType === 'professional' && p.price < 150) {
          return false;
        }
        if (productType === 'gaming' && (p.price < 50 || p.price > 500)) {
          return false;
        }
        if (productType === 'premium' && p.price < 300) {
          return false;
        }
      }
      
      // In stock filter
      if (inStock && (p.stock === 0 || p.stock === undefined)) {
        return false;
      }
      
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'newest':
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        default:
          return 0;
      }
    });

  const handleAddToCart = (item: { name: string; price: number }) => {
    onAddToCart(item);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="font-orbitron text-5xl md:text-6xl mb-3 bg-gradient-to-r from-cyan-400 via-red-500 to-cyan-400 bg-clip-text text-transparent animate-pulse">
            Gaming Gear Collection
          </h2>
          <p className="font-rajdhani text-lg text-gray-400">
            Explore our premium selection of gaming peripherals and accessories
          </p>
        </div>

        {/* Search & Sort Bar */}
        <div className="mb-6 flex flex-col md:flex-row gap-4">
          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search products, brands, or categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#1a1a1a] border-2 border-gray-700 rounded-xl pl-12 pr-4 py-4 text-white font-inter placeholder-gray-500 focus:outline-none focus:border-cyan-400 transition-all duration-300"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="relative md:w-64">
            <ArrowUpDown className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-[#1a1a1a] border-2 border-gray-700 rounded-xl pl-12 pr-4 py-4 text-white font-rajdhani font-semibold appearance-none cursor-pointer focus:outline-none focus:border-cyan-400 transition-all duration-300"
            >
              <option value="default">Sort by Default</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
              <option value="newest">Newest First</option>
            </select>
          </div>

          {/* Filter Toggle Button (Mobile/Desktop) */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl font-rajdhani font-semibold text-lg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(200,0,255,0.6)] md:w-auto"
          >
            <SlidersHorizontal size={20} />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="bg-cyan-400 text-black rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        {/* Active Filters Chips */}
        {activeFiltersCount > 0 && (
          <div className="mb-6 flex flex-wrap gap-2 items-center">
            <span className="text-gray-400 font-rajdhani text-sm">Active Filters:</span>
            {selectedBrands.map(brand => (
              <button
                key={brand}
                onClick={() => removeFilter('brand', brand)}
                className="flex items-center gap-2 px-3 py-1 bg-cyan-600/20 border border-cyan-400 rounded-full text-cyan-400 font-inter text-sm hover:bg-cyan-600/40 transition-all"
              >
                {brand}
                <X size={14} />
              </button>
            ))}
            {selectedCategories.map(category => (
              <button
                key={category}
                onClick={() => removeFilter('category', category)}
                className="flex items-center gap-2 px-3 py-1 bg-red-600/20 border border-red-400 rounded-full text-red-400 font-inter text-sm hover:bg-red-600/40 transition-all"
              >
                {category}
                <X size={14} />
              </button>
            ))}
            {productType !== 'all' && (
              <button
                onClick={() => removeFilter('productType', '')}
                className="flex items-center gap-2 px-3 py-1 bg-purple-600/20 border border-purple-400 rounded-full text-purple-400 font-inter text-sm hover:bg-purple-600/40 transition-all"
              >
                {productType.charAt(0).toUpperCase() + productType.slice(1)}
                <X size={14} />
              </button>
            )}
            {inStock && (
              <button
                onClick={() => removeFilter('inStock', '')}
                className="flex items-center gap-2 px-3 py-1 bg-green-600/20 border border-green-400 rounded-full text-green-400 font-inter text-sm hover:bg-green-600/40 transition-all"
              >
                In Stock Only
                <X size={14} />
              </button>
            )}
            {(priceRange[0] !== 0 || priceRange[1] !== 3000) && (
              <button
                onClick={() => setPriceRange([0, 3000])}
                className="flex items-center gap-2 px-3 py-1 bg-yellow-600/20 border border-yellow-400 rounded-full text-yellow-400 font-inter text-sm hover:bg-yellow-600/40 transition-all"
              >
                ${priceRange[0]} - ${priceRange[1]}
                <X size={14} />
              </button>
            )}
            <button
              onClick={clearFilters}
              className="px-3 py-1 bg-red-600 rounded-full text-white font-inter text-sm hover:bg-red-700 transition-all"
            >
              Clear All
            </button>
          </div>
        )}

        {/* Results Count */}
        <div className="mb-6 text-center md:text-left">
          <span className="text-gray-400 font-rajdhani text-lg">
            Showing <span className="text-cyan-400 font-bold text-2xl">{filteredProducts.length}</span> products
          </span>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="bg-gradient-to-br from-gray-900 via-black to-gray-900 border-2 border-purple-600 rounded-2xl p-6 md:p-8 mb-8 shadow-[0_0_40px_rgba(200,0,255,0.5)] animate-fade-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-orbitron text-2xl md:text-3xl text-cyan-400 flex items-center gap-2">
                <SlidersHorizontal size={28} />
                Advanced Filters
              </h3>
              <button
                onClick={() => setShowFilters(false)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:scale-105 hover:bg-gray-700 text-gray-300"
              >
                <X size={18} />
                <span className="hidden md:inline">Close</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Price Range Filter */}
              <div className="bg-[#1a1a1a] border-2 border-cyan-600/40 rounded-xl p-5 hover:border-cyan-400 transition-all">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign size={22} className="text-cyan-400" />
                  <h4 className="font-rajdhani font-bold text-lg text-white">Price Range</h4>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-cyan-400 font-rajdhani font-semibold">${priceRange[0]}</span>
                    <span className="text-gray-500">to</span>
                    <span className="text-cyan-400 font-rajdhani font-semibold">${priceRange[1]}</span>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="range"
                      min="0"
                      max="3000"
                      value={priceRange[0]}
                      onChange={(e) => setPriceRange([parseInt(e.target.value), priceRange[1]])}
                      className="w-full h-2 bg-gradient-to-r from-cyan-600 to-gray-700 rounded-lg appearance-none cursor-pointer slider-thumb"
                    />
                    <input
                      type="range"
                      min="0"
                      max="3000"
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                      className="w-full h-2 bg-gradient-to-r from-gray-700 to-cyan-600 rounded-lg appearance-none cursor-pointer slider-thumb"
                    />
                  </div>
                </div>
              </div>

              {/* Brand Filter */}
              <div className="bg-[#1a1a1a] border-2 border-cyan-600/40 rounded-xl p-5 hover:border-cyan-400 transition-all">
                <div className="flex items-center gap-2 mb-4">
                  <Tag size={22} className="text-cyan-400" />
                  <h4 className="font-rajdhani font-bold text-lg text-white">Brands</h4>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                  {brands.map((brand) => (
                    <label key={brand} className="flex items-center gap-3 cursor-pointer group hover:bg-cyan-600/10 p-2 rounded transition-all">
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(brand)}
                        onChange={() => toggleBrand(brand)}
                        className="w-5 h-5 rounded border-2 border-gray-600 text-cyan-400 focus:ring-cyan-400 focus:ring-offset-0 cursor-pointer"
                      />
                      <span className="text-gray-300 font-inter text-sm group-hover:text-cyan-400 transition-colors">{brand}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Category Filter */}
              <div className="bg-[#1a1a1a] border-2 border-cyan-600/40 rounded-xl p-5 hover:border-cyan-400 transition-all">
                <div className="flex items-center gap-2 mb-4">
                  <Grid3x3 size={22} className="text-cyan-400" />
                  <h4 className="font-rajdhani font-bold text-lg text-white">Categories</h4>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                  {categories.filter(c => c !== 'All').map((category) => (
                    <label key={category} className="flex items-center gap-3 cursor-pointer group hover:bg-cyan-600/10 p-2 rounded transition-all">
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(category)}
                        onChange={() => toggleCategory(category)}
                        className="w-5 h-5 rounded border-2 border-gray-600 text-cyan-400 focus:ring-cyan-400 focus:ring-offset-0 cursor-pointer"
                      />
                      <span className="text-gray-300 font-inter text-sm group-hover:text-cyan-400 transition-colors">{category}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Product Type & Stock Filter */}
              <div className="bg-[#1a1a1a] border-2 border-cyan-600/40 rounded-xl p-5 hover:border-cyan-400 transition-all">
                <div className="flex items-center gap-2 mb-4">
                  <Zap size={22} className="text-cyan-400" />
                  <h4 className="font-rajdhani font-bold text-lg text-white">Type & Stock</h4>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-gray-400 font-inter text-sm mb-2 block">Product Type</label>
                    <select
                      value={productType}
                      onChange={(e) => setProductType(e.target.value)}
                      className="w-full bg-gray-800 border-2 border-gray-600 rounded-lg px-3 py-3 text-white font-rajdhani font-semibold focus:outline-none focus:border-cyan-400 transition-colors cursor-pointer"
                    >
                      <option value="all">All Products</option>
                      <option value="professional">Professional ($150+)</option>
                      <option value="gaming">Gaming ($50-$500)</option>
                      <option value="premium">Premium ($300+)</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer group hover:bg-cyan-600/10 p-2 rounded transition-all">
                    <input
                      type="checkbox"
                      checked={inStock}
                      onChange={(e) => setInStock(e.target.checked)}
                      className="w-5 h-5 rounded border-2 border-gray-600 text-cyan-400 focus:ring-cyan-400 focus:ring-offset-0 cursor-pointer"
                    />
                    <span className="text-gray-300 font-inter text-sm group-hover:text-cyan-400 transition-colors">In Stock Only</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <div className="mb-6">
              <div className="w-32 h-32 mx-auto bg-gradient-to-br from-cyan-600/20 to-purple-600/20 rounded-full flex items-center justify-center mb-4">
                <Search size={64} className="text-cyan-400/50" />
              </div>
              <h3 className="font-orbitron text-2xl text-gray-300 mb-2">No Products Found</h3>
              <p className="text-gray-500 font-rajdhani text-lg mb-6">
                Try adjusting your filters or search query
              </p>
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 rounded-xl font-rajdhani font-semibold text-lg transition-all duration-300 hover:scale-105"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product, index) => (
              <div
                key={product.id}
                className="group bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border-2 border-red-600/50 rounded-2xl overflow-hidden transition-all duration-500 hover:scale-105 hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(0,255,255,0.5)] cursor-pointer opacity-0 animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
                onClick={() => setSelectedProduct(product)}
              >
                {/* Product Image */}
                <div className="relative overflow-hidden h-56 bg-black/40">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {/* Stock Badge */}
                  {product.stock !== undefined && product.stock <= 10 && product.stock > 0 && (
                    <div className="absolute top-3 right-3 bg-yellow-500 text-black px-3 py-1 rounded-full text-xs font-bold font-inter">
                      Only {product.stock} left!
                    </div>
                  )}
                  {product.stock === 0 && (
                    <div className="absolute top-3 right-3 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold font-inter">
                      Out of Stock
                    </div>
                  )}
                  {/* Brand Badge */}
                  {product.brand && (
                    <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-sm text-cyan-400 px-3 py-1 rounded-full text-xs font-semibold font-rajdhani border border-cyan-400/50">
                      {product.brand}
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="p-5">
                  <h5 className="mb-2 font-rajdhani text-xl font-bold tracking-wide text-white group-hover:text-cyan-400 transition-colors line-clamp-2 min-h-[3.5rem]">
                    {product.name}
                  </h5>
                  <p className="mb-4 text-gray-400 font-inter text-sm line-clamp-2 min-h-[2.5rem]">
                    {product.description}
                  </p>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-cyan-400 font-rajdhani text-3xl font-bold">
                        ${product.price.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-gray-500 font-inter text-xs">
                      {product.category}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(product);
                    }}
                    className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white px-6 py-3 rounded-xl transition-all duration-300 hover:from-cyan-400 hover:to-cyan-500 hover:text-black hover:shadow-[0_0_20px_rgba(0,255,255,0.7)] font-rajdhani font-bold text-lg tracking-wide disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed disabled:hover:shadow-none"
                    disabled={product.stock === 0}
                  >
                    {product.stock === 0 ? 'Out of Stock' : 'View Details'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product Details Modal */}
      {selectedProduct && (
        <ProductDetailsModal
          product={{
            name: selectedProduct.name,
            price: selectedProduct.price,
            img: selectedProduct.imageUrl,
            category: selectedProduct.category,
            description: selectedProduct.description,
            features: selectedProduct.features,
            specifications: selectedProduct.specifications,
            inTheBox: selectedProduct.inTheBox,
            warranty: selectedProduct.warranty,
            compatibility: selectedProduct.compatibility,
            highlights: selectedProduct.highlights
          }}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  );
}
