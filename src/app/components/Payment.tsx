import { useState, useEffect } from 'react';
import { toast } from 'sonner@2.0.3';
import { Package, MapPin, Phone, CreditCard } from 'lucide-react';
import { calculateDeliveryDate, formatDeliveryDate } from '../utils/deliveryDate';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';

async function createOrder(payload: {
  order_number: string;
  user_id: string | null;
  status: string;
  payment_method: string;
  total_amount: number;
  discount_amount: number;
  final_amount: number;
  shipping_address: object;
  order_date: string;
  estimated_delivery: string;
}): Promise<string> {
  const { data, error } = await supabase
    .from('orders')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(`Failed to create order: ${error.message}`);
  return data.id as string;
}

async function createOrderItems(items: Array<{
  order_id: string;
  product_id?: string;
  product_name: string;
  price: number;
  quantity: number;
}>): Promise<void> {
  const { error } = await supabase.from('order_items').insert(items);
  if (error) throw new Error(`Failed to create order items: ${error.message}`);
}

async function deductStock(cartItems: Array<{ id?: string; quantity?: number; name?: string }>): Promise<void> {
  for (const item of cartItems) {
    if (!item.id) continue;

    try {
      // Fetch current stock
      const { data: rows, error: fetchError } = await supabase
        .from('products')
        .select('id, name, stock')
        .eq('id', item.id);

      if (fetchError) {
        console.error('Stock fetch error', fetchError);
        continue;
      }

      if (!rows || rows.length === 0) {
        console.error('Product not found for stock deduction:', item.id);
        continue;
      }

      const currentStock = rows[0].stock ?? 0;
      const newStock = Math.max(0, currentStock - (item.quantity || 1));

      // Update stock
      const { error: updateError } = await supabase
        .from('products')
        .update({ stock: newStock })
        .eq('id', item.id);

      if (updateError) {
        console.error('Stock update error', updateError);
      }
    } catch (err) {
      console.error('Stock deduction error', err);
    }
  }
}

interface PaymentProps {
  onComplete: () => void;
  onBack: () => void;
}

interface ShippingDetails {
  name: string;
  country: string;
  state: string;
  district: string;
  address: string;
  houseNumber: string;
  landmark: string;
  pincode: string;
  mobile: string;
}

interface CartItem {
  name: string;
  price: number;
}

interface Coupon {
  code: string;
  discount: number;
  type: 'percentage' | 'fixed';
  active: boolean;
}

