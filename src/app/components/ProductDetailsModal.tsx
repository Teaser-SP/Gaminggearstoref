import { X, ShoppingCart, Cpu, Package, Shield, CheckCircle, Info, Zap } from 'lucide-react';
import { useState, useEffect } from 'react';
import { ProductImageGallery } from './ProductImageGallery';

interface Product {
  id?: string;
  name: string;
  price: number;
  img: string;
  imageUrl?: string;
  images?: string[];
  category: string;
  description: string;
  features?: string[];        // from product_features table, ordered by display_order
  specifications?: { [key: string]: string };
  inTheBox?: string[];
  warranty?: string;
}

interface ProductDetailsModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (item: { id?: string; name: string; price: number }) => void;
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

  // Features come from product_features table via product.features (ordered by display_order).
  // No fallback — empty array shows the empty-state message instead of fake content.
  const features = product.features ?? [];

  // Key Highlights: first 4 database features. Hidden entirely when none exist.
  const highlights = features.slice(0, 4);

  // Specifications: use DB data; fall back only to the product's own name/category
  // (avoids fake 'Weight', 'Connection', 'Compatibility' placeholders).
  const specifications = product.specifications && Object.keys(product.specifications).length > 0
    ? product.specifications
    : { 'Brand': product.name.split(' ')[0], 'Category': product.category };

  // Box contents and warranty use DB values; minimal fallback keeps these sections useful.
  const inTheBox = product.inTheBox || [`1x ${product.name}`];
  const warranty = product.warranty || '2-year manufacturer warranty';

  return (
    <div 
      className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-5xl bg-[#1a1a1a] rounded-xl sm:rounded-2xl border border-red-600 sm:border-2 shadow-[0_0_30px_rgba(255,0,0,0.6)] flex flex-col h-[98vh] sm:h-auto sm:max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Close Button - Responsive across all devices */}
        <button
          onClick={onClose}
          className="absolute top-2 right-2 sm:-top-4 sm:-right-4 z-50 text-white hover:text-red-600 transition-all bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 rounded-full p-2 sm:p-3 shadow-lg hover:shadow-[0_0_20px_rgba(255,0,0,0.8)] hover:scale-110 border-2 border-white"
          aria-label="Close"
        >
          <X size={20} className="sm:w-6 sm:h-6" />
        </button>

        {/* Scrollable Content Container */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Header */}
          <div className="border-b border-red-600/30 px-4 sm:px-6 pt-14 sm:pt-6 pb-3 sm:pb-4 bg-gradient-to-r from-red-900/20 to-transparent sticky top-0 bg-[#1a1a1a] z-10">
            <h2 className="font-orbitron text-lg sm:text-2xl lg:text-3xl text-white mb-2 line-clamp-2">{product.name}</h2>
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <span className="text-gray-400 font-inter text-xs sm:text-sm px-2 sm:px-3 py-1 bg-[#252525] rounded border border-cyan-400/30">
                {product.category}
              </span>
              <span className="text-cyan-400 font-rajdhani text-lg sm:text-xl lg:text-2xl font-semibold">
                ${product.price.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 p-3 sm:p-4 lg:p-6">
            {/* Left Column - Image Gallery and Quick Info */}
            <div className="space-y-3 sm:space-y-4">
              {/* Image Gallery with Multiple Images Support */}
              <div>
                <ProductImageGallery
                  images={product.images || (product.imageUrl ? [product.imageUrl] : [product.img])}
                  productName={product.name}
                  className="h-48 sm:h-64 md:h-72 lg:h-80 xl:h-96"
                  thumbnailsPosition="bottom"
                />
              </div>

              {/* Key Highlights — only rendered when the DB has features */}
              {highlights.length > 0 && (
                <div className="bg-[#222] rounded-lg p-3 sm:p-4 border border-cyan-400/20">
                  <h3 className="font-rajdhani text-base sm:text-lg text-cyan-400 mb-2 sm:mb-3 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    Key Highlights
                  </h3>
                  <ul className="space-y-1.5 sm:space-y-2">
                    {highlights.map((highlight, index) => (
                      <li key={index} className="text-gray-300 font-inter text-xs sm:text-sm flex items-start gap-2">
                        <span className="text-cyan-400 mt-0.5 sm:mt-1 shrink-0">✓</span>
                        <span className="leading-snug">{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right Column - Tabbed Details */}
            <div className="space-y-3 sm:space-y-4">
              {/* Tabs */}
              <div className="flex gap-1 sm:gap-2 border-b border-gray-700 overflow-x-auto scrollbar-hide">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`px-3 sm:px-4 py-2 font-rajdhani font-semibold transition-all whitespace-nowrap text-xs sm:text-sm lg:text-base ${
                    activeTab === 'overview'
                      ? 'text-cyan-400 border-b-2 border-cyan-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab('features')}
                  className={`px-3 sm:px-4 py-2 font-rajdhani font-semibold transition-all whitespace-nowrap text-xs sm:text-sm lg:text-base ${
                    activeTab === 'features'
                      ? 'text-cyan-400 border-b-2 border-cyan-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Features
                </button>
                <button
                  onClick={() => setActiveTab('specs')}
                  className={`px-3 sm:px-4 py-2 font-rajdhani font-semibold transition-all whitespace-nowrap text-xs sm:text-sm lg:text-base ${
                    activeTab === 'specs'
                      ? 'text-cyan-400 border-b-2 border-cyan-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Specifications
                </button>
              </div>

              {/* Tab Content */}
              <div className="min-h-[200px] sm:min-h-[300px]">
                {/* Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="space-y-3 sm:space-y-4">
                    {/* Description */}
                    <div className="bg-[#222] rounded-lg p-3 sm:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-base sm:text-lg text-white mb-2 sm:mb-3 flex items-center gap-2">
                        <Info className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
                        Product Description
                      </h3>
                      <p className="text-gray-300 font-inter text-xs sm:text-sm leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    {/* What's in the Box */}
                    <div className="bg-[#222] rounded-lg p-3 sm:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-base sm:text-lg text-white mb-2 sm:mb-3 flex items-center gap-2">
                        <Package className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
                        What's in the Box
                      </h3>
                      <ul className="space-y-1.5 sm:space-y-2">
                        {inTheBox.map((item, index) => (
                          <li key={index} className="text-gray-300 font-inter text-xs sm:text-sm flex items-start gap-2">
                            <span className="text-cyan-400 shrink-0">•</span>
                            <span className="leading-snug">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Warranty */}
                    <div className="bg-[#222] rounded-lg p-3 sm:p-4 border border-gray-700">
                      <h3 className="font-rajdhani text-base sm:text-lg text-white mb-2 sm:mb-3 flex items-center gap-2">
                        <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
                        Warranty Information
                      </h3>
                      <p className="text-gray-300 font-inter text-xs sm:text-sm">
                        {warranty}
                      </p>
                      <p className="text-gray-500 font-inter text-xs mt-2">
                        * Warranty terms and conditions apply. Contact support for claims.
                      </p>
                    </div>
                  </div>
                )}

                {/* Features Tab — data from product_features table */}
                {activeTab === 'features' && (
                  <div className="bg-[#222] rounded-lg p-3 sm:p-4 border border-gray-700">
                    <h3 className="font-rajdhani text-base sm:text-lg text-white mb-3 sm:mb-4 flex items-center gap-2">
                      <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
                      Product Features
                    </h3>
                    {features.length > 0 ? (
                      <div className="space-y-2 sm:space-y-3">
                        {features.map((feature, index) => (
                          <div key={index} className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-[#2a2a2a] rounded-lg border border-cyan-400/10 hover:border-cyan-400/30 transition-all">
                            <div className="mt-1 shrink-0">
                              <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                            </div>
                            <p className="text-gray-300 font-inter text-xs sm:text-sm flex-1 leading-snug">
                              {feature}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 font-inter text-xs sm:text-sm italic">
                        No feature data available.
                      </p>
                    )}
                  </div>
                )}

                {/* Specifications Tab */}
                {activeTab === 'specs' && (
                  <div className="bg-[#222] rounded-lg p-3 sm:p-4 border border-gray-700">
                    <h3 className="font-rajdhani text-base sm:text-lg text-white mb-3 sm:mb-4 flex items-center gap-2">
                      <Cpu className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
                      Technical Specifications
                    </h3>
                    <div className="space-y-2 sm:space-y-3">
                      {Object.entries(specifications).map(([key, value], index) => (
                        <div
                          key={index}
                          className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-4 p-2 sm:p-3 bg-[#2a2a2a] rounded border border-gray-700 hover:border-cyan-400/30 transition-all"
                        >
                          <span className="text-gray-400 font-rajdhani font-medium text-xs sm:text-sm">{key}:</span>
                          <span className="text-white font-inter text-xs sm:text-sm sm:text-right flex-1 leading-snug break-words">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Add bottom padding for mobile to ensure content isn't hidden behind fixed footer */}
          <div className="h-20 sm:h-0"></div>
        </div>

        {/* Fixed Footer - Action Buttons */}
        <div className="border-t border-red-600/30 px-3 sm:px-4 lg:px-6 py-3 sm:py-4 bg-[#1a1a1a] sticky bottom-0 z-10 shadow-[0_-5px_20px_rgba(0,0,0,0.5)]">
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
            <button
              onClick={onClose}
              className="flex-1 bg-gray-700 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-rajdhani font-semibold text-sm sm:text-base lg:text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:bg-gray-600 border border-gray-600"
            >
              Close
            </button>
            <button
              onClick={() => {
                onAddToCart({ id: product.id, name: product.name, price: product.price });
                onClose();
              }}
              className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-rajdhani font-semibold text-sm sm:text-base lg:text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:from-cyan-400 hover:to-blue-500 hover:shadow-[0_0_20px_rgba(0,255,255,0.5)] flex items-center justify-center gap-2 border border-red-600"
            >
              <ShoppingCart size={16} className="sm:w-5 sm:h-5" />
              <span className="truncate">Add - ${product.price.toFixed(2)}</span>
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