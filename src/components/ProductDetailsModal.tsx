import { X, ShoppingCart, Cpu, Package, Shield, CheckCircle, Info } from 'lucide-react';
import { useState, useEffect } from 'react';

interface Product {
  name: string;
  price: number;
  img: string;
  category: string;
  description: string;
  features?: string[];
  specifications?: { [key: string]: string };
  inTheBox?: string[];
  warranty?: string;
  compatibility?: string[];
  highlights?: string[];
}

interface ProductDetailsModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (item: { name: string; price: number }) => void;
}

export function ProductDetailsModal({ product, onClose, onAddToCart }: ProductDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'specs' | 'features'>('overview');

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  // Generate default features if not provided
  const features = product.features || [
    'Premium build quality with durable materials',
    'Ergonomic design for extended gaming sessions',
    'Customizable RGB lighting with multiple effects',
    'Plug-and-play setup with driver support',
    'Compatible with major gaming platforms'
  ];

  // Generate default specifications if not provided
  const specifications = product.specifications || {
    'Brand': product.name.split(' ')[0],
    'Model': product.name,
    'Category': product.category,
    'Connection': 'Wired/Wireless',
    'Compatibility': 'PC, PS5, Xbox Series X/S',
    'Weight': '350g',
    'Dimensions': '120 x 80 x 40mm',
    'Cable Length': '1.8m braided cable'
  };

  // Generate default box contents if not provided
  const inTheBox = product.inTheBox || [
    `1x ${product.name}`,
    '1x USB Cable',
    '1x Quick Start Guide',
    '1x Warranty Card',
    'Extra keycaps/accessories (if applicable)'
  ];

  // Default warranty
  const warranty = product.warranty || '2-year manufacturer warranty';

  // Default compatibility
  const compatibility = product.compatibility || [
    'Windows 10/11',
    'PlayStation 5',
    'Xbox Series X/S',
    'Mac OS',
    'Linux'
  ];

  // Default highlights
  const highlights = product.highlights || [
    'Tournament-grade performance',
    'Ultra-responsive input',
    'Professional esports ready',
    'Premium gaming experience'
  ];

  return (
    <div 
      className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div 
        className="relative w-full h-full md:h-auto md:max-h-[90vh] md:w-full md:max-w-5xl bg-[#1a1a1a] md:rounded-xl border-0 md:border-2 border-red-600 shadow-[0_0_30px_rgba(255,0,0,0.6)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 md:-top-4 md:-right-4 z-50 text-white hover:text-red-600 transition-all bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 rounded-full p-2.5 md:p-3 shadow-lg hover:shadow-[0_0_20px_rgba(255,0,0,0.8)] hover:scale-110 border-2 border-white"
        >
          <X size={20} className="md:w-6 md:h-6" />
        </button>

        {/* Scrollable Content Container */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Header */}
          <div className="border-b border-red-600/30 px-4 md:px-6 pt-16 md:pt-6 pb-4 bg-gradient-to-r from-red-900/20 to-transparent sticky top-0 bg-[#1a1a1a] z-10">
            <h2 className="font-orbitron text-xl md:text-3xl text-white mb-2">{product.name}</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-gray-400 font-inter text-xs md:text-sm px-2 md:px-3 py-1 bg-[#252525] rounded border border-cyan-400/30">
                {product.category}
              </span>
              <span className="text-cyan-400 font-rajdhani text-lg md:text-2xl font-semibold">
                ${product.price.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 p-4 md:p-6">
            {/* Left Column - Image and Quick Info */}
            <div>
              <div className="relative group">
                <img
                  src={product.img}
                  alt={product.name}
                  className="w-full h-48 md:h-80 object-contain rounded-lg mb-4 border-2 border-cyan-400/20 group-hover:border-cyan-400/50 transition-all bg-[#222]"
                  onError={(e) => {
                    e.currentTarget.src = 'https://via.placeholder.com/400x300/0a0a0a/00ffff?text=Product+Image';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                  <p className="text-white font-rajdhani text-xs md:text-sm">Hover to preview</p>
                </div>
              </div>

              {/* Key Highlights */}
              <div className="bg-[#222] rounded-lg p-3 md:p-4 border border-cyan-400/20">
                <h3 className="font-rajdhani text-sm md:text-lg text-cyan-400 mb-2 md:mb-3 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 md:w-5 md:h-5" />
                  Key Highlights
                </h3>
                <ul className="space-y-1.5 md:space-y-2">
                  {highlights.map((highlight, index) => (
                    <li key={index} className="text-gray-300 font-inter text-xs md:text-sm flex items-start gap-2">
                      <span className="text-cyan-400 mt-0.5 md:mt-1">✓</span>
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Column - Tabbed Details */}
            <div>
              {/* Tabs */}
              <div className="flex gap-2 mb-4 border-b border-gray-700 overflow-x-auto scrollbar-hide">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`px-3 md:px-4 py-2 font-rajdhani font-semibold transition-all whitespace-nowrap text-xs md:text-base ${
                    activeTab === 'overview'
                      ? 'text-cyan-400 border-b-2 border-cyan-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab('features')}
                  className={`px-3 md:px-4 py-2 font-rajdhani font-semibold transition-all whitespace-nowrap text-xs md:text-base ${
                    activeTab === 'features'
                      ? 'text-cyan-400 border-b-2 border-cyan-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Features
                </button>
                <button
                  onClick={() => setActiveTab('specs')}
                  className={`px-3 md:px-4 py-2 font-rajdhani font-semibold transition-all whitespace-nowrap text-xs md:text-base ${
                    activeTab === 'specs'
                      ? 'text-cyan-400 border-b-2 border-cyan-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Specifications
                </button>
              </div>

              {/* Tab Content */}
              <div>
                {/* Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="space-y-3 md:space-y-4">
                    {/* Description */}
                    <div className="bg-[#222] rounded-lg p-3 md:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-sm md:text-lg text-white mb-2 md:mb-3 flex items-center gap-2">
                        <Info className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
                        Product Description
                      </h3>
                      <p className="text-gray-300 font-inter text-xs md:text-sm leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    {/* What's in the Box */}
                    <div className="bg-[#222] rounded-lg p-3 md:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-sm md:text-lg text-white mb-2 md:mb-3 flex items-center gap-2">
                        <Package className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
                        What's in the Box
                      </h3>
                      <ul className="space-y-1.5 md:space-y-2">
                        {inTheBox.map((item, index) => (
                          <li key={index} className="text-gray-300 font-inter text-xs md:text-sm flex items-start gap-2">
                            <span className="text-cyan-400">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Warranty */}
                    <div className="bg-[#222] rounded-lg p-3 md:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-sm md:text-lg text-white mb-2 md:mb-3 flex items-center gap-2">
                        <Shield className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
                        Warranty Information
                      </h3>
                      <p className="text-gray-300 font-inter text-xs md:text-sm">
                        {warranty}
                      </p>
                      <p className="text-gray-500 font-inter text-xs mt-2">
                        * Warranty terms and conditions apply. Contact support for claims.
                      </p>
                    </div>
                  </div>
                )}

                {/* Features Tab */}
                {activeTab === 'features' && (
                  <div className="space-y-3 md:space-y-4">
                    <div className="bg-[#222] rounded-lg p-3 md:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-sm md:text-lg text-white mb-3 md:mb-4 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
                        Product Features
                      </h3>
                      <div className="space-y-2 md:space-y-3">
                        {features.map((feature, index) => (
                          <div key={index} className="flex items-start gap-2 md:gap-3 p-2 md:p-3 bg-[#2a2a2a] rounded-lg border border-cyan-400/10 hover:border-cyan-400/30 transition-all">
                            <div className="mt-1">
                              <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                            </div>
                            <p className="text-gray-300 font-inter text-xs md:text-sm flex-1">
                              {feature}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Compatibility */}
                    <div className="bg-[#222] rounded-lg p-3 md:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-sm md:text-lg text-white mb-2 md:mb-3 flex items-center gap-2">
                        <Cpu className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
                        Platform Compatibility
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {compatibility.map((platform, index) => (
                          <span
                            key={index}
                            className="px-2 md:px-3 py-1 bg-cyan-400/10 border border-cyan-400/30 rounded text-cyan-400 font-inter text-xs"
                          >
                            {platform}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Specifications Tab */}
                {activeTab === 'specs' && (
                  <div className="bg-[#222] rounded-lg p-3 md:p-4 border border-gray-700">
                    <h3 className="font-rajdhani text-sm md:text-lg text-white mb-3 md:mb-4 flex items-center gap-2">
                      <Cpu className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
                      Technical Specifications
                    </h3>
                    <div className="space-y-2 md:space-y-3">
                      {Object.entries(specifications).map(([key, value], index) => (
                        <div
                          key={index}
                          className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 p-2 md:p-3 bg-[#2a2a2a] rounded border border-gray-700 hover:border-cyan-400/30 transition-all"
                        >
                          <span className="text-gray-400 font-rajdhani font-medium text-xs md:text-sm">{key}:</span>
                          <span className="text-white font-inter text-xs md:text-sm sm:text-right sm:max-w-[60%]">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Add bottom padding for mobile to ensure content isn't hidden behind fixed footer */}
          <div className="h-24 md:h-0"></div>
        </div>

        {/* Fixed Footer - Action Buttons */}
        <div className="border-t border-red-600/30 px-4 md:px-6 py-3 md:py-4 bg-[#1a1a1a] sticky bottom-0 z-10 shadow-[0_-5px_20px_rgba(0,0,0,0.5)]">
          <div className="flex flex-col sm:flex-row gap-2 md:gap-4">
            <button
              onClick={onClose}
              className="flex-1 bg-gray-700 text-white px-4 md:px-6 py-2.5 md:py-3 rounded-lg font-rajdhani font-semibold text-sm md:text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:bg-gray-600 border border-gray-600"
            >
              Close
            </button>
            <button
              onClick={() => {
                onAddToCart({ name: product.name, price: product.price });
                onClose();
              }}
              className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-4 md:px-6 py-2.5 md:py-3 rounded-lg font-rajdhani font-semibold text-sm md:text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:from-cyan-400 hover:to-blue-500 hover:shadow-[0_0_20px_rgba(0,255,255,0.5)] flex items-center justify-center gap-2 border border-red-600"
            >
              <ShoppingCart size={16} className="md:w-5 md:h-5" />
              <span className="truncate">Add to Cart - ${product.price.toFixed(2)}</span>
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #00ffff #1a1a1a;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #1a1a1a;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #00ffff, #ff0000);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #00ffff, #00ffff);
        }
        
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}
