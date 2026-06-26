import { useState, useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { getAllProducts } from '../utils/api';

interface Product {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  description: string;
  brand?: string;
}

interface BrandProductsProps {
  brand: string;
  onClose: () => void;
  onProductClick: (brand: string) => void;
}

export function BrandProducts({ brand, onClose, onProductClick }: BrandProductsProps) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    loadBrandProducts();
  }, [brand]);

  const loadBrandProducts = async () => {
    try {
      const allProducts = await getAllProducts();
      const brandProducts = allProducts.filter((p: Product) => p.brand === brand);
      setProducts(brandProducts);
    } catch (error) {
      console.error('Error loading brand products from database:', error);
      setProducts([]);
    }
  };

  const getBrandColor = (brandName: string) => {
    const colors: { [key: string]: string } = {
      'Razer': 'from-green-500 to-green-600',
      'Corsair': 'from-yellow-500 to-yellow-600',
      'Logitech G': 'from-blue-500 to-blue-600',
      'SteelSeries': 'from-orange-500 to-orange-600',
      'HyperX': 'from-red-500 to-red-600',
      'ASUS ROG': 'from-purple-500 to-purple-600',
      'Sony': 'from-cyan-500 to-cyan-600',
      'Samsung': 'from-indigo-500 to-indigo-600',
      'SCUF': 'from-pink-500 to-pink-600',
      'Microsoft': 'from-emerald-500 to-emerald-600',
      'Meta': 'from-violet-500 to-violet-600',
      'Secretlab': 'from-rose-500 to-rose-600',
      'FlexiSpot': 'from-teal-500 to-teal-600',
      'Elgato': 'from-sky-500 to-sky-600'
    };
    return colors[brandName] || 'from-red-500 to-red-600';
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gradient-to-br from-gray-900 to-black border-2 border-red-600 rounded-2xl max-w-7xl w-full max-h-[90vh] overflow-hidden shadow-[0_0_50px_rgba(255,0,0,0.5)]">
        {/* Header */}
        <div className={`bg-gradient-to-r ${getBrandColor(brand)} p-6 flex items-center justify-between`}>
          <div>
            <h2 className="text-white font-orbitron text-3xl font-bold">{brand}</h2>
            <p className="text-white/90 font-rajdhani text-lg mt-1">
              {products.length} Product{products.length !== 1 ? 's' : ''} Available
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-black transition-colors p-2 rounded-full hover:bg-white/20"
          >
            <X size={32} />
          </button>
        </div>

        {/* Products Grid */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 font-rajdhani text-xl">No products available for this brand.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product, index) => (
                  <div
                    key={product.id}
                    className="bg-[#1a1a1a] border-2 border-gray-700 rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(0,255,255,0.5)] cursor-pointer group opacity-0 animate-fade-in"
                    style={{ animationDelay: `${index * 0.05}s` }}
                    onClick={() => {
                      onProductClick(brand);
                      onClose();
                    }}
                  >
                    <div className="relative overflow-hidden">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                        <div className="flex items-center gap-2 text-cyan-400 font-rajdhani font-semibold">
                          <span>View in Shop</span>
                          <ArrowRight size={20} />
                        </div>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-rajdhani text-xl font-semibold text-white mb-2 group-hover:text-cyan-400 transition-colors">
                        {product.name}
                      </h3>
                      <p className="text-gray-400 font-inter text-sm mb-3 line-clamp-2">
                        {product.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-cyan-400 font-rajdhani text-2xl font-bold">
                          ${product.price.toFixed(2)}
                        </span>
                        <span className="text-gray-500 font-inter text-xs uppercase tracking-wide">
                          {product.category}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* View All Button */}
              <div className="mt-8 text-center">
                <button
                  onClick={() => {
                    onProductClick(brand);
                    onClose();
                  }}
                  className={`bg-gradient-to-r ${getBrandColor(brand)} text-white px-8 py-4 rounded-lg font-rajdhani font-bold text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] flex items-center gap-3 mx-auto`}
                >
                  <span>View All {brand} Products in Shop</span>
                  <ArrowRight size={24} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
