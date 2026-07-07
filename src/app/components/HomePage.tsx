/**
 * HomePage — Customer home page.
 *
 * All data comes from homeRepository.getHomeData().
 * No Supabase calls inside this component.
 * No hardcoded products, brands, or categories.
 */
import { useState, useEffect } from 'react';
import { RefreshCw, ShoppingBag, Tag, Grid3x3, Package, Star } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { getHomeData, type HomeData, type HomeFeaturedProduct, type HomeBrand } from '../../repositories/homeRepository';
import { useAuth } from '../../hooks/useAuth';
import { CountdownTimer } from './CountdownTimer';
import { ProductCard } from './ProductCard';

// ─── Props ─────────────────────────────────────────────────────────────────────

interface HomePageProps {
  onShopNow:        (product: { name: string; price?: number; img: string; category: string; description: string }) => void;
  onBrandClick:     (brand: string) => void;
  onCategoryClick:  (category: string) => void;
  onAddToCart:      (item: { id?: string; name: string; price: number }) => void;
  onOpenLogin:      () => void;
  accessMode:       'user' | 'admin' | null;
}

// ─── Skeleton helpers ─────────────────────────────────────────────────────────

function SkeletonCard({ className = '' }: { className?: string }) {
  return <div className={`bg-[#1a1a1a] border border-gray-800 rounded-xl animate-pulse ${className}`} />;
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptySection({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="w-12 h-12 text-gray-700 mb-3" />
      <p className="font-rajdhani font-semibold text-gray-500 text-lg">{title}</p>
      <p className="font-inter text-gray-600 text-sm mt-1 max-w-xs">{description}</p>
    </div>
  );
}

// ─── Error state ──────────────────────────────────────────────────────────────

function ErrorSection({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <p className="font-inter text-red-400 text-sm mb-3">{message}</p>
      <button onClick={onRetry}
        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-900/30 text-red-400 border border-red-800/50 hover:bg-red-900/60 font-rajdhani font-semibold text-sm transition-all">
        <RefreshCw className="w-3.5 h-3.5" /> Retry
      </button>
    </div>
  );
}

// ─── Brand card ───────────────────────────────────────────────────────────────

// Brand colour map — applies to brands in the DB by matching name
const BRAND_COLOURS: Record<string, { border: string; glow: string; text: string; tagBg: string; tagText: string }> = {
  default:      { border: 'border-cyan-500/30',   glow: '0_0_30px_rgba(0,255,255,0.6)',  text: 'text-white',   tagBg: 'from-cyan-500 to-cyan-600',   tagText: 'text-white' },
  razer:        { border: 'border-green-500/30',   glow: '0_0_30px_rgba(0,255,0,0.6)',    text: 'text-white',   tagBg: 'from-green-500 to-green-600', tagText: 'text-black' },
  corsair:      { border: 'border-yellow-500/30',  glow: '0_0_30px_rgba(255,255,0,0.6)',  text: 'text-white',   tagBg: 'from-yellow-500 to-yellow-600',tagText: 'text-black' },
  logitech:     { border: 'border-blue-500/30',    glow: '0_0_30px_rgba(0,100,255,0.6)',  text: 'text-white',   tagBg: 'from-blue-500 to-blue-600',   tagText: 'text-white' },
  steelseries:  { border: 'border-orange-500/30',  glow: '0_0_30px_rgba(255,150,0,0.6)', text: 'text-white',   tagBg: 'from-orange-500 to-orange-600',tagText: 'text-white' },
  hyperx:       { border: 'border-red-500/30',     glow: '0_0_30px_rgba(255,0,0,0.6)',    text: 'text-white',   tagBg: 'from-red-500 to-red-600',     tagText: 'text-white' },
  asus:         { border: 'border-purple-500/30',  glow: '0_0_30px_rgba(168,85,247,0.6)',text: 'text-white',   tagBg: 'from-purple-500 to-purple-600',tagText: 'text-white' },
  sony:         { border: 'border-indigo-500/30',  glow: '0_0_30px_rgba(99,102,241,0.6)',text: 'text-white',   tagBg: 'from-indigo-500 to-indigo-600',tagText: 'text-white' },
  elgato:       { border: 'border-sky-500/30',     glow: '0_0_30px_rgba(0,150,255,0.6)', text: 'text-white',   tagBg: 'from-sky-500 to-sky-600',     tagText: 'text-white' },
};

function getBrandColour(name: string) {
  const key = name.toLowerCase().split(' ')[0];
  return BRAND_COLOURS[key] ?? BRAND_COLOURS.default;
}

function BrandCard({ brand, onClick }: { brand: HomeBrand; onClick: (name: string) => void }) {
  const colour = getBrandColour(brand.name);
  return (
    <button
      onClick={() => onClick(brand.name)}
      className={`group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 ${colour.border} rounded-xl p-6 hover:border-opacity-100 transition-all duration-300 hover:scale-105 hover:shadow-[${colour.glow}] snap-center`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative z-10">
        <div className="flex items-center justify-center mb-3">
          {brand.logoUrl ? (
            <img
              src={brand.logoUrl}
              alt={brand.name}
              className="h-12 object-contain"
              onError={e => {
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).nextElementSibling?.removeAttribute('style');
              }}
            />
          ) : null}
          <div className={`${brand.logoUrl ? 'hidden' : ''} bg-gradient-to-r ${colour.tagBg} px-6 py-3 rounded-lg transition-all duration-300`}>
            <span className={`${colour.tagText} font-orbitron font-bold text-2xl`}>{brand.name.toUpperCase()}</span>
          </div>
        </div>
        {brand.description && (
          <p className="text-gray-400 text-center font-inter text-sm group-hover:text-gray-200 transition-colors duration-300 line-clamp-2">
            {brand.description}
          </p>
        )}
      </div>
    </button>
  );
}

// ─── ProductRow card (for New Arrivals / Best Sellers) ────────────────────────

function ProductRowCard({ product, onShopNow }: { product: HomeFeaturedProduct; onShopNow: HomePageProps['onShopNow'] }) {
  return (
    <div
      className="group bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden hover:border-cyan-800/50 transition-all duration-300 cursor-pointer"
      onClick={() => onShopNow({ name: product.name, price: product.price, img: product.imageUrl, category: product.category, description: product.description })}
    >
      <div className="relative h-40 bg-[#111] overflow-hidden">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-10 h-10 text-gray-700" />
          </div>
        )}
        {product.brand && (
          <span className="absolute top-2 left-2 px-2 py-0.5 bg-black/70 rounded font-inter text-xs text-gray-300">
            {product.brand}
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="font-inter text-xs text-gray-500 mb-1">{product.category}</p>
        <p className="font-rajdhani font-semibold text-white text-sm leading-tight line-clamp-2 mb-2">{product.name}</p>
        <p className="font-rajdhani font-bold text-cyan-400">${product.price.toFixed(2)}</p>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function HomePage({ onShopNow, onBrandClick, onCategoryClick, onAddToCart, onOpenLogin, accessMode }: HomePageProps) {
  const { user } = useAuth();
  const [data,    setData]    = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    const result = await getHomeData(user?.id);
    if (result.error) {
      setError(result.error.message);
      toast.error('Failed to load home page content', { duration: 3000 });
    } else {
      setData(result.data);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [user?.id]);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div
        className="h-[60vh] flex flex-col items-center justify-center text-center px-5 relative"
        style={{
          background: `linear-gradient(rgba(0,0,0,0.5),rgba(0,0,0,0.5)), url('https://images.unsplash.com/photo-1617507171089-6cb9aa5add36?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBzZXR1cCUyMG5lb258ZW58MXx8fHwxNjExNjAxMjJ8MA&ixlib=rb-4.1.0&q=80&w=1080') no-repeat center center/cover`,
        }}
      >
        <h1 className="text-5xl md:text-7xl mb-5 animate-pulse-glow font-orbitron tracking-tight">
          Welcome to the Ultimate Gaming Store
        </h1>
        <p className="text-cyan-400 text-2xl md:text-3xl mb-4 animate-slide-up mt-2.5 font-rajdhani font-semibold">
          🔥 The Best Gear for True Gamers 🔥
        </p>
        <p className="max-w-2xl opacity-0 animate-fade-in mt-4 text-lg font-inter font-light leading-relaxed">
          Your one-stop destination for high-quality Gaming Accessories, latest consoles, and
          powerful Gaming Gears. Level up your gaming experience with our exclusive gear and
          unbeatable deals!
        </p>
      </div>

      {/* ── Countdown ────────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 mt-12 text-center">
        <h2 className="text-yellow-400 text-3xl md:text-4xl mb-4 animate-slide-up font-orbitron">🔥 Limited Time Offer! 🔥</h2>
        <CountdownTimer durationInMinutes={10} />
      </div>

      {/* ── Featured Products ─────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 mt-12 pb-12">
        <h2 className="text-center text-3xl md:text-4xl mb-8 font-orbitron tracking-wide">Featured Products</h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map(i => <SkeletonCard key={i} className="h-72" />)}
          </div>
        ) : error ? (
          <ErrorSection message="Could not load featured products." onRetry={load} />
        ) : data?.featuredProducts.length === 0 ? (
          <EmptySection icon={ShoppingBag} title="No featured products yet" description="Check back soon for our curated picks." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data!.featuredProducts.map(product => (
              <ProductCard
                key={product.id}
                title={product.name}
                description={product.description}
                imageUrl={product.imageUrl}
                category={product.category}
                price={product.price}
                onShopNow={onShopNow}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── New Arrivals ──────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 mt-4 pb-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl md:text-4xl font-orbitron tracking-wide">New Arrivals</h2>
          <button
            onClick={() => onCategoryClick('')}
            className="font-rajdhani font-semibold text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            View All →
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[0,1,2,3,4,5].map(i => <SkeletonCard key={i} className="h-56" />)}
          </div>
        ) : error ? (
          <ErrorSection message="Could not load new arrivals." onRetry={load} />
        ) : data?.newArrivals.length === 0 ? (
          <EmptySection icon={Package} title="No new arrivals yet" description="New products are added regularly." />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {data!.newArrivals.map(p => <ProductRowCard key={p.id} product={p} onShopNow={onShopNow} />)}
          </div>
        )}
      </div>

      {/* ── Best Sellers ──────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 mt-4 pb-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl md:text-4xl font-orbitron tracking-wide">Best Sellers</h2>
          <button
            onClick={() => onCategoryClick('')}
            className="font-rajdhani font-semibold text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            View All →
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[0,1,2,3,4,5].map(i => <SkeletonCard key={i} className="h-56" />)}
          </div>
        ) : data?.bestSellers.length === 0 ? (
          <EmptySection icon={Star} title="Best sellers coming soon" description="Products will appear here once ratings are collected." />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {data!.bestSellers.map(p => <ProductRowCard key={p.id} product={p} onShopNow={onShopNow} />)}
          </div>
        )}
      </div>

      {/* ── Shop by Brand ─────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 mt-16 pb-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-orbitron tracking-wide mb-4 text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-cyan-400">
            Shop by Brand
          </h2>
          <p className="text-gray-400 font-rajdhani text-lg">Explore premium gaming gear from the world's leading brands</p>
        </div>

        {loading ? (
          <div className="flex gap-6 overflow-hidden pb-4">
            {[0,1,2,3].map(i => <SkeletonCard key={i} className="flex-shrink-0 w-80 h-28" />)}
          </div>
        ) : error ? (
          <ErrorSection message="Could not load brands." onRetry={load} />
        ) : data?.brands.length === 0 ? (
          <EmptySection icon={Tag} title="No brands available" description="Brands will appear here once added to the catalog." />
        ) : (
          <div className="relative group/carousel">
            <div
              id="brand-scroll-container"
              className="flex overflow-x-auto gap-6 pb-6 snap-x snap-mandatory scroll-smooth scrollbar-hide"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {data!.brands.map(brand => (
                <BrandCard key={brand.id} brand={brand} onClick={onBrandClick} />
              ))}
            </div>
            <div className="text-center mt-4">
              <p className="text-gray-500 font-rajdhani text-sm animate-pulse">← Scroll to explore all brands →</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Shop by Category ──────────────────────────────────────────────── */}
      {!loading && (data?.categories?.length ?? 0) > 0 && (
        <div className="container mx-auto px-4 mt-4 pb-12">
          <h2 className="text-3xl md:text-4xl font-orbitron tracking-wide mb-8 text-center">Shop by Category</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {data!.categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => onCategoryClick(cat.name)}
                className="group flex flex-col items-center justify-center p-4 bg-[#1a1a1a] border border-gray-800 rounded-xl hover:border-cyan-800/60 hover:bg-[#222] transition-all duration-300 active:scale-95"
              >
                <Grid3x3 className="w-6 h-6 text-gray-500 group-hover:text-cyan-400 transition-colors mb-2" />
                <span className="font-rajdhani font-semibold text-sm text-gray-300 group-hover:text-white text-center">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Recently Viewed (logged-in only) ──────────────────────────────── */}
      {user && (
        <div className="container mx-auto px-4 mt-4 pb-12">
          <h2 className="text-3xl md:text-4xl font-orbitron tracking-wide mb-8">Recently Viewed</h2>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[0,1,2,3].map(i => <SkeletonCard key={i} className="h-56" />)}
            </div>
          ) : data?.recentlyViewed.length === 0 ? (
            <EmptySection icon={Package} title="No recently viewed products" description="Products you browse will appear here." />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {data!.recentlyViewed.map(item => (
                <div key={item.productId} className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden hover:border-cyan-800/50 transition-all duration-300">
                  <div className="h-36 bg-[#111]">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-8 h-8 text-gray-700" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-inter text-xs text-white line-clamp-2 mb-1">{item.name}</p>
                    <p className="font-rajdhani font-bold text-cyan-400 text-sm">${item.price.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Recommended For You (logged-in only) ──────────────────────────── */}
      {user && (
        <div className="container mx-auto px-4 mt-4 pb-12">
          <h2 className="text-3xl md:text-4xl font-orbitron tracking-wide mb-8">Recommended For You</h2>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[0,1,2,3].map(i => <SkeletonCard key={i} className="h-56" />)}
            </div>
          ) : data?.recommendations.length === 0 ? (
            <EmptySection icon={Star} title="No recommendations yet" description="Browse and purchase products to receive personalised recommendations." />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {data!.recommendations.map(item => (
                <div key={item.productId} className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden hover:border-cyan-800/50 transition-all">
                  <div className="h-36 bg-[#111]">
                    {item.imageUrl
                      ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center"><Package className="w-8 h-8 text-gray-700" /></div>}
                  </div>
                  <div className="p-3">
                    <p className="font-inter text-xs text-white line-clamp-2 mb-1">{item.name}</p>
                    <p className="font-rajdhani font-bold text-cyan-400 text-sm">${item.price.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Auth CTA (guests only) ────────────────────────────────────────── */}
      {accessMode !== 'user' && (
        <div className="container mx-auto px-4 mt-8 pb-8">
          <div className="flex justify-center items-center gap-4 flex-wrap">
            <button
              onClick={onOpenLogin}
              className="bg-blue-600 text-white px-6 py-3 border-none rounded cursor-pointer transition-all duration-300 hover:bg-blue-700 hover:scale-105 font-rajdhani font-semibold text-lg tracking-wide"
            >
              Login
            </button>
          </div>
        </div>
      )}
    </>
  );
}
