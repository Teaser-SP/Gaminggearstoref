import { useState, useEffect } from 'react';
import { Bot, CheckCircle, XCircle, ArrowLeft, RefreshCw, Sparkles, Image as ImageIcon, Package, DollarSign, Star, ExternalLink, Tag, Percent } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import {
  getPendingProducts,
  approveProduct,
  rejectProduct,
  triggerProductDiscovery,
  getPendingCoupons,
  approveCoupon,
  rejectCoupon,
  triggerCouponDiscovery
} from '../utils/ai-agent-api';
import type { PendingProduct, PendingCoupon } from '../utils/ai-agent-api';
import { ProductImageGallery } from './ProductImageGallery';

interface PendingProductsProps {
  onBack: () => void;
}

export function AI_AGENT_PENDING_PRODUCTS({ onBack }: PendingProductsProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'coupons'>('products');
  const [pendingProducts, setPendingProducts] = useState<PendingProduct[]>([]);
  const [pendingCoupons, setPendingCoupons] = useState<PendingCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<PendingProduct | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [discovering, setDiscovering] = useState(false);

  useEffect(() => {
    if (activeTab === 'products') {
      loadPendingProducts();
    } else {
      loadPendingCoupons();
    }
  }, [activeTab]);

  const loadPendingProducts = async () => {
    try {
      setLoading(true);
      const products = await getPendingProducts();
      setPendingProducts(products);
      if (products.length > 0) {
        toast.success(`Loaded ${products.length} pending products`, {
          style: {
            background: '#00ffff',
            color: '#000',
            fontWeight: 'bold',
          },
        });
      }
    } catch (error) {
      console.error('Error loading pending products:', error);
      toast.error('Failed to load pending products');
    } finally {
      setLoading(false);
    }
  };

  const loadPendingCoupons = async () => {
    try {
      setLoading(true);
      const coupons = await getPendingCoupons();
      setPendingCoupons(coupons);
      if (coupons.length > 0) {
        toast.success(`Loaded ${coupons.length} pending coupons`, {
          style: {
            background: '#00ffff',
            color: '#000',
            fontWeight: 'bold',
          },
        });
      }
    } catch (error) {
      console.error('Error loading pending coupons:', error);
      toast.error('Failed to load pending coupons');
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerDiscovery = async () => {
    try {
      setDiscovering(true);
      const message = activeTab === 'products' ? '🤖 AI Agent searching for new products...' : '🎟️ AI Agent analyzing market for smart coupons...';
      toast.info(message, {
        style: {
          background: '#a855f7',
          color: '#fff',
          fontWeight: 'bold',
        },
      });

      if (activeTab === 'products') {
        const result = await triggerProductDiscovery();
        toast.success(`🎉 AI discovered ${result.discovered} new products! (${result.duplicates || 0} duplicates skipped)`, {
          style: {
            background: '#00ff00',
            color: '#000',
            fontWeight: 'bold',
          },
          duration: 4000,
        });
        await loadPendingProducts();
      } else {
        const result = await triggerCouponDiscovery();
        toast.success(`🎟️ AI suggested ${result.discovered} smart coupons! (${result.duplicates || 0} duplicates skipped)`, {
          style: {
            background: '#00ff00',
            color: '#000',
            fontWeight: 'bold',
          },
          duration: 4000,
        });
        await loadPendingCoupons();
      }
    } catch (error) {
      console.error('Error triggering AI discovery:', error);
      toast.error('Failed to trigger AI discovery');
    } finally {
      setDiscovering(false);
    }
  };

  const handleApproveCoupon = async (coupon: PendingCoupon) => {
    if (!confirm(`Approve coupon "${coupon.code}" and activate it?`)) {
      return;
    }

    try {
      setProcessing(true);
      await approveCoupon(coupon.id, adminNotes);

      toast.success(`✅ Coupon ${coupon.code} approved and activated!`, {
        style: {
          background: '#00ff00',
          color: '#000',
          fontWeight: 'bold',
        },
      });

      setAdminNotes('');
      await loadPendingCoupons();
    } catch (error) {
      console.error('Error approving coupon:', error);
      toast.error('Failed to approve coupon');
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectCoupon = async (coupon: PendingCoupon) => {
    if (!confirm(`Reject coupon "${coupon.code}"?`)) {
      return;
    }

    try {
      setProcessing(true);
      await rejectCoupon(coupon.id, adminNotes);

      toast.error(`❌ Coupon ${coupon.code} rejected`, {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
        },
      });

      setAdminNotes('');
      await loadPendingCoupons();
    } catch (error) {
      console.error('Error rejecting coupon:', error);
      toast.error('Failed to reject coupon');
    } finally {
      setProcessing(false);
    }
  };

  const handleApprove = async (product: PendingProduct) => {
    if (!confirm(`Approve "${product.name}" and add to store?`)) {
      return;
    }

    try {
      setProcessing(true);
      await approveProduct(product.id, adminNotes);

      toast.success(`✅ ${product.name} approved and added to store!`, {
        style: {
          background: '#00ff00',
          color: '#000',
          fontWeight: 'bold',
        },
      });

      setAdminNotes('');
      setSelectedProduct(null);
      await loadPendingProducts();
    } catch (error) {
      console.error('Error approving product:', error);
      toast.error('Failed to approve product');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (product: PendingProduct) => {
    if (!confirm(`Reject "${product.name}"?`)) {
      return;
    }

    try {
      setProcessing(true);
      await rejectProduct(product.id, adminNotes);

      toast.error(`❌ ${product.name} rejected`, {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
        },
      });

      setAdminNotes('');
      setSelectedProduct(null);
      await loadPendingProducts();
    } catch (error) {
      console.error('Error rejecting product:', error);
      toast.error('Failed to reject product');
    } finally {
      setProcessing(false);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-400';
    if (confidence >= 70) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const getConfidenceBg = (confidence: number) => {
    if (confidence >= 90) return 'bg-green-900/30 border-green-500';
    if (confidence >= 70) return 'bg-yellow-900/30 border-yellow-500';
    return 'bg-orange-900/30 border-orange-500';
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-8 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="bg-red-600 text-white p-3 rounded-lg hover:bg-red-700 transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="font-orbitron text-4xl text-white flex items-center gap-3">
                <Bot className="w-10 h-10 text-purple-500 animate-pulse" />
                AI Agent Dashboard
              </h1>
              <p className="text-gray-400 font-inter text-sm mt-1">
                AI-powered product and coupon discovery for your store
              </p>
            </div>
          </div>
          <button
            onClick={loadPendingProducts}
            disabled={loading}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={() => setActiveTab('products')}
            className={`flex-1 py-4 px-6 rounded-lg font-rajdhani font-semibold text-lg transition-all duration-300 flex items-center justify-center gap-3 ${
              activeTab === 'products'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.5)]'
                : 'bg-[#1a1a1a] text-gray-400 border border-gray-700 hover:border-purple-500'
            }`}
          >
            <Package className="w-6 h-6" />
            Products ({pendingProducts.length})
          </button>
          <button
            onClick={() => setActiveTab('coupons')}
            className={`flex-1 py-4 px-6 rounded-lg font-rajdhani font-semibold text-lg transition-all duration-300 flex items-center justify-center gap-3 ${
              activeTab === 'coupons'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.5)]'
                : 'bg-[#1a1a1a] text-gray-400 border border-gray-700 hover:border-purple-500'
            }`}
          >
            <Tag className="w-6 h-6" />
            Coupons ({pendingCoupons.length})
          </button>
        </div>

        {/* Stats */}
        {activeTab === 'products' ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 border border-purple-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <Package className="w-8 h-8 text-purple-400" />
                <Sparkles className="w-5 h-5 text-yellow-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">Pending Review</p>
              <p className="font-rajdhani text-4xl text-purple-400">{pendingProducts.length}</p>
            </div>

            <div className="bg-gradient-to-br from-green-900/30 to-green-800/20 border border-green-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">High Confidence</p>
              <p className="font-rajdhani text-4xl text-green-400">
                {pendingProducts.filter(p => p.confidence >= 90).length}
              </p>
            </div>

            <div className="bg-gradient-to-br from-cyan-900/30 to-cyan-800/20 border border-cyan-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <ImageIcon className="w-8 h-8 text-cyan-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">With Images</p>
              <p className="font-rajdhani text-4xl text-cyan-400">
                {pendingProducts.filter(p => p.images && p.images.length > 0).length}
              </p>
            </div>

            <div className="bg-gradient-to-br from-orange-900/30 to-orange-800/20 border border-orange-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="w-8 h-8 text-orange-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">Total Value</p>
              <p className="font-rajdhani text-4xl text-orange-400">
                ${pendingProducts.reduce((sum, p) => sum + p.price, 0).toFixed(0)}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 border border-purple-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <Tag className="w-8 h-8 text-purple-400" />
                <Sparkles className="w-5 h-5 text-yellow-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">Pending Review</p>
              <p className="font-rajdhani text-4xl text-purple-400">{pendingCoupons.length}</p>
            </div>

            <div className="bg-gradient-to-br from-green-900/30 to-green-800/20 border border-green-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">High Confidence</p>
              <p className="font-rajdhani text-4xl text-green-400">
                {pendingCoupons.filter(c => c.confidence >= 90).length}
              </p>
            </div>

            <div className="bg-gradient-to-br from-cyan-900/30 to-cyan-800/20 border border-cyan-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <Percent className="w-8 h-8 text-cyan-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">Percentage Discounts</p>
              <p className="font-rajdhani text-4xl text-cyan-400">
                {pendingCoupons.filter(c => c.discountType === 'percentage').length}
              </p>
            </div>

            <div className="bg-gradient-to-br from-orange-900/30 to-orange-800/20 border border-orange-500 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="w-8 h-8 text-orange-400" />
              </div>
              <p className="text-gray-400 font-inter text-sm mb-1">Fixed Discounts</p>
              <p className="font-rajdhani text-4xl text-orange-400">
                {pendingCoupons.filter(c => c.discountType === 'fixed').length}
              </p>
            </div>
          </div>
        )}

        {/* Pending Items List */}
        {loading ? (
          <div className="bg-[#1a1a1a] rounded-xl p-12 text-center border border-purple-600">
            <RefreshCw className="w-16 h-16 text-purple-400 mx-auto mb-4 animate-spin" />
            <p className="text-gray-400 font-inter text-lg">Loading AI-discovered {activeTab}...</p>
          </div>
        ) : activeTab === 'products' && pendingProducts.length === 0 ? (
          <div className="bg-[#1a1a1a] rounded-xl p-12 text-center border border-purple-600">
            <Bot className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 font-inter text-lg mb-2">No pending products</p>
            <p className="text-gray-500 font-inter text-sm mb-6">
              The AI agent hasn't discovered any new products yet
            </p>
            <button
              onClick={handleTriggerDiscovery}
              disabled={discovering}
              className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-lg font-rajdhani font-semibold text-lg transition-all duration-300 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 flex items-center justify-center gap-3 mx-auto shadow-[0_0_20px_rgba(168,85,247,0.5)]"
            >
              <Bot className={`w-6 h-6 ${discovering ? 'animate-spin' : ''}`} />
              {discovering ? 'Discovering Products...' : '🔍 Trigger AI Discovery'}
            </button>
          </div>
        ) : activeTab === 'coupons' && pendingCoupons.length === 0 ? (
          <div className="bg-[#1a1a1a] rounded-xl p-12 text-center border border-purple-600">
            <Tag className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 font-inter text-lg mb-2">No pending coupons</p>
            <p className="text-gray-500 font-inter text-sm mb-6">
              The AI agent hasn't suggested any coupons yet
            </p>
            <button
              onClick={handleTriggerDiscovery}
              disabled={discovering}
              className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-lg font-rajdhani font-semibold text-lg transition-all duration-300 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 flex items-center justify-center gap-3 mx-auto shadow-[0_0_20px_rgba(168,85,247,0.5)]"
            >
              <Tag className={`w-6 h-6 ${discovering ? 'animate-spin' : ''}`} />
              {discovering ? 'Discovering Coupons...' : '🎟️ Trigger AI Coupon Discovery'}
            </button>
          </div>
        ) : activeTab === 'products' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {pendingProducts.map((product) => (
              <div
                key={product.id}
                className={`bg-[#1a1a1a] rounded-xl p-6 border-2 ${getConfidenceBg(product.confidence)} shadow-lg hover:shadow-xl transition-all duration-300`}
              >
                {/* Product Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-orbitron text-xl text-white mb-1">{product.name}</h3>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-cyan-400 font-inter text-sm px-2 py-1 bg-cyan-900/30 rounded border border-cyan-500/30">
                        {product.brand}
                      </span>
                      <span className="text-gray-400 font-inter text-sm px-2 py-1 bg-gray-800 rounded">
                        {product.category}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-yellow-400 font-rajdhani text-2xl font-bold">
                      ${product.price.toFixed(2)}
                    </p>
                    <div className={`flex items-center gap-1 mt-1 ${getConfidenceColor(product.confidence)}`}>
                      <Star className="w-4 h-4 fill-current" />
                      <span className="text-sm font-semibold">{product.confidence}%</span>
                    </div>
                  </div>
                </div>

                {/* Product Images */}
                {product.images && product.images.length > 0 && (
                  <div className="mb-4">
                    <ProductImageGallery
                      images={product.images}
                      productName={product.name}
                      className="h-64"
                      thumbnailsPosition="bottom"
                    />
                  </div>
                )}

                {/* Description */}
                <p className="text-gray-300 font-inter text-sm mb-4 line-clamp-3">
                  {product.description}
                </p>

                {/* Features */}
                {product.features && product.features.length > 0 && (
                  <div className="mb-4">
                    <p className="text-cyan-400 font-rajdhani text-sm mb-2">Key Features:</p>
                    <ul className="space-y-1">
                      {product.features.slice(0, 3).map((feature, index) => (
                        <li key={index} className="text-gray-400 font-inter text-xs flex items-start gap-2">
                          <span className="text-green-400 mt-0.5">✓</span>
                          <span>{feature}</span>
                        </li>
                      ))}
                      {product.features.length > 3 && (
                        <li className="text-gray-500 font-inter text-xs italic">
                          +{product.features.length - 3} more features
                        </li>
                      )}
                    </ul>
                  </div>
                )}

                {/* Meta Info */}
                <div className="border-t border-gray-700 pt-4 mb-4">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-gray-500">Source:</p>
                      <p className="text-gray-300 font-semibold">{product.source}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Discovered:</p>
                      <p className="text-gray-300 font-semibold">
                        {new Date(product.discoveredAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  {product.sourceUrl && (
                    <a
                      href={product.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1 mt-2"
                    >
                      <ExternalLink className="w-3 h-3" />
                      View Source
                    </a>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(product)}
                    disabled={processing}
                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:from-green-500 hover:to-emerald-500 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Approve & Add to Store
                  </button>
                  <button
                    onClick={() => handleReject(product)}
                    disabled={processing}
                    className="flex-1 bg-gradient-to-r from-red-600 to-rose-600 text-white py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Coupons Display
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {pendingCoupons.map((coupon) => (
              <div
                key={coupon.id}
                className={`bg-[#1a1a1a] rounded-xl p-6 border-2 ${getConfidenceBg(coupon.confidence)} shadow-lg hover:shadow-xl transition-all duration-300`}
              >
                {/* Coupon Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Tag className="w-6 h-6 text-purple-400" />
                      <h3 className="font-orbitron text-2xl text-white">{coupon.code}</h3>
                    </div>
                    <p className="text-gray-300 font-inter text-sm">{coupon.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-yellow-400 font-rajdhani text-3xl font-bold">
                      {coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : `$${coupon.discountValue}`}
                    </p>
                    <div className={`flex items-center gap-1 mt-1 ${getConfidenceColor(coupon.confidence)}`}>
                      <Star className="w-4 h-4 fill-current" />
                      <span className="text-sm font-semibold">{coupon.confidence}%</span>
                    </div>
                  </div>
                </div>

                {/* Coupon Details */}
                <div className="bg-[#0a0a0a] rounded-lg p-4 mb-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500">Type:</p>
                      <p className="text-cyan-400 font-semibold capitalize">{coupon.discountType}</p>
                    </div>
                    {coupon.minPurchase && (
                      <div>
                        <p className="text-gray-500">Min Purchase:</p>
                        <p className="text-green-400 font-semibold">${coupon.minPurchase}</p>
                      </div>
                    )}
                    {coupon.maxDiscount && (
                      <div>
                        <p className="text-gray-500">Max Discount:</p>
                        <p className="text-orange-400 font-semibold">${coupon.maxDiscount}</p>
                      </div>
                    )}
                    {coupon.usageLimit && (
                      <div>
                        <p className="text-gray-500">Usage Limit:</p>
                        <p className="text-blue-400 font-semibold">{coupon.usageLimit} uses</p>
                      </div>
                    )}
                  </div>

                  {coupon.applicableCategories && coupon.applicableCategories.length > 0 && (
                    <div className="mt-3">
                      <p className="text-gray-500 text-xs mb-1">Applicable to:</p>
                      <div className="flex flex-wrap gap-1">
                        {coupon.applicableCategories.map((cat, i) => (
                          <span key={i} className="bg-purple-900/30 text-purple-300 px-2 py-1 rounded text-xs border border-purple-500/30">
                            {cat}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {coupon.applicableBrands && coupon.applicableBrands.length > 0 && (
                    <div className="mt-3">
                      <p className="text-gray-500 text-xs mb-1">Brands:</p>
                      <div className="flex flex-wrap gap-1">
                        {coupon.applicableBrands.map((brand, i) => (
                          <span key={i} className="bg-cyan-900/30 text-cyan-300 px-2 py-1 rounded text-xs border border-cyan-500/30">
                            {brand}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Coupon Type Badge */}
                {coupon.couponType && (
                  <div className="mb-3">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${
                      coupon.couponType === 'calendar' ? 'bg-blue-900/30 text-blue-300 border-blue-500/30' :
                      coupon.couponType === 'brand' ? 'bg-purple-900/30 text-purple-300 border-purple-500/30' :
                      coupon.couponType === 'spending-threshold' ? 'bg-green-900/30 text-green-300 border-green-500/30' :
                      coupon.couponType === 'festive' ? 'bg-pink-900/30 text-pink-300 border-pink-500/30' :
                      coupon.couponType === 'new-customer' ? 'bg-cyan-900/30 text-cyan-300 border-cyan-500/30' :
                      'bg-orange-900/30 text-orange-300 border-orange-500/30'
                    }`}>
                      {coupon.couponType === 'calendar' && '📅 '}
                      {coupon.couponType === 'brand' && '🏷️ '}
                      {coupon.couponType === 'spending-threshold' && '💰 '}
                      {coupon.couponType === 'festive' && '🎉 '}
                      {coupon.couponType === 'new-customer' && '🆕 '}
                      {coupon.couponType === 'category' && '📦 '}
                      {coupon.couponType.replace('-', ' ').toUpperCase()}
                    </span>
                    {coupon.activeDays && coupon.activeDays.length > 0 && (
                      <span className="ml-2 text-cyan-400 text-xs">
                        Active: {coupon.activeDays.join(', ')}
                      </span>
                    )}
                  </div>
                )}

                {/* AI Reasoning */}
                <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-3 mb-3">
                  <p className="text-purple-300 font-inter text-xs">
                    <span className="font-semibold">🤖 AI Reasoning:</span> {coupon.reason}
                  </p>
                </div>

                {/* Profit Margin Analysis */}
                {coupon.profitMargin && (
                  <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-3 mb-4">
                    <p className="text-green-300 font-inter text-xs">
                      <span className="font-semibold">💵 Profit Analysis:</span> {coupon.profitMargin}
                    </p>
                  </div>
                )}

                {/* Meta Info */}
                <div className="border-t border-gray-700 pt-3 mb-4 text-xs text-gray-400">
                  <p>Expires: {new Date(coupon.expiryDate).toLocaleDateString()}</p>
                  <p>Suggested: {new Date(coupon.discoveredAt).toLocaleDateString()}</p>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApproveCoupon(coupon)}
                    disabled={processing}
                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:from-green-500 hover:to-emerald-500 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Approve & Activate
                  </button>
                  <button
                    onClick={() => handleRejectCoupon(coupon)}
                    disabled={processing}
                    className="flex-1 bg-gradient-to-r from-red-600 to-rose-600 text-white py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Admin Notes Section (shown when reviewing) */}
        {selectedProduct && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-[#1a1a1a] rounded-xl p-6 max-w-md w-full border border-purple-600">
              <h3 className="font-orbitron text-xl text-white mb-4">Add Admin Notes (Optional)</h3>
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="w-full bg-[#333] text-white rounded-lg p-3 font-inter mb-4 min-h-[100px]"
                placeholder="Enter any notes or modifications needed..."
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="flex-1 bg-gray-600 text-white py-2 rounded-lg font-rajdhani font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleApprove(selectedProduct)}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg font-rajdhani font-semibold"
                >
                  Confirm Approval
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