export function Payment({ onComplete, onBack }: PaymentProps) {
  const { user } = useAuth();
  const [paymentMethod, setPaymentMethod] = useState('');
  const [onlineMethod, setOnlineMethod] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiration, setCardExpiration] = useState('');
  const [cardCVV, setCardCVV] = useState('');
  const [upiId, setUpiId] = useState('');
  const [paypalEmail, setPaypalEmail] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [shippingDetails, setShippingDetails] = useState<ShippingDetails | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [finalTotal, setFinalTotal] = useState(0);
  const [showOnlineOverview, setShowOnlineOverview] = useState(false);

  useEffect(() => {
    const details = localStorage.getItem('shippingDetails');
    if (details) {
      setShippingDetails(JSON.parse(details));
    }

    // Load cart items
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      setCartItems(cart);
      
      // Calculate total
      const total = cart.reduce((sum: number, item: CartItem) => sum + item.price, 0);
      setCartTotal(total);
      
      // Load applied coupon from checkout
      const savedCoupon = localStorage.getItem('appliedCoupon');
      if (savedCoupon) {
        const coupon = JSON.parse(savedCoupon);
        setAppliedCoupon(coupon);
        
        // Calculate discounted total
        let discount = 0;
        if (coupon.type === 'percentage') {
          discount = (total * coupon.discount) / 100;
        } else {
          discount = coupon.discount;
        }
        setFinalTotal(Math.max(0, total - discount));
      } else {
        setFinalTotal(total);
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  }, []);

  const handlePaymentMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPaymentMethod(e.target.value);
    setOnlineMethod('');
  };

  const handleOnlineMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setOnlineMethod(e.target.value);
  };

  const validateForm = (): { valid: boolean; paymentMethodDisplay: string } => {
    let valid = true;
    let paymentMethodDisplay = '';

    if (paymentMethod === 'cod') {
      // COD doesn't need mobile validation - already have it from shipping
      paymentMethodDisplay = 'Cash on Delivery';
    } else if (paymentMethod === 'online') {
      if (!onlineMethod) {
        toast.error('Please select an online payment method.');
        valid = false;
      }

      if (onlineMethod === 'credit' || onlineMethod === 'debit') {
        if (!cardNumber.trim()) {
          toast.error('Card number is required.');
          valid = false;
        }
        if (!cardExpiration.trim()) {
          toast.error('Expiration date is required.');
          valid = false;
        }
        if (!cardCVV.trim()) {
          toast.error('PIN Number is required.');
          valid = false;
        }
        if (valid) {
          paymentMethodDisplay = onlineMethod === 'credit' ? 'Credit Card' : 'Debit Card';
        }
      } else if (onlineMethod === 'paypal') {
        if (!paypalEmail.trim()) {
          toast.error('PayPal email is required.');
          valid = false;
        } else {
          paymentMethodDisplay = 'PayPal';
        }
      } else if (onlineMethod === 'upi') {
        if (!upiId.trim()) {
          toast.error('UPI ID is required.');
          valid = false;
        } else {
          paymentMethodDisplay = 'UPI Payment';
        }
      }
    } else {
      toast.error('Please select a payment method.');
      valid = false;
    }

    return { valid, paymentMethodDisplay };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { valid, paymentMethodDisplay } = validateForm();
    if (!valid) return;

    const newOrderNumber = Math.floor(100000 + Math.random() * 900000).toString();
    const orderDate = new Date();
    const deliveryDate = calculateDeliveryDate(orderDate);
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');

    const discountAmount = appliedCoupon
      ? (appliedCoupon.type === 'percentage'
          ? (cartTotal * appliedCoupon.discount) / 100
          : appliedCoupon.discount)
      : 0;

    // user_id from the live Supabase session; null for guest checkout.
    const orderPayload = {
      order_number: newOrderNumber,
      user_id: user?.id ?? null,
      status: 'confirmed',
      payment_method: paymentMethodDisplay,
      total_amount: cartTotal,
      discount_amount: discountAmount,
      final_amount: finalTotal,
      shipping_address: shippingDetails ?? {},
      order_date: orderDate.toISOString(),
      estimated_delivery: deliveryDate.toISOString(),
    };
    console.log('ORDER PAYLOAD', orderPayload);

    try {
      // 1. Insert order row
      const orderId = await createOrder(orderPayload);

      // 2. Insert order_items rows
      const orderItems = cart.map((item: any) => ({
        order_id: orderId,
        product_id: item.id ?? undefined,
        product_name: item.name,
        price: item.price,
        quantity: item.quantity || 1,
      }));
      await createOrderItems(orderItems);

      // 3. Deduct stock (fire-and-forget — non-blocking)
      deductStock(cart).catch(err => console.error('Stock deduction failed:', err));

      // 4. Clear transient state only after successful persistence
      localStorage.removeItem('cart');
      localStorage.removeItem('appliedCoupon');
      localStorage.removeItem('shippingDetails');
      window.dispatchEvent(new Event('cartUpdated'));

      setOrderNumber(newOrderNumber);
      setShowSuccess(true);
    } catch (error: any) {
      console.error('Order creation failed:', error);
      toast.error(`Failed to place order: ${error.message}`, { duration: 6000 });
    }
  };

  const handleContinueShopping = () => {
    localStorage.removeItem('shippingDetails');
    onComplete();
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center py-4 sm:py-8 px-3 sm:px-4">
        <div className="w-full max-w-2xl bg-green-900/30 rounded-xl sm:rounded-2xl shadow-[0_0_15px_rgba(0,255,0,0.7)] p-4 sm:p-6 lg:p-8 border border-green-500 animate-[fadeIn_1s_ease-in-out]">
          <h3 className="text-center font-orbitron text-2xl sm:text-3xl text-white mb-3 sm:mb-4">Order Successful!</h3>
          <p className="text-center font-rajdhani text-lg sm:text-xl text-gray-200 mb-4 sm:mb-6">
            Thank you for your purchase! Your order is now being processed.
          </p>
          
          <div className="bg-[#222] rounded-lg p-4 sm:p-6 space-y-2 sm:space-y-3 mb-4 sm:mb-6">
            <div className="flex justify-between font-inter text-sm sm:text-base">
              <span className="text-gray-300">Order Number:</span>
              <span className="text-cyan-400 font-semibold">{orderNumber}</span>
            </div>
            <div className="flex justify-between font-inter text-sm sm:text-base">
              <span className="text-gray-300">Estimated Delivery:</span>
              <span className="text-white">{formatDeliveryDate(calculateDeliveryDate())}</span>
            </div>
            <div className="flex justify-between font-inter text-sm sm:text-base">
              <span className="text-gray-300">Payment Method:</span>
              <span className="text-white">
                {paymentMethod === 'cod' ? 'Cash on Delivery' : 
                 onlineMethod === 'credit' ? 'Credit Card' :
                 onlineMethod === 'debit' ? 'Debit Card' :
                 onlineMethod === 'paypal' ? 'PayPal' :
                 onlineMethod === 'upi' ? 'UPI Payment' : ''}
              </span>
            </div>
            {shippingDetails && (
              <>
                <div className="flex justify-between font-inter text-sm sm:text-base">
                  <span className="text-gray-300">Mobile Number:</span>
                  <span className="text-white">{shippingDetails.mobile}</span>
                </div>
                <div className="border-t border-gray-600 pt-2 sm:pt-3 mt-2 sm:mt-3">
                  <p className="text-gray-300 font-inter text-sm sm:text-base mb-2">Shipping Address:</p>
                  <p className="text-white font-inter text-xs sm:text-sm leading-relaxed">
                    {shippingDetails.name}, {shippingDetails.houseNumber && `${shippingDetails.houseNumber}, `}
                    {shippingDetails.address}, 
                    {shippingDetails.landmark && ` ${shippingDetails.landmark}, `}
                    {shippingDetails.district}, {shippingDetails.state}, {shippingDetails.country} - {shippingDetails.pincode}
                  </p>
                </div>
              </>
            )}
          </div>

          <button
            onClick={handleContinueShopping}
            className="w-full bg-gradient-to-r from-red-600 to-orange-500 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-rajdhani font-semibold text-base sm:text-lg tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black active:scale-95 sm:hover:scale-105"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center py-4 sm:py-8 px-3 sm:px-4">
      <div className="w-full max-w-4xl bg-[#1a1a1a] rounded-xl sm:rounded-2xl shadow-[0_0_15px_rgba(255,0,0,0.7)] p-4 sm:p-6 lg:p-8">
        <h2 className="text-center mb-4 sm:mb-6 font-orbitron text-2xl sm:text-3xl text-white">Payment Options</h2>
        
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          {/* Payment Method Selection */}
          <div>
            <label className="block mb-2 font-rajdhani text-base sm:text-lg text-white">Select Payment Method</label>
            <select
              value={paymentMethod}
              onChange={handlePaymentMethodChange}
              className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
              required
            >
              <option value="">Choose Payment Method</option>
              <option value="cod">Cash on Delivery</option>
              <option value="online">Online Payment</option>
            </select>
          </div>

          {/* COD Order Overview */}
          {paymentMethod === 'cod' && (
            <div className="animate-[fadeIn_0.3s_ease-in-out] space-y-3 sm:space-y-4">
              {/* Order Summary */}
              <div className="bg-[#222] rounded-lg sm:rounded-xl p-4 sm:p-5 border border-cyan-400">
                <h3 className="font-rajdhani text-lg sm:text-xl text-cyan-400 mb-3 sm:mb-4 flex items-center gap-2">
                  <Package className="w-4 h-4 sm:w-5 sm:h-5" />
                  Order Summary
                </h3>
                
                <div className="space-y-2 mb-3 sm:mb-4 max-h-48 overflow-y-auto">
                  {cartItems.map((item, index) => (
                    <div key={index} className="flex justify-between font-inter text-xs sm:text-sm">
                      <span className="text-gray-300 truncate pr-2">{item.name}</span>
                      <span className="text-white whitespace-nowrap">${item.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                
                <div className="border-t border-gray-600 pt-2 sm:pt-3 mt-2 sm:mt-3">
                  <div className="flex justify-between font-rajdhani text-base sm:text-lg">
                    <span className="text-white">Total Amount:</span>
                    <span className="text-cyan-400">${cartTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Shipping Details */}
              {shippingDetails && (
                <div className="bg-[#222] rounded-lg sm:rounded-xl p-4 sm:p-5 border border-cyan-400">
                  <h3 className="font-rajdhani text-lg sm:text-xl text-cyan-400 mb-3 sm:mb-4 flex items-center gap-2">
                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5" />
                    Delivery Address
                  </h3>
                  
                  <div className="space-y-2 font-inter text-xs sm:text-sm">
                    <div className="flex items-start gap-2">
                      <span className="text-gray-400">Name:</span>
                      <span className="text-white">{shippingDetails.name}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Phone className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 mt-0.5" />
                      <span className="text-white">{shippingDetails.mobile}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span className="text-white leading-relaxed">
                        {shippingDetails.houseNumber && `${shippingDetails.houseNumber}, `}
                        {shippingDetails.address}, 
                        {shippingDetails.landmark && ` ${shippingDetails.landmark}, `}
                        {shippingDetails.district}, {shippingDetails.state}, {shippingDetails.country} - {shippingDetails.pincode}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Info */}
              <div className="bg-gradient-to-r from-green-900/30 to-cyan-900/30 rounded-lg sm:rounded-xl p-4 sm:p-5 border border-green-400">
                <div className="flex items-center gap-2 sm:gap-3 mb-2">
                  <CreditCard className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" />
                  <h3 className="font-rajdhani text-lg sm:text-xl text-green-400">Cash on Delivery</h3>
                </div>
                <p className="text-gray-300 font-inter text-xs sm:text-sm">
                  Pay ${cartTotal.toFixed(2)} in cash when your order is delivered to your doorstep.
                </p>
              </div>
            </div>
          )}

          {/* Online Payment Methods */}
          {paymentMethod === 'online' && (
            <div className="animate-[fadeIn_0.3s_ease-in-out]">
              <label className="block mb-2 font-rajdhani text-base sm:text-lg text-white">Select Online Payment Mode</label>
              <select
                value={onlineMethod}
                onChange={handleOnlineMethodChange}
                className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                required
              >
                <option value="">Choose Payment Mode</option>
                <option value="credit">Credit Card</option>
                <option value="debit">Debit Card</option>
                <option value="paypal">PayPal</option>
                <option value="upi">UPI</option>
              </select>
            </div>
          )}

          {/* Card Details */}
          {(onlineMethod === 'credit' || onlineMethod === 'debit') && (
            <div className="space-y-3 sm:space-y-4 animate-[fadeIn_0.3s_ease-in-out]">
              <div>
                <label className="block mb-2 font-rajdhani text-base sm:text-lg text-white">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\\D/g, '').slice(0, 16))}
                  className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  placeholder="Enter your card number"
                  maxLength={16}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block mb-2 font-rajdhani text-base sm:text-lg text-white">Expiry</label>
                  <input
                    type="text"
                    value={cardExpiration}
                    onChange={(e) => {
                      let value = e.target.value.replace(/\\D/g, '');
                      if (value.length >= 2) {
                        value = value.slice(0, 2) + '/' + value.slice(2, 4);
                      }
                      setCardExpiration(value.slice(0, 5));
                    }}
                    className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="MM/YY"
                    maxLength={5}
                    required
                  />
                </div>

                <div>
                  <label className="block mb-2 font-rajdhani text-base sm:text-lg text-white">PIN</label>
                  <input
                    type="password"
                    value={cardCVV}
                    onChange={(e) => setCardCVV(e.target.value.replace(/\\D/g, '').slice(0, 4))}
                    className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="PIN"
                    maxLength={4}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* UPI Details */}
          {onlineMethod === 'upi' && (
            <div className="animate-[fadeIn_0.3s_ease-in-out]">
              <label className="block mb-2 font-rajdhani text-base sm:text-lg text-white">Enter UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                placeholder="example@upi"
                required
              />
            </div>
          )}

          {/* PayPal Details */}
          {onlineMethod === 'paypal' && (
            <div className="animate-[fadeIn_0.3s_ease-in-out]">
              <label className="block mb-2 font-rajdhani text-base sm:text-lg text-white">Enter PayPal Email</label>
              <input
                type="email"
                value={paypalEmail}
                onChange={(e) => setPaypalEmail(e.target.value)}
                className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                placeholder="your-email@example.com"
                required
              />
            </div>
          )}

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="w-full sm:flex-1 bg-gray-600 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-rajdhani font-semibold text-base sm:text-lg tracking-wide transition-all duration-300 hover:bg-gray-700 active:scale-95 sm:hover:scale-105"
            >
              Back
            </button>
            <button
              type="submit"
              className="w-full sm:flex-1 bg-red-600 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-rajdhani font-semibold text-base sm:text-lg tracking-wide transition-all duration-300 hover:bg-cyan-400 hover:text-black hover:shadow-[0_0_10px_rgba(0,255,255,0.7)] active:scale-95 sm:hover:scale-105"
            >
              {paymentMethod === 'cod' ? 'Confirm Order' : 'Proceed'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}