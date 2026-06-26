import { useState, useEffect } from 'react';
import { Package, Calendar, DollarSign, ArrowLeft, MapPin, CreditCard } from 'lucide-react';
import { formatDeliveryDate } from '../utils/deliveryDate';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';

interface MyOrdersProps {
  onBack: () => void;
}

interface OrderItem {
  id?: string;
  name: string;
  price: number;
  quantity?: number;
}

interface Order {
  orderNumber: string;
  orderDate: string;
  estimatedDelivery: string;
  status: string;
  items: OrderItem[];
  shippingDetails: any;
  paymentMethod: string;
  totalAmount: number;
  discountAmount?: number;
  finalAmount: number;
}

export function MyOrders({ onBack }: MyOrdersProps) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, [user]);

  const loadOrders = async () => {
    setLoading(true);

    // No authenticated user — show empty state without querying Supabase
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          order_date,
          estimated_delivery,
          status,
          payment_method,
          total_amount,
          discount_amount,
          final_amount,
          shipping_address,
          order_items (
            id,
            product_name,
            price,
            quantity
          )
        `)
        .eq('user_id', user.id)
        .order('order_date', { ascending: false });

      if (error) {
        console.error('Error loading orders:', error.message);
        setOrders([]);
        return;
      }

      // Map DB column names → existing Order interface so no JSX changes are needed
      const mapped: Order[] = (data ?? []).map((row: any) => ({
        orderNumber:       row.order_number,
        orderDate:         row.order_date,
        estimatedDelivery: row.estimated_delivery,
        status:            row.status,
        paymentMethod:     row.payment_method,
        totalAmount:       Number(row.total_amount),
        discountAmount:    row.discount_amount != null ? Number(row.discount_amount) : undefined,
        finalAmount:       Number(row.final_amount),
        shippingDetails:   row.shipping_address,   // JSONB — same shape Checkout writes
        items: (row.order_items ?? []).map((item: any) => ({
          id:       item.id,
          name:     item.product_name,
          price:    Number(item.price),
          quantity: item.quantity,
        })),
      }));

      setOrders(mapped);
    } catch (err) {
      console.error('Error loading orders:', err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return 'text-green-400 border-green-400 bg-green-400/10';
      case 'processing':
        return 'text-yellow-400 border-yellow-400 bg-yellow-400/10';
      case 'shipped':
        return 'text-blue-400 border-blue-400 bg-blue-400/10';
      case 'delivered':
        return 'text-cyan-400 border-cyan-400 bg-cyan-400/10';
      case 'cancelled':
        return 'text-red-400 border-red-400 bg-red-400/10';
      default:
        return 'text-gray-400 border-gray-400 bg-gray-400/10';
    }
  };

  const getStatusText = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (selectedOrder) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={() => setSelectedOrder(null)}
              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors font-rajdhani"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Orders
            </button>
          </div>

          {/* Order Details Card */}
          <div className="bg-[#1a1a1a] rounded-2xl shadow-[0_0_20px_rgba(0,255,255,0.3)] p-6 border border-cyan-400/30">
            {/* Order Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
              <div>
                <h2 className="font-orbitron text-2xl text-white mb-2">
                  Order #{selectedOrder.orderNumber}
                </h2>
                <p className="text-gray-400 font-inter text-sm">
                  Placed on {new Date(selectedOrder.orderDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
              <div className={`px-4 py-2 rounded-lg border-2 font-rajdhani font-semibold ${getStatusColor(selectedOrder.status)}`}>
                {getStatusText(selectedOrder.status)}
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-[#222] rounded-xl p-4 mb-6">
              <h3 className="font-rajdhani text-lg text-cyan-400 mb-4 flex items-center gap-2">
                <Package className="w-5 h-5" />
                Order Items
              </h3>
              <div className="space-y-3">
                {selectedOrder.items.map((item, index) => (
                  <div key={index} className="flex justify-between items-center pb-3 border-b border-gray-700 last:border-0 last:pb-0">
                    <div>
                      <p className="text-white font-inter font-medium">{item.name}</p>
                      <p className="text-gray-400 text-sm font-inter">
                        Quantity: {item.quantity || 1}
                      </p>
                    </div>
                    <p className="text-cyan-400 font-rajdhani font-semibold">
                      ${item.price.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Price Summary */}
              <div className="mt-4 pt-4 border-t border-gray-600 space-y-2">
                <div className="flex justify-between text-gray-300 font-inter text-sm">
                  <span>Subtotal:</span>
                  <span>${selectedOrder.totalAmount.toFixed(2)}</span>
                </div>
                {selectedOrder.discountAmount && selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-green-400 font-inter text-sm">
                    <span>Discount:</span>
                    <span>-${selectedOrder.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-white font-rajdhani text-lg font-semibold pt-2 border-t border-gray-600">
                  <span>Total:</span>
                  <span className="text-cyan-400">${selectedOrder.finalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Details */}
            {selectedOrder.shippingDetails && (
              <div className="bg-[#222] rounded-xl p-4 mb-6">
                <h3 className="font-rajdhani text-lg text-cyan-400 mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Shipping Address
                </h3>
                <div className="text-white font-inter text-sm space-y-1">
                  <p className="font-semibold">{selectedOrder.shippingDetails.name}</p>
                  <p className="text-gray-300">
                    {selectedOrder.shippingDetails.houseNumber && `${selectedOrder.shippingDetails.houseNumber}, `}
                    {selectedOrder.shippingDetails.address}
                  </p>
                  {selectedOrder.shippingDetails.landmark && (
                    <p className="text-gray-300">Near {selectedOrder.shippingDetails.landmark}</p>
                  )}
                  <p className="text-gray-300">
                    {selectedOrder.shippingDetails.district}, {selectedOrder.shippingDetails.state}
                  </p>
                  <p className="text-gray-300">
                    {selectedOrder.shippingDetails.country} - {selectedOrder.shippingDetails.pincode}
                  </p>
                  <p className="text-gray-300 mt-2">
                    📞 {selectedOrder.shippingDetails.mobile}
                  </p>
                </div>
              </div>
            )}

            {/* Payment & Delivery Info */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-[#222] rounded-xl p-4">
                <h3 className="font-rajdhani text-lg text-cyan-400 mb-3 flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Payment Method
                </h3>
                <p className="text-white font-inter">{selectedOrder.paymentMethod}</p>
              </div>

              <div className="bg-[#222] rounded-xl p-4">
                <h3 className="font-rajdhani text-lg text-cyan-400 mb-3 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Estimated Delivery
                </h3>
                <p className="text-white font-inter">
                  {formatDeliveryDate(new Date(selectedOrder.estimatedDelivery))}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors font-rajdhani"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
          <h1 className="font-orbitron text-3xl md:text-4xl text-white">My Orders</h1>
          <div className="w-16"></div> {/* Spacer for alignment */}
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-cyan-400 font-rajdhani text-lg animate-pulse">Loading orders…</div>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-[#1a1a1a] rounded-2xl shadow-[0_0_20px_rgba(255,0,0,0.3)] p-12 text-center border border-red-600/30">
            <Package className="w-20 h-20 text-gray-600 mx-auto mb-4" />
            <h2 className="font-rajdhani text-2xl text-gray-400 mb-2">No Orders Yet</h2>
            <p className="text-gray-500 font-inter mb-6">
              You haven't placed any orders yet. Start shopping to see your orders here!
            </p>
            <button
              onClick={onBack}
              className="bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg hover:shadow-lg hover:shadow-red-600/50 transition-all"
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.orderNumber}
                className="bg-[#1a1a1a] rounded-xl shadow-[0_0_15px_rgba(0,255,255,0.2)] p-5 border border-cyan-400/20 hover:border-cyan-400/50 transition-all cursor-pointer"
                onClick={() => setSelectedOrder(order)}
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  {/* Order Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-rajdhani text-xl text-white">
                        Order #{order.orderNumber}
                      </h3>
                      <div className={`px-3 py-1 rounded-lg border font-rajdhani text-sm font-semibold ${getStatusColor(order.status)}`}>
                        {getStatusText(order.status)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-gray-400 font-inter text-sm">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(order.orderDate).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Package className="w-4 h-4" />
                        {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4" />
                        ${order.finalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* View Details Button */}
                  <button
                    className="bg-cyan-400 text-black px-6 py-2 rounded-lg font-rajdhani font-semibold hover:bg-cyan-300 transition-all md:self-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOrder(order);
                    }}
                  >
                    View Details
                  </button>
                </div>

                {/* Quick Preview of Items */}
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <div className="flex flex-wrap gap-2">
                    {order.items.slice(0, 3).map((item, index) => (
                      <span
                        key={index}
                        className="bg-[#222] text-gray-300 px-3 py-1 rounded-full text-sm font-inter"
                      >
                        {item.name}
                        {item.quantity && item.quantity > 1 && ` (×${item.quantity})`}
                      </span>
                    ))}
                    {order.items.length > 3 && (
                      <span className="text-cyan-400 text-sm font-inter self-center">
                        +{order.items.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
