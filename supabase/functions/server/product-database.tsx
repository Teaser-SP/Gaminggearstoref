/**
 * Comprehensive Gaming Product Database
 * Massive pool of gaming products across all categories
 */

export const GAMING_CATEGORIES = {
  // Gaming Systems
  'Gaming PCs': ['Desktop', 'Prebuilt', 'Custom'],
  'Gaming Laptops': ['15"', '17"', 'Ultra-portable'],
  'Mini PCs': ['Compact', 'NUC'],
  'Handheld Gaming PCs': ['Steam Deck', 'ROG Ally'],

  // Consoles
  'Consoles': ['PlayStation', 'Xbox', 'Nintendo'],
  'Retro Consoles': ['Classic', 'Mini'],

  // PC Components
  'Processors': ['AMD', 'Intel'],
  'Graphics Cards': ['NVIDIA', 'AMD'],
  'Motherboards': ['ATX', 'Micro-ATX', 'Mini-ITX'],
  'RAM': ['DDR4', 'DDR5'],
  'Storage': ['SSD', 'NVMe', 'HDD'],
  'Power Supplies': ['Modular', 'Non-Modular'],
  'PC Cases': ['Mid Tower', 'Full Tower', 'Mini'],
  'Cooling Systems': ['Air', 'Liquid AIO', 'Custom Loop'],

  // Input Devices
  'Keyboards': ['Mechanical', 'Membrane', 'Optical'],
  'Mouses': ['Wired', 'Wireless', 'FPS', 'MMO'],
  'Mousepads': ['Cloth', 'Hard', 'Extended', 'RGB'],
  'Controllers': ['Xbox', 'PlayStation', 'Pro'],
  'Joysticks': ['HOTAS', 'Flight Sim'],
  'Racing Wheels': ['Force Feedback', 'Direct Drive'],
  'Arcade Sticks': ['Fight Stick', 'Hitbox'],

  // Input Accessories
  'Keycaps': ['PBT', 'ABS', 'Custom'],
  'Keyboard Switches': ['Linear', 'Tactile', 'Clicky'],
  'Wrist Rests': ['Memory Foam', 'Wood', 'Gel'],

  // Displays
  'Monitors': ['1080p', '1440p', '4K', 'Ultrawide'],
  'Gaming TVs': ['4K', 'OLED', '120Hz'],

  // Display Accessories
  'Monitor Arms': ['Single', 'Dual', 'Triple'],

  // Audio
  'Headsets': ['Wireless', 'Wired', '7.1 Surround'],
  'Headphones': ['Open-back', 'Closed-back'],
  'Microphones': ['USB', 'XLR', 'Condenser'],
  'Speakers': ['2.0', '2.1', '5.1'],

  // Audio Equipment
  'Audio Interfaces': ['USB', 'Thunderbolt'],
  'DACs': ['Desktop', 'Portable'],
  'Mixers': ['Analog', 'Digital'],

  // Streaming
  'Webcams': ['1080p', '4K'],
  'Capture Cards': ['Internal', 'External'],
  'Stream Decks': ['6-key', '15-key', '32-key'],
  'Ring Lights': ['Desktop', 'Floor'],
  'Green Screens': ['Portable', 'Mounted'],

  // Furniture
  'Chairs': ['Ergonomic', 'Racing', 'Executive'],
  'Gaming Desks': ['Standard', 'L-Shaped', 'Standing'],

  // RGB & Aesthetics
  'RGB Lighting': ['LED Strips', 'Smart Bulbs', 'Panels'],
  'Cable Management': ['Sleeves', 'Clips', 'Raceways'],

  // Power & Cooling
  'UPS': ['600VA', '1000VA', '1500VA'],
  'Surge Protectors': ['6 Outlet', '12 Outlet'],
  'Case Fans': ['120mm', '140mm', 'RGB'],
  'Cooling Pads': ['Laptop'],

  // Networking
  'Routers': ['Wi-Fi 6', 'Wi-Fi 6E', 'Wi-Fi 7'],
  'Network Switches': ['5-Port', '8-Port'],
  'Ethernet Cables': ['Cat6', 'Cat6a', 'Cat8'],

  // Storage
  'External Storage': ['Portable SSD', 'External HDD'],
  'NAS': ['2-Bay', '4-Bay'],

  // VR & Immersive
  'VR Headsets': ['Standalone', 'PC VR'],
  'Haptic Gear': ['Vests', 'Gloves'],

  // Console Accessories
  'Controller Accessories': ['Charging Station', 'Grips', 'Skins'],

  // Mobile Gaming
  'Mobile Controllers': ['Clip-on', 'Telescopic'],
  'Gaming Triggers': ['Physical', 'Capacitive'],

  // Simulation
  'Racing Cockpits': ['Entry', 'Pro'],
  'Flight Panels': ['Multi-panel', 'Single'],

  // Travel
  'Carrying Cases': ['Laptop', 'Console', 'Controller'],

  // Cleaning
  'Cleaning Kits': ['Electronics', 'Screen'],

  // Customization
  'Custom Cables': ['USB', 'Keyboard', 'Sleeved'],
  'PC Skins': ['Vinyl', 'Magnetic'],

  // Software
  'Game Subscriptions': ['PC', 'Console'],
  'Video Games': ['Digital', 'Physical']
};

