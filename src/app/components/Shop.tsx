import { useState, useEffect } from 'react';
import { ProductDetailsModal } from './ProductDetailsModal';
import { X, DollarSign, Tag, Grid3x3, Zap, Search, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAllProducts } from '../utils/api';

const SUPABASE_URL = "https://estallwaietqisfobttt.supabase.co/rest/v1";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk";
const sbHeaders = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };
import { toast } from 'sonner@2.0.3';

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
  onAddToCart: (item: { id?: string; name: string; price: number }) => void;
  initialCategory?: string;
  initialBrand?: string;
}


export function Shop({ onAddToCart, initialCategory = '', initialBrand = '' }: ShopProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<string[]>([]);
  const [dbBrands, setDbBrands] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default'); // default, price-low, price-high, name, newest
  const [isLoading, setIsLoading] = useState(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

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

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const [fetchedProducts, categoriesRes, brandsRes] = await Promise.all([
        getAllProducts(),
        fetch(`${SUPABASE_URL}/categories?select=name&order=name.asc`, { headers: sbHeaders }),
        fetch(`${SUPABASE_URL}/brands?select=name&order=name.asc`, { headers: sbHeaders }),
      ]);

      // Products
      if (fetchedProducts.length === 0) {
        console.warn('No products found in database');
      }
      setProducts(fetchedProducts);
      console.log('Products loaded:', fetchedProducts.length);

      // Categories — derive unique values from loaded products as primary source,
      // supplement with DB categories table
      const productCategories = Array.from(new Set(fetchedProducts.map(p => p.category).filter(Boolean))).sort();
      if (categoriesRes.ok) {
        const dbCats: { name: string }[] = await categoriesRes.json();
        const dbCatNames = dbCats.map(c => c.name);
        const merged = Array.from(new Set([...productCategories, ...dbCatNames])).sort();
        setDbCategories(merged);
        console.log('Categories loaded:', merged.length);
      } else {
        setDbCategories(productCategories);
        console.log('Categories loaded:', productCategories.length);
      }

      // Brands — derive from loaded products as primary source
      const productBrands = Array.from(new Set(fetchedProducts.map(p => p.brand).filter(Boolean) as string[])).sort();
      if (brandsRes.ok) {
        const dbBrandsData: { name: string }[] = await brandsRes.json();
        const dbBrandNames = dbBrandsData.map(b => b.name);
        const merged = Array.from(new Set([...productBrands, ...dbBrandNames])).sort();
        setDbBrands(merged);
        console.log('Brands loaded:', merged.length);
      } else {
        setDbBrands(productBrands);
        console.log('Brands loaded:', productBrands.length);
      }
    } catch (error) {
      console.error('Error loading products:', error);
      toast.error('Failed to load products from database', { duration: 5000 });
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const categories = ['All', ...dbCategories];
  const brands = dbBrands;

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

  // Reset to page 1 whenever search, filters, or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedBrands, selectedCategories, priceRange, productType, inStock, sortBy, selectedCategory, selectedBrand]);

  // ── Pipeline: fetch → search → category filters → sort → paginate ──

  // Stage 1: Start with all available products
  const availableProducts = products.filter(p => p.available !== false);

  // Stage 2: Apply search filter
  const searchedProducts = searchQuery.trim()
    ? (() => {
        const q = searchQuery.toLowerCase();
        return availableProducts.filter(p =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })()
    : availableProducts;

  // Stage 3: Apply category + brand + price + type + stock filters
  const filteredProducts = searchedProducts.filter(p => {
    // Legacy category filter (from top nav / initialCategory)
    if (selectedCategory !== '' && selectedCategory !== 'All') {
      if (p.category !== selectedCategory) return false;
    }
    // Legacy brand filter (from initialBrand / home page)
    if (selectedBrand !== '' && selectedBrand !== 'All Brands') {
      if (p.brand !== selectedBrand) return false;
    }
    // Price range
    if (p.price < priceRange[0] || p.price > priceRange[1]) return false;
    // Brand multi-select
    if (selectedBrands.length > 0 && p.brand && !selectedBrands.includes(p.brand)) return false;
    // Category multi-select
    if (selectedCategories.length > 0 && !selectedCategories.includes(p.category)) return false;
    // Product type tier
    if (productType === 'professional' && p.price < 150) return false;
    if (productType === 'gaming' && (p.price < 50 || p.price > 500)) return false;
    if (productType === 'premium' && p.price < 300) return false;
    // In-stock only
    if (inStock && (p.stock === 0 || p.stock === undefined)) return false;
    return true;
  });

  // Stage 4: Apply sorting
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case 'price-low': return a.price - b.price;
      case 'price-high': return b.price - a.price;
      case 'name': return a.name.localeCompare(b.name);
      case 'newest': return (b.createdAt || '').localeCompare(a.createdAt || '');
      default: return 0;
    }
  });

  // Stage 5: Apply pagination
  const totalProducts = sortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalProducts / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const offset = (safePage - 1) * itemsPerPage;
  const paginatedProducts = sortedProducts.slice(offset, offset + itemsPerPage);

  const handleAddToCart = (item: { id?: string; name: string; price: number }) => {
    onAddToCart(item);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-12 relative">
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-96 h-96 bg-gradient-to-r from-cyan-500/10 to-purple-500/10 rounded-full blur-3xl"></div>
          </div>
          <div className="relative">
            <h2 className="font-orbitron text-5xl md:text-7xl mb-4 bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent animate-gradient-x tracking-tight">
              Gaming Gear Collection
            </h2>
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="h-0.5 w-16 bg-gradient-to-r from-transparent to-cyan-400"></div>
              <p className="font-rajdhani text-xl md:text-2xl text-transparent bg-clip-text bg-gradient-to-r from-gray-400 to-gray-200 font-semibold">
                Explore Premium Gaming Gear
              </p>
              <div className="h-0.5 w-16 bg-gradient-to-l from-transparent to-purple-400"></div>
            </div>
            <p className="font-inter text-sm text-gray-500 max-w-2xl mx-auto">
              {products.length}+ cutting-edge products • Trusted brands • Fast shipping
            </p>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-20">
            <div className="mb-6">
              <div className="w-32 h-32 mx-auto bg-gradient-to-br from-cyan-600/20 to-purple-600/20 rounded-full flex items-center justify-center mb-4 animate-pulse">
                <div className="w-20 h-20 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
              </div>
              <h3 className="font-orbitron text-2xl text-cyan-400 mb-2">Loading Products...</h3>
              <p className="text-gray-500 font-rajdhani text-lg">Fetching products from Supabase</p>
            </div>
          </div>
        )}

        {/* Main Content */}
        {!isLoading && (
          <>
            {/* Search & Sort Bar */}
            <div className="mb-8 flex flex-col md:flex-row gap-4">
          {/* Search Bar */}
          <div className="flex-1 relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-cyan-400 transition-colors z-10" size={22} />
            <input
              type="text"
              placeholder="Search products, brands, or categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="relative w-full bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl border-2 border-purple-500/30 rounded-2xl pl-14 pr-5 py-5 text-white font-inter placeholder-gray-500 focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.3)] transition-all duration-300"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="relative md:w-72 group">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <ArrowUpDown className="absolute left-5 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none z-10" size={22} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="relative w-full bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl border-2 border-purple-500/30 rounded-2xl pl-14 pr-5 py-5 text-white font-rajdhani font-bold text-lg appearance-none cursor-pointer focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.3)] transition-all duration-300"
            >
              <option value="default">✨ Featured</option>
              <option value="price-low">💰 Price: Low → High</option>
              <option value="price-high">💎 Price: High → Low</option>
              <option value="name">🔤 Name: A → Z</option>
              <option value="newest">🆕 Newest First</option>
            </select>
          </div>

          {/* Filter Toggle Button (Mobile/Desktop) */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="relative overflow-hidden flex items-center justify-center gap-3 px-8 py-5 bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-600 rounded-2xl font-rajdhani font-bold text-lg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(168,85,247,0.6),0_0_60px_rgba(0,255,255,0.3)] md:w-auto group/filter"
          >
            <SlidersHorizontal size={22} className="group-hover/filter:rotate-90 transition-transform duration-300" />
            <span>Advanced Filters</span>
            {activeFiltersCount > 0 && (
              <span className="bg-white text-purple-600 rounded-full w-7 h-7 flex items-center justify-center text-sm font-black shadow-[0_0_10px_rgba(255,255,255,0.5)] animate-pulse">
                {activeFiltersCount}
              </span>
            )}
            {/* Button shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 translate-x-full group-hover/filter:translate-x-[-200%] transition-transform duration-700"></div>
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

        {/* Results Count + Per-page selector */}
        <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-gray-400 font-rajdhani text-lg">
            Showing{' '}
            <span className="text-cyan-400 font-bold text-xl">{offset + 1}–{Math.min(offset + itemsPerPage, totalProducts)}</span>
            {' '}of{' '}
            <span className="text-cyan-400 font-bold text-xl">{totalProducts}</span>
            {' '}products
            {searchQuery.trim() && (
              <span className="text-gray-500 text-sm ml-2">for "<span className="text-purple-300">{searchQuery}</span>"</span>
            )}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-gray-500 font-rajdhani text-sm">Per page:</span>
            {[12, 24, 48].map(n => (
              <button
                key={n}
                onClick={() => { setItemsPerPage(n); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg font-rajdhani font-semibold text-sm transition-all ${
                  itemsPerPage === n
                    ? 'bg-cyan-500 text-black shadow-[0_0_12px_rgba(0,255,255,0.5)]'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-600'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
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
                  {/* Input Fields */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-400 font-inter text-xs mb-1 block">Min Price</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400 font-rajdhani font-bold">$</span>
                        <input
                          type="number"
                          min="0"
                          max="3000"
                          value={priceRange[0]}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 0;
                            if (val <= priceRange[1]) {
                              setPriceRange([Math.max(0, Math.min(val, 3000)), priceRange[1]]);
                            }
                          }}
                          className="w-full bg-gray-800 border-2 border-gray-600 rounded-lg pl-7 pr-3 py-2 text-white font-rajdhani font-semibold focus:outline-none focus:border-cyan-400 transition-colors"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-gray-400 font-inter text-xs mb-1 block">Max Price</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400 font-rajdhani font-bold">$</span>
                        <input
                          type="number"
                          min="0"
                          max="3000"
                          value={priceRange[1]}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 0;
                            if (val >= priceRange[0]) {
                              setPriceRange([priceRange[0], Math.max(0, Math.min(val, 3000))]);
                            }
                          }}
                          className="w-full bg-gray-800 border-2 border-gray-600 rounded-lg pl-7 pr-3 py-2 text-white font-rajdhani font-semibold focus:outline-none focus:border-cyan-400 transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Dual Range Slider */}
                  <div className="relative pt-2">
                    <div className="relative h-2 bg-gray-700 rounded-lg">
                      <div
                        className="absolute h-2 bg-gradient-to-r from-cyan-500 to-cyan-400 rounded-lg"
                        style={{
                          left: `${(priceRange[0] / 3000) * 100}%`,
                          right: `${100 - (priceRange[1] / 3000) * 100}%`
                        }}
                      />
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="3000"
                      step="10"
                      value={priceRange[0]}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (val < priceRange[1]) {
                          setPriceRange([val, priceRange[1]]);
                        }
                      }}
                      className="absolute w-full h-2 top-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,255,255,0.6)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-cyan-400 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-[0_0_10px_rgba(0,255,255,0.6)] [&::-moz-range-thumb]:cursor-pointer"
                    />
                    <input
                      type="range"
                      min="0"
                      max="3000"
                      step="10"
                      value={priceRange[1]}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (val > priceRange[0]) {
                          setPriceRange([priceRange[0], val]);
                        }
                      }}
                      className="absolute w-full h-2 top-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,255,255,0.6)] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:hover:scale-110 [&::-webkit-slider-thumb]:transition-transform [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-cyan-400 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-black [&::-moz-range-thumb]:shadow-[0_0_10px_rgba(0,255,255,0.6)] [&::-moz-range-thumb]:cursor-pointer"
                    />
                  </div>

                  {/* Preset Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setPriceRange([0, 100])}
                      className="px-3 py-2 bg-gray-800 hover:bg-cyan-600/20 border border-gray-600 hover:border-cyan-400 rounded-lg text-xs font-rajdhani font-semibold text-gray-300 hover:text-cyan-400 transition-all"
                    >
                      Under $100
                    </button>
                    <button
                      onClick={() => setPriceRange([100, 300])}
                      className="px-3 py-2 bg-gray-800 hover:bg-cyan-600/20 border border-gray-600 hover:border-cyan-400 rounded-lg text-xs font-rajdhani font-semibold text-gray-300 hover:text-cyan-400 transition-all"
                    >
                      $100 - $300
                    </button>
                    <button
                      onClick={() => setPriceRange([300, 1000])}
                      className="px-3 py-2 bg-gray-800 hover:bg-cyan-600/20 border border-gray-600 hover:border-cyan-400 rounded-lg text-xs font-rajdhani font-semibold text-gray-300 hover:text-cyan-400 transition-all"
                    >
                      $300 - $1000
                    </button>
                    <button
                      onClick={() => setPriceRange([1000, 3000])}
                      className="px-3 py-2 bg-gray-800 hover:bg-cyan-600/20 border border-gray-600 hover:border-cyan-400 rounded-lg text-xs font-rajdhani font-semibold text-gray-300 hover:text-cyan-400 transition-all"
                    >
                      $1000+
                    </button>
                  </div>
                </div>
              </div>

              {/* Brand Filter */}
              <div className="bg-[#1a1a1a] border-2 border-cyan-600/40 rounded-xl p-5 hover:border-cyan-400 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Tag size={22} className="text-cyan-400" />
                    <h4 className="font-rajdhani font-bold text-lg text-white">Brands</h4>
                  </div>
                  {selectedBrands.length > 0 && (
                    <button
                      onClick={() => setSelectedBrands([])}
                      className="text-xs font-rajdhani text-cyan-400 hover:text-cyan-300 underline"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                  <button
                    onClick={() => setSelectedBrands([])}
                    className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg transition-all ${
                      selectedBrands.length === 0
                        ? 'bg-gradient-to-r from-cyan-600 to-blue-600 shadow-[0_0_15px_rgba(0,255,255,0.4)]'
                        : 'bg-gray-800 hover:bg-cyan-600/10'
                    }`}
                  >
                    <span className={`font-rajdhani font-bold ${selectedBrands.length === 0 ? 'text-white' : 'text-gray-300'}`}>
                      All Brands
                    </span>
                    {selectedBrands.length === 0 && (
                      <span className="bg-white text-cyan-600 px-2 py-1 rounded-full text-xs font-bold">
                        Active
                      </span>
                    )}
                  </button>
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
        {sortedProducts.length === 0 ? (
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {paginatedProducts.map((product, index) => (
              <div
                key={product.id}
                className="group relative bg-gradient-to-br from-gray-900/90 via-black/90 to-gray-900/90 backdrop-blur-xl border border-purple-500/30 sm:border-2 rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-500 hover:scale-[1.02] sm:hover:scale-[1.03] hover:border-cyan-400/80 hover:shadow-[0_0_40px_rgba(0,255,255,0.4),0_0_80px_rgba(168,85,247,0.2)] cursor-pointer opacity-0 animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
                onClick={() => {
                  setSelectedProduct(product);
                  setShowDetails(true);
                }}
              >
                {/* Animated Gradient Background */}
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 via-transparent to-cyan-600/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

                {/* Product Image */}
                <div className="relative overflow-hidden h-48 sm:h-56 md:h-64 bg-gradient-to-br from-purple-900/20 to-black/60">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110 group-hover:rotate-1"
                  />
                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity"></div>

                  {/* Stock Badge */}
                  {product.stock !== undefined && product.stock <= 10 && product.stock > 0 && (
                    <div className="absolute top-2 right-2 sm:top-3 sm:right-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-black px-2 py-1 sm:px-4 sm:py-2 rounded-full text-xs font-bold font-inter shadow-[0_0_15px_rgba(255,200,0,0.6)] animate-pulse">
                      🔥 Only {product.stock} left!
                    </div>
                  )}
                  {product.stock === 0 && (
                    <div className="absolute top-2 right-2 sm:top-3 sm:right-3 bg-gradient-to-r from-red-600 to-red-800 text-white px-2 py-1 sm:px-4 sm:py-2 rounded-full text-xs font-bold font-inter shadow-[0_0_15px_rgba(255,0,0,0.6)]">
                      Out of Stock
                    </div>
                  )}

                  {/* Brand Badge */}
                  {product.brand && (
                    <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-black/70 backdrop-blur-md text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 px-2 py-1 sm:px-4 sm:py-2 rounded-full text-xs font-bold font-rajdhani border border-cyan-400/40 shadow-[0_0_10px_rgba(0,255,255,0.3)]">
                      <span className="text-cyan-400">{product.brand}</span>
                    </div>
                  )}

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-cyan-600/30 via-purple-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300 opacity-0 group-hover:opacity-100">
                      <span className="text-white font-rajdhani font-bold text-sm sm:text-base md:text-lg px-4 py-2 sm:px-6 sm:py-3 bg-black/60 backdrop-blur-md rounded-full border border-white/30">
                        View Details →
                      </span>
                    </div>
                  </div>
                </div>

                {/* Product Info */}
                <div className="relative p-3 sm:p-4 md:p-6 space-y-2 sm:space-y-3">
                  {/* Category Tag */}
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1 bg-purple-600/20 border border-purple-500/30 rounded-full">
                      <span className="text-purple-300 font-inter text-xs font-semibold uppercase tracking-wider">
                        {product.category}
                      </span>
                    </div>
                  </div>

                  {/* Product Name */}
                  <h5 className="font-rajdhani text-base sm:text-lg md:text-xl font-bold tracking-wide text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-cyan-400 group-hover:to-purple-400 transition-all line-clamp-2 min-h-[2.5rem] sm:min-h-[3rem] md:min-h-[3.5rem]">
                    {product.name}
                  </h5>

                  {/* Description */}
                  <p className="text-gray-400 font-inter text-xs sm:text-sm line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem] leading-relaxed">
                    {product.description}
                  </p>

                  {/* Price */}
                  <div className="pt-1 sm:pt-2">
                    <div className="flex items-baseline gap-1 sm:gap-2">
                      <p className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 font-rajdhani text-2xl sm:text-3xl font-black">
                        ${product.price.toFixed(2)}
                      </p>
                      <p className="text-gray-500 font-inter text-xs line-through">
                        ${(product.price * 1.2).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(product);
                      setShowDetails(true);
                    }}
                    className="w-full relative overflow-hidden bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-600 text-white px-4 py-3 sm:px-6 sm:py-4 rounded-xl sm:rounded-2xl transition-all duration-500 hover:shadow-[0_0_25px_rgba(168,85,247,0.6),0_0_50px_rgba(0,255,255,0.3)] font-rajdhani font-bold text-sm sm:text-base md:text-lg tracking-wide disabled:from-gray-700 disabled:via-gray-700 disabled:to-gray-700 disabled:cursor-not-allowed disabled:hover:shadow-none group/btn mt-2 sm:mt-4"
                    disabled={product.stock === 0}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {product.stock === 0 ? (
                        '🔒 Out of Stock'
                      ) : (
                        <>
                          <span>View Full Details</span>
                          <span className="transform group-hover/btn:translate-x-1 transition-transform">→</span>
                        </>
                      )}
                    </span>
                    {/* Button shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000"></div>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Page info */}
            <span className="text-gray-500 font-rajdhani text-sm order-2 sm:order-1">
              Page <span className="text-cyan-400 font-bold">{safePage}</span> of <span className="text-cyan-400 font-bold">{totalPages}</span>
            </span>

            {/* Page buttons */}
            <div className="flex items-center gap-1 order-1 sm:order-2 flex-wrap justify-center">
              {/* Prev */}
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="flex items-center gap-1 px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-gray-300 font-rajdhani font-semibold text-sm transition-all hover:border-cyan-400 hover:text-cyan-400 hover:shadow-[0_0_12px_rgba(0,255,255,0.3)] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-700 disabled:hover:text-gray-300 disabled:hover:shadow-none"
              >
                <ChevronLeft size={16} />
                Prev
              </button>

              {/* Page number buttons */}
              {(() => {
                const pages: (number | '...')[] = [];
                if (totalPages <= 7) {
                  for (let i = 1; i <= totalPages; i++) pages.push(i);
                } else {
                  pages.push(1);
                  if (safePage > 3) pages.push('...');
                  for (let i = Math.max(2, safePage - 1); i <= Math.min(totalPages - 1, safePage + 1); i++) pages.push(i);
                  if (safePage < totalPages - 2) pages.push('...');
                  pages.push(totalPages);
                }
                return pages.map((p, i) =>
                  p === '...' ? (
                    <span key={`ellipsis-${i}`} className="px-2 py-2.5 text-gray-600 font-rajdhani select-none">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p as number)}
                      className={`w-10 h-10 rounded-xl font-rajdhani font-bold text-sm transition-all ${
                        safePage === p
                          ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-[0_0_20px_rgba(0,255,255,0.5)]'
                          : 'bg-gray-900 border border-gray-700 text-gray-300 hover:border-cyan-400 hover:text-cyan-400 hover:shadow-[0_0_12px_rgba(0,255,255,0.2)]'
                      }`}
                    >
                      {p}
                    </button>
                  )
                );
              })()}

              {/* Next */}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="flex items-center gap-1 px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-gray-300 font-rajdhani font-semibold text-sm transition-all hover:border-cyan-400 hover:text-cyan-400 hover:shadow-[0_0_12px_rgba(0,255,255,0.3)] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-700 disabled:hover:text-gray-300 disabled:hover:shadow-none"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Jump to page */}
            <div className="flex items-center gap-2 order-3">
              <span className="text-gray-500 font-rajdhani text-sm">Go to:</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                defaultValue={safePage}
                key={safePage}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = parseInt((e.target as HTMLInputElement).value);
                    if (!isNaN(val)) setCurrentPage(Math.max(1, Math.min(totalPages, val)));
                  }
                }}
                className="w-16 bg-gray-900 border border-gray-700 rounded-lg px-2 py-1.5 text-white text-center font-rajdhani font-semibold text-sm focus:outline-none focus:border-cyan-400 transition-colors"
              />
            </div>
          </div>
        )}
          </>
        )}
      </div>

      {/* Product Details Modal */}
      {selectedProduct && showDetails && (
        <ProductDetailsModal
          product={{
            id: selectedProduct.id,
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
          onClose={() => {
            setSelectedProduct(null);
            setShowDetails(false);
          }}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  );
}
