import { useState, useEffect } from 'react';
import { X, ShoppingCart, Trash2, ShoppingBag } from 'lucide-react';

interface CartItem {
  name: string;
  price: number;
}

interface CartProps {
  onClose: () => void;
  onCheckout: () => void;
}

export function Cart({ onClose, onCheckout }: CartProps) {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    loadCart();
  }, []);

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

  const removeFromCart = (index: number) => {
    const updatedCart = [...cart];
    updatedCart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(updatedCart));
    setCart(updatedCart);
    
    // Trigger cart update event
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const clearCart = () => {
    localStorage.removeItem('cart');
    setCart([]);
    
    // Trigger cart update event
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const calculateTotal = () => {
    return cart.reduce((total, item) => total + (Number(item.price) || 0), 0).toFixed(2);
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert('Your cart is empty!');
      return;
    }
    onClose();
    onCheckout();
  };

  return (
    <div 
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="bg-[#1a1a1a] rounded-xl shadow-[0_0_20px_rgba(255,0,0,0.6)] w-full max-w-2xl my-8 relative border-2 border-red-600/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 text-white hover:text-red-600 transition-all z-10 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 rounded-full p-3 shadow-lg hover:shadow-[0_0_20px_rgba(255,0,0,0.8)] hover:scale-110 border-2 border-white"
        >
          <X size={24} />
        </button>

        {/* Header */}
        <div className="text-center pt-8 pb-6 px-6 border-b border-red-600/30 bg-gradient-to-r from-red-900/20 to-transparent">
          <div className="flex justify-center mb-4">
            <ShoppingCart className="w-16 h-16 text-red-600" />
          </div>
          <h2 className="font-orbitron text-3xl md:text-4xl text-white mb-2">Shopping Cart</h2>
          <p className="text-gray-400 font-inter text-sm">
            {cart.length} {cart.length === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>

        {/* Cart Items */}
        <div className="px-6 py-6">
          {cart.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="w-20 h-20 text-gray-600 mx-auto mb-4" />
              <h3 className="font-rajdhani text-2xl text-gray-400 mb-2">Your cart is empty</h3>
              <p className="text-gray-500 font-inter mb-6">
                Add some gaming gear to get started!
              </p>
              <button
                onClick={onClose}
                className="bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg hover:shadow-lg hover:shadow-red-600/50 transition-all hover:scale-105"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2 mb-6 max-h-80 overflow-y-auto custom-scrollbar pr-2">
                {cart.map((item, index) => {
                  const price = Number(item.price) || 0;
                  return (
                    <div
                      key={index}
                      className="flex justify-between items-center p-4 border-2 border-red-600/30 hover:border-cyan-400/50 hover:bg-[#252525] transition-all rounded-lg group"
                    >
                      <div className="flex-1">
                        <span className="text-white font-rajdhani font-semibold text-lg block">
                          {item.name}
                        </span>
                        <span className="text-cyan-400 font-rajdhani text-xl font-bold">
                          ${price.toFixed(2)}
                        </span>
                      </div>
                      <button
                        onClick={() => removeFromCart(index)}
                        className="text-red-600 hover:text-red-400 transition-all hover:scale-110 p-2 rounded-lg hover:bg-red-600/10"
                        title="Remove from cart"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Total */}
              <div className="border-t-2 border-red-600/50 pt-6 mb-6">
                <div className="flex justify-between items-center bg-gradient-to-r from-red-900/20 to-cyan-900/20 p-4 rounded-lg border border-cyan-400/30">
                  <span className="text-white text-2xl font-rajdhani font-semibold">
                    Total Amount:
                  </span>
                  <span className="text-cyan-400 text-3xl font-rajdhani font-bold">
                    ${calculateTotal()}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={clearCart}
                  className="flex-1 bg-gray-700 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:bg-gray-600 border border-gray-600"
                >
                  Clear Cart
                </button>
                <button
                  onClick={handleCheckout}
                  className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:from-cyan-400 hover:to-blue-500 hover:shadow-[0_0_20px_rgba(0,255,255,0.5)] flex items-center justify-center gap-2 border border-red-600"
                >
                  <ShoppingCart size={20} />
                  Proceed to Checkout
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #00ffff #1a1a1a;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #00ffff, #ff0000);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #00ffff, #00ffff);
        }
      `}</style>
    </div>
  );
}