export const GAMING_BRANDS = {
  // PC/Peripherals
  'Razer': ['Keyboards', 'Mouses', 'Headsets', 'Mousepads', 'Chairs', 'Laptops'],
  'Corsair': ['Keyboards', 'Mouses', 'Headsets', 'RAM', 'Power Supplies', 'Cases', 'Cooling Systems'],
  'Logitech G': ['Keyboards', 'Mouses', 'Headsets', 'Speakers', 'Webcams'],
  'SteelSeries': ['Keyboards', 'Mouses', 'Headsets', 'Mousepads'],
  'HyperX': ['Keyboards', 'Mouses', 'Headsets', 'RAM', 'Mousepads'],
  'ASUS ROG': ['Laptops', 'Motherboards', 'Graphics Cards', 'Monitors', 'Keyboards', 'Mouses'],
  'MSI': ['Laptops', 'Motherboards', 'Graphics Cards', 'Monitors'],
  'Alienware': ['Gaming PCs', 'Laptops', 'Monitors'],
  'NZXT': ['Cases', 'Cooling Systems', 'Gaming PCs'],
  'Cooler Master': ['Cases', 'Cooling Systems', 'Keyboards', 'Mouses', 'Power Supplies'],

  // Console
  'Sony': ['Consoles', 'Headsets', 'Controllers', 'Gaming TVs', 'Monitors'],
  'Microsoft': ['Consoles', 'Controllers', 'Headsets', 'Keyboards', 'Mouses'],
  'Nintendo': ['Consoles', 'Controllers'],
  'SCUF': ['Controllers'],
  '8BitDo': ['Controllers', 'Arcade Sticks'],

  // Components
  'AMD': ['Processors', 'Graphics Cards'],
  'Intel': ['Processors'],
  'NVIDIA': ['Graphics Cards'],
  'Gigabyte': ['Motherboards', 'Graphics Cards'],
  'ASRock': ['Motherboards'],
  'EVGA': ['Graphics Cards', 'Power Supplies'],
  'Crucial': ['RAM', 'Storage'],
  'Kingston': ['RAM', 'Storage'],
  'Western Digital': ['Storage'],
  'Seagate': ['Storage'],
  'Samsung': ['Storage', 'Monitors', 'Gaming TVs'],

  // Monitors
  'LG': ['Monitors', 'Gaming TVs'],
  'BenQ': ['Monitors'],
  'Acer': ['Monitors', 'Laptops'],
  'ViewSonic': ['Monitors'],
  'AOC': ['Monitors'],

  // Audio
  'Shure': ['Microphones'],
  'Blue': ['Microphones'],
  'Audio-Technica': ['Headphones', 'Microphones'],
  'Sennheiser': ['Headphones', 'Headsets'],
  'Beyerdynamic': ['Headphones'],

  // Streaming
  'Elgato': ['Capture Cards', 'Stream Decks', 'Webcams', 'Ring Lights', 'Green Screens'],
  'AverMedia': ['Capture Cards'],

  // Furniture
  'Secretlab': ['Chairs'],
  'Herman Miller': ['Chairs'],
  'FlexiSpot': ['Desks'],
  'Autonomous': ['Desks'],

  // VR
  'Meta': ['VR Headsets'],
  'Valve': ['VR Headsets'],
  'HTC': ['VR Headsets'],

  // Networking
  'TP-Link': ['Routers', 'Network Switches'],
  'Netgear': ['Routers'],
  'ASUS': ['Routers'],

  // Simulation
  'Thrustmaster': ['Racing Wheels', 'Joysticks'],
  'Logitech': ['Racing Wheels'],
  'Fanatec': ['Racing Wheels', 'Racing Cockpits']
};

