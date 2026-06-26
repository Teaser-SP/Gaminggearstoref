import { useState, useEffect } from 'react';
import { X, ShoppingCart, Trash2, ShoppingBag, Tag, Sparkles, TrendingDown, Gift, Zap } from 'lucide-react';
import { validateCoupon, getSuggestedCoupons, type Coupon } from '../utils/coupon-api';
import { toast } from 'sonner@2.0.3';

interface CartItem {
  name: string;
  price: number;
  quantity?: number;
}

interface CartProps {
  onClose: () => void;
  onCheckout: () => void;
  onLoginRequired?: () => void;
}

interface AppliedCoupon {
  code: string;
  discountType: string;
  discountValue: number;
  discountAmount: number;
  description: string;
}

export function Cart({ onClose, onCheckout, onLoginRequired }: CartProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [suggestedCoupons, setSuggestedCoupons] = useState<Coupon[]>([]);
  const [validating, setValidating] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    loadCart();
  }, []);

  useEffect(() => {
    if (cart.length > 0) {
      loadSuggestedCoupons();
    }
  }, [cart]);

  const loadCart = () => {
    try {
      let cartData = JSON.parse(localStorage.getItem('cart') || '[]');
      if (!Array.isArray(cartData)) {
        localStorage.removeItem('cart');
        cartData = [];
      }
      cartData = cartData.filter((item: CartItem) => item && item.price !== undefined);
      setCart(cartData);
    } catch (error) {
      console.error('Error loading cart:', error);
      setCart([]);
    }
  };

  const loadSuggestedCoupons = async () => {
    try {
      setLoadingSuggestions(true);
      const total = calculateSubtotal();
      const coupons = await getSuggestedCoupons(total, cart);
      setSuggestedCoupons(coupons.slice(0, 3)); // Show top 3
    } catch (error) {
      console.error('Error loading suggested coupons:', error);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const removeFromCart = (index: number) => {
    const updatedCart = [...cart];
    updatedCart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(updatedCart));
    setCart(updatedCart);
    setAppliedCoupon(null); // Reset coupon when cart changes
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const clearCart = () => {
    localStorage.removeItem('cart');
    setCart([]);
    setAppliedCoupon(null);
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const calculateSubtotal = () => {
    return cart.reduce((total, item) => total + (Number(item.price) * (item.quantity || 1)), 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    if (appliedCoupon) {
      return Math.max(0, subtotal - appliedCoupon.discountAmount).toFixed(2);
    }
    return subtotal.toFixed(2);
  };

  const handleApplyCoupon = async (code?: string) => {
    const codeToApply = code || couponCode;
    if (!codeToApply.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    try {
      setValidating(true);
      const result = await validateCoupon(codeToApply, calculateSubtotal(), cart);

      if (result.valid && result.coupon) {
        setAppliedCoupon(result.coupon);
        setCouponCode('');
        toast.success(`Coupon applied! You saved $${result.coupon.discountAmount.toFixed(2)}`, {
          style: { background: '#00ff00', color: '#000', fontWeight: 'bold' },
        });
      } else {
        toast.error(result.message || 'Invalid coupon code', {
          style: { background: '#ff0000', color: '#fff', fontWeight: 'bold' },
        });
      }
    } catch (error) {
      console.error('Error applying coupon:', error);
      toast.error('Failed to apply coupon');
    } finally {
      setValidating(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    toast.info('Coupon removed');
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast.error('Your cart is empty!');
      return;
    }

    // Check if user is logged in
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

    if (!isLoggedIn) {
      toast.error('Please login to complete your purchase', {
        style: { background: '#ff0000', color: '#fff', fontWeight: 'bold' },
        duration: 3000,
      });
      onClose();
      if (onLoginRequired) {
        onLoginRequired();
      }
      return;
    }

    // Store applied coupon for checkout
    if (appliedCoupon) {
      localStorage.setItem('appliedCoupon', JSON.stringify(appliedCoupon));
    } else {
      localStorage.removeItem('appliedCoupon');
    }
    onClose();
    onCheckout();
  };

  const subtotal = calculateSubtotal();
  const total = parseFloat(calculateTotal());
  const savings = appliedCoupon ? appliedCoupon.discountAmount : 0;

  return (
    <div
      className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[90] p-2 sm:p-4 overflow-y-auto pt-20"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-br from-gray-900/95 via-purple-900/20 to-gray-900/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-[0_0_60px_rgba(168,85,247,0.4)] w-full max-w-3xl my-4 sm:my-8 relative border border-purple-500/30 sm:border-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden rounded-2xl sm:rounded-3xl pointer-events-none">
          <div className="absolute top-0 left-0 w-64 sm:w-96 h-64 sm:h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-0 w-64 sm:w-96 h-64 sm:h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 text-white hover:text-purple-400 transition-all z-[100] bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 rounded-full p-2.5 sm:p-3 shadow-[0_0_20px_rgba(168,85,247,0.6)] hover:shadow-[0_0_30px_rgba(168,85,247,0.8)] hover:scale-110 border-2 border-white/30"
          aria-label="Close Cart"
        >
          <X size={22} className="sm:w-6 sm:h-6" />
        </button>

        {/* Header */}
        <div className="relative text-center pt-12 sm:pt-10 pb-4 sm:pb-6 px-4 sm:px-6 border-b border-purple-500/30">
          <div className="flex justify-center mb-3 sm:mb-4">
            <div className="relative">
              <ShoppingCart className="w-12 h-12 sm:w-16 sm:h-16 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400" style={{filter: 'drop-shadow(0 0 20px rgba(168, 85, 247, 0.6))'}} />
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-400 absolute -top-1 sm:-top-2 -right-1 sm:-right-2 animate-pulse" />
            </div>
          </div>
          <h2 className="font-orbitron text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 mb-2">
            Your Cart
          </h2>
          <p className="text-gray-400 font-inter text-xs sm:text-sm">
            {cart.length} {cart.length === 1 ? 'item' : 'items'} • Ready to checkout
          </p>
        </div>

        {/* Cart Items */}
        <div className="relative px-3 sm:px-4 md:px-6 py-4 sm:py-6">
          {cart.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="w-24 h-24 text-gray-600 mx-auto mb-6 opacity-50" />
              <h3 className="font-rajdhani text-3xl text-gray-400 mb-3">Your cart is empty</h3>
              <p className="text-gray-500 font-inter mb-8 max-w-md mx-auto">
                Start adding some epic gaming gear to level up your setup!
              </p>
              <button
                onClick={onClose}
                className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-xl font-rajdhani font-semibold text-lg hover:from-purple-500 hover:to-pink-500 shadow-[0_0_20px_rgba(168,85,247,0.5)] hover:shadow-[0_0_30px_rgba(168,85,247,0.7)] transition-all hover:scale-105"
              >
                <Zap className="w-5 h-5 inline mr-2" />
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              {/* Cart Items List */}
              <div className="space-y-3 mb-6 max-h-80 overflow-y-auto custom-scrollbar pr-2">
                {cart.map((item, index) => {
                  const price = Number(item.price) || 0;
                  const quantity = item.quantity || 1;
                  return (
                    <div
                      key={index}
                      className="flex justify-between items-center p-4 bg-gradient-to-r from-gray-800/50 to-gray-800/30 backdrop-blur-sm border border-purple-500/20 hover:border-purple-500/50 hover:bg-gray-800/60 transition-all rounded-xl group"
                    >
                      <div className="flex-1">
                        <span className="text-white font-rajdhani font-semibold text-lg block group-hover:text-purple-300 transition-colors">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 font-rajdhani text-xl font-bold">
                            ${price.toFixed(2)}
                          </span>
                          {quantity > 1 && (
                            <span className="text-gray-400 text-sm font-inter">× {quantity}</span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => removeFromCart(index)}
                        className="text-red-500 hover:text-red-400 transition-all hover:scale-110 p-3 rounded-xl hover:bg-red-500/10 group-hover:shadow-[0_0_10px_rgba(239,68,68,0.3)]"
                        title="Remove from cart"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Suggested Coupons */}
              {suggestedCoupons.length > 0 && !appliedCoupon && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Gift className="w-5 h-5 text-yellow-400" />
                    <h3 className="font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400 font-semibold">
                      Available Deals
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {suggestedCoupons.map((coupon) => {
                      const discount = coupon.discountType === 'percentage'
                        ? Math.min((subtotal * coupon.discountValue) / 100, coupon.maxDiscount || Infinity)
                        : coupon.discountValue;

                      return (
                        <button
                          key={coupon.id}
                          onClick={() => handleApplyCoupon(coupon.code)}
                          disabled={validating}
                          className="flex items-center justify-between p-3 bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-500/30 rounded-xl hover:border-yellow-500/60 hover:from-yellow-900/30 hover:to-orange-900/30 transition-all group disabled:opacity-50"
                        >
                          <div className="flex items-center gap-3">
                            <Tag className="w-5 h-5 text-yellow-400" />
                            <div className="text-left">
                              <div className="font-rajdhani font-bold text-yellow-400 group-hover:text-yellow-300 text-sm">
                                {coupon.code}
                              </div>
                              <div className="text-xs text-gray-400 font-inter">
                                {coupon.description}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-green-400 font-rajdhani font-bold text-lg">
                              ${discount.toFixed(2)} OFF
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Coupon Input */}
              {!appliedCoupon && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Tag className="w-5 h-5 text-purple-400" />
                    <label className="font-rajdhani text-sm text-gray-400">Have a Coupon Code?</label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      onKeyPress={(e) => e.key === 'Enter' && handleApplyCoupon()}
                      placeholder="Enter code..."
                      disabled={validating}
                      className="flex-1 bg-gray-800/50 border border-purple-500/30 text-white rounded-xl px-4 py-3 font-rajdhani focus:outline-none focus:border-purple-500 transition-all uppercase disabled:opacity-50"
                    />
                    <button
                      onClick={() => handleApplyCoupon()}
                      disabled={validating || !couponCode.trim()}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-rajdhani font-semibold hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(168,85,247,0.3)]"
                    >
                      {validating ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                </div>
              )}

              {/* Applied Coupon */}
              {appliedCoupon && (
                <div className="mb-6 p-4 bg-gradient-to-r from-green-900/30 to-emerald-900/30 border-2 border-green-500/50 rounded-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-2xl"></div>
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-green-500/20 p-3 rounded-xl">
                        <TrendingDown className="w-6 h-6 text-green-400" />
                      </div>
                      <div>
                        <div className="font-rajdhani font-bold text-green-400 text-lg">
                          {appliedCoupon.code}
                        </div>
                        <div className="text-sm text-gray-400 font-inter">
                          {appliedCoupon.description}
                        </div>
                        <div className="text-green-300 font-rajdhani font-semibold text-sm mt-1">
                          You're saving ${appliedCoupon.discountAmount.toFixed(2)}!
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={handleRemoveCoupon}
                      className="text-red-400 hover:text-red-300 transition-all p-2 rounded-lg hover:bg-red-500/10"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>
              )}

              {/* Totals */}
              <div className="border-t-2 border-purple-500/30 pt-6 mb-6 space-y-3">
                <div className="flex justify-between items-center text-gray-400 font-inter">
                  <span>Subtotal:</span>
                  <span className="font-rajdhani text-xl">${subtotal.toFixed(2)}</span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between items-center text-green-400 font-inter">
                    <span className="flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      Discount:
                    </span>
                    <span className="font-rajdhani text-xl">-${savings.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center bg-gradient-to-r from-purple-900/30 to-pink-900/30 p-4 rounded-xl border-2 border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                  <span className="text-white text-2xl font-rajdhani font-semibold">
                    Total:
                  </span>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400 text-4xl font-rajdhani font-bold">
                    ${total.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={clearCart}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-4 rounded-xl font-rajdhani font-semibold text-lg transition-all"
                >
                  Clear Cart
                </button>
                <button
                  onClick={handleCheckout}
                  className="flex-1 bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-600 text-white py-4 rounded-xl font-rajdhani font-semibold text-lg hover:from-purple-500 hover:via-pink-500 hover:to-cyan-500 shadow-[0_0_30px_rgba(168,85,247,0.5)] hover:shadow-[0_0_40px_rgba(168,85,247,0.7)] transition-all hover:scale-105 relative overflow-hidden group"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <ShoppingCart className="w-5 h-5" />
                    Proceed to Checkout
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 via-purple-600 to-pink-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}