// Unsplash image search queries for categories
export const CATEGORY_IMAGE_QUERIES: { [key: string]: string[] } = {
  'Gaming PCs': ['gaming pc setup rgb', 'custom gaming computer', 'gaming desktop tower'],
  'Gaming Laptops': ['gaming laptop rgb', 'gaming notebook', 'portable gaming'],
  'Keyboards': ['mechanical keyboard rgb', 'gaming keyboard backlit', 'custom keyboard'],
  'Mouses': ['gaming mouse rgb', 'esports mouse', 'wireless gaming mouse'],
  'Headsets': ['gaming headset', 'wireless gaming headphones', 'esports headset'],
  'Monitors': ['gaming monitor curved', 'ultrawide monitor', 'gaming display'],
  'Chairs': ['gaming chair rgb', 'ergonomic gaming chair', 'esports chair'],
  'Mousepads': ['gaming mousepad rgb', 'extended mousepad', 'gaming desk mat'],
  'Graphics Cards': ['nvidia graphics card', 'gpu rgb', 'gaming graphics card'],
  'Processors': ['cpu processor', 'amd ryzen', 'intel core'],
  'Cooling Systems': ['liquid cooling pc', 'aio cooler', 'rgb cpu cooler'],
  'Controllers': ['xbox controller', 'gaming controller', 'pro controller'],
  'Webcams': ['streaming webcam', '1080p webcam', 'gaming camera'],
  'Microphones': ['streaming microphone', 'usb microphone', 'condenser mic'],
  'VR Headsets': ['vr headset gaming', 'virtual reality', 'vr goggles'],
  'Racing Wheels': ['racing wheel', 'sim racing setup', 'steering wheel gaming'],
  'Stream Decks': ['stream deck', 'elgato stream deck', 'streaming controller'],
  'Capture Cards': ['capture card', 'game capture', 'streaming device'],
  'Gaming Desks': ['gaming desk rgb', 'gaming battlestation', 'gaming setup desk'],
  'RGB Lighting': ['led strip rgb', 'gaming room lights', 'rgb lighting setup'],
  'RAM': ['rgb ram memory', 'gaming memory', 'ddr4 ram'],
  'Storage': ['nvme ssd', 'gaming ssd', 'solid state drive'],
  'Power Supplies': ['modular psu', 'power supply', 'pc power unit'],
  'PC Cases': ['gaming pc case rgb', 'tempered glass case', 'computer tower'],
  'Speakers': ['gaming speakers', 'desktop speakers', 'rgb speakers'],
  'Arcade Sticks': ['fight stick', 'arcade controller', 'fighting game stick'],
  'Joysticks': ['flight stick', 'hotas', 'flight simulator controller'],
  'Mobile Controllers': ['mobile gaming controller', 'phone controller', 'mobile gamepad']
};

// Get random image query for a category
export function getImageQueryForCategory(category: string): string {
  const queries = CATEGORY_IMAGE_QUERIES[category];
  if (queries && queries.length > 0) {
    return queries[Math.floor(Math.random() * queries.length)];
  }
  return `gaming ${category.toLowerCase()}`;
}

// Check if brand makes products in category
export function brandSupportsCategory(brand: string, category: string): boolean {
  const brandCategories = GAMING_BRANDS[brand];
  if (!brandCategories) return false;
  return brandCategories.some(cat =>
    category.toLowerCase().includes(cat.toLowerCase()) ||
    cat.toLowerCase().includes(category.toLowerCase())
  );
}

// Get random brand for category
export function getRandomBrandForCategory(category: string): string {
  const validBrands = Object.entries(GAMING_BRANDS)
    .filter(([brand, categories]) =>
      categories.some(cat =>
        category.toLowerCase().includes(cat.toLowerCase()) ||
        cat.toLowerCase().includes(category.toLowerCase())
      )
    )
    .map(([brand]) => brand);

  if (validBrands.length === 0) {
    // Fallback to generic brands
    const genericBrands = ['Razer', 'Corsair', 'Logitech G', 'SteelSeries', 'HyperX', 'ASUS ROG'];
    return genericBrands[Math.floor(Math.random() * genericBrands.length)];
  }

  return validBrands[Math.floor(Math.random() * validBrands.length)];
}

// Get all categories as flat list
export function getAllCategories(): string[] {
  return Object.keys(GAMING_CATEGORIES);
}

// Get random category
export function getRandomCategory(): string {
  const categories = getAllCategories();
  return categories[Math.floor(Math.random() * categories.length)];
}
