import { useState, useEffect } from 'react';
import { ShoppingCart, Package, Truck, CheckCircle, XCircle, Eye, Filter } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

const SUPABASE_URL = "https://estallwaietqisfobttt.supabase.co/rest/v1";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVzdGFsbHdhaWV0cWlzZm9idHR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTk3NTQsImV4cCI6MjA5MzE5NTc1NH0.h5j1sCAu3UYx9Jf6-R0XmTn5_WbmpwHde_aGLFUq9Lk";

const sbHeaders = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};

interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  payment_method: string | null;
  total_amount: number;
  discount_amount: number;
  final_amount: number;
  shipping_address: Record<string, any>;
  order_date: string;
  estimated_delivery: string | null;
  created_at: string;
  items?: OrderItem[];
}

interface OrderManagementProps {
  onBack: () => void;
}

export function OrderManagement({ onBack }: OrderManagementProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const [ordersRes, itemsRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/orders?select=*&order=created_at.desc`, { headers: sbHeaders }),
        fetch(`${SUPABASE_URL}/order_items?select=*`, { headers: sbHeaders }),
      ]);

      const ordersData: Order[] = ordersRes.ok ? await ordersRes.json() : [];
      const itemsData: OrderItem[] = itemsRes.ok ? await itemsRes.json() : [];

      console.log('ORDERS FROM SUPABASE', ordersData);
      console.log('ORDER COUNT', ordersData.length);

      // Join items onto orders
      const itemsByOrder = new Map<string, OrderItem[]>();
      for (const item of itemsData) {
        if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
        itemsByOrder.get(item.order_id)!.push(item);
      }

      const ordersWithItems = ordersData.map(o => ({
        ...o,
        items: itemsByOrder.get(o.id) ?? [],
      }));

      setOrders(ordersWithItems);
    } catch (error) {
      console.error('Error loading orders:', error);
      toast.error('Failed to load orders from Supabase');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    try {
      const res = await fetch(`${SUPABASE_URL}/orders?id=eq.${orderId}`, {
        method: 'PATCH',
        headers: sbHeaders,
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error(await res.text());

      setOrders(prev =>
        prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(prev => prev ? { ...prev, status: newStatus } : prev);
      }

      // Log to adminLogs localStorage
      try {
        const logs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
        logs.push({ action: 'order_status_updated', data: { orderId, newStatus }, timestamp: new Date().toISOString(), admin: 'admin' });
        localStorage.setItem('adminLogs', JSON.stringify(logs));
      } catch { /* non-critical */ }

      toast.success('Order status updated', {
        style: { background: '#00ffff', color: '#000', fontWeight: 'bold', border: 'none' },
      });
    } catch (err: any) {
      console.error('Failed to update order status:', err);
      toast.error(`Failed to update status: ${err.message}`);
    }
  };

  const filteredOrders = filterStatus ? orders.filter(o => o.status === filterStatus) : orders;

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending':    return 'bg-yellow-900/30 text-yellow-400 border-yellow-500';
      case 'confirmed':  return 'bg-cyan-900/30 text-cyan-400 border-cyan-500';
      case 'processing': return 'bg-blue-900/30 text-blue-400 border-blue-500';
      case 'shipped':    return 'bg-purple-900/30 text-purple-400 border-purple-500';
      case 'delivered':  return 'bg-green-900/30 text-green-400 border-green-500';
      case 'cancelled':  return 'bg-red-900/30 text-red-400 border-red-500';
      case 'refunded':   return 'bg-orange-900/30 text-orange-400 border-orange-500';
      default:           return 'bg-gray-900/30 text-gray-400 border-gray-500';
    }
  };

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending':    return <Package className="w-5 h-5" />;
      case 'confirmed':  return <CheckCircle className="w-5 h-5" />;
      case 'processing': return <ShoppingCart className="w-5 h-5" />;
      case 'shipped':    return <Truck className="w-5 h-5" />;
      case 'delivered':  return <CheckCircle className="w-5 h-5" />;
      case 'cancelled':  return <XCircle className="w-5 h-5" />;
      case 'refunded':   return <XCircle className="w-5 h-5" />;
      default:           return <Package className="w-5 h-5" />;
    }
  };

  const totalRevenue = orders.reduce((sum, o) => sum + (o.final_amount ?? 0), 0);
  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;

  const formatAddress = (addr: Record<string, any>) => {
    if (!addr || typeof addr !== 'object') return 'N/A';
    const parts = [addr.name, addr.houseNumber, addr.address, addr.landmark, addr.district, addr.state, addr.country, addr.pincode].filter(Boolean);
    return parts.join(', ') || JSON.stringify(addr);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-orbitron text-3xl sm:text-4xl text-white mb-2 flex items-center gap-3">
              <ShoppingCart className="w-10 h-10 text-green-500" />
              Order Management
            </h1>
            <p className="text-gray-400 font-inter">Track and manage all customer orders</p>
          </div>
          <button onClick={onBack} className="bg-gray-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-700 active:scale-95">
            Back to Dashboard
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Total Orders</p>
            <p className="font-rajdhani text-3xl text-blue-400">{orders.length}</p>
          </div>
          <div className="bg-yellow-900/30 border border-yellow-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Pending</p>
            <p className="font-rajdhani text-3xl text-yellow-400">{pendingOrders}</p>
          </div>
          <div className="bg-green-900/30 border border-green-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Delivered</p>
            <p className="font-rajdhani text-3xl text-green-400">{deliveredOrders}</p>
          </div>
          <div className="bg-purple-900/30 border border-purple-500 rounded-lg p-4">
            <p className="text-gray-400 font-inter text-sm mb-1">Total Revenue</p>
            <p className="font-rajdhani text-3xl text-purple-400">${totalRevenue.toFixed(2)}</p>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 mb-6 border border-cyan-400">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <label className="font-rajdhani text-lg text-white flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filter by Status:
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 p-2 bg-[#333] text-white border border-cyan-400 rounded-lg focus:border-cyan-400 focus:outline-none transition-all font-inter"
            >
              <option value="">All Orders</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>

        {/* Orders List */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
          <h2 className="font-rajdhani text-2xl text-red-400 mb-4">
            Orders ({filteredOrders.length})
          </h2>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-400 font-inter">Loading orders from Supabase...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 font-inter text-lg">No orders found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className={`bg-[#222] rounded-lg p-4 border ${getStatusColor(order.status)} transition-all hover:shadow-[0_0_10px_rgba(0,255,255,0.3)]`}
                >
                  <div className="flex flex-col lg:flex-row gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                        <div>
                          <h3 className="font-rajdhani text-xl text-white mb-1">Order #{order.order_number}</h3>
                          <p className="text-gray-400 font-inter text-xs">{new Date(order.order_date).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(order.status)}
                          <span className="font-rajdhani text-lg capitalize">{order.status}</span>
                        </div>
                      </div>

                      {order.items && order.items.length > 0 && (
                        <div className="bg-[#333] rounded-lg p-3 mb-3">
                          <p className="text-gray-400 font-inter text-sm mb-1">Items:</p>
                          {order.items.map((item) => (
                            <p key={item.id} className="text-white font-inter text-sm">
                              • {item.product_name} × {item.quantity} — ${(item.price * item.quantity).toFixed(2)}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                        <p className="text-gray-400 font-inter">
                          <span className="text-white">Total:</span> ${(order.final_amount ?? 0).toFixed(2)}
                        </p>
                        <p className="text-gray-400 font-inter">
                          <span className="text-white">Payment:</span> {order.payment_method || 'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex lg:flex-col gap-2">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="bg-cyan-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-cyan-700 active:scale-95 flex items-center gap-2 font-rajdhani font-semibold"
                      >
                        <Eye size={18} /> View
                      </button>
                      {(order.status === 'pending' || order.status === 'confirmed') && (
                        <button onClick={() => updateOrderStatus(order.id, 'processing')} className="bg-blue-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-blue-700 active:scale-95 font-rajdhani font-semibold">Process</button>
                      )}
                      {order.status === 'processing' && (
                        <button onClick={() => updateOrderStatus(order.id, 'shipped')} className="bg-purple-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-purple-700 active:scale-95 font-rajdhani font-semibold">Ship</button>
                      )}
                      {order.status === 'shipped' && (
                        <button onClick={() => updateOrderStatus(order.id, 'delivered')} className="bg-green-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-green-700 active:scale-95 font-rajdhani font-semibold">Deliver</button>
                      )}
                      {order.status !== 'cancelled' && order.status !== 'delivered' && order.status !== 'refunded' && (
                        <button onClick={() => updateOrderStatus(order.id, 'cancelled')} className="bg-red-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-red-700 active:scale-95 font-rajdhani font-semibold">Cancel</button>
                      )}
                      {order.status === 'delivered' && (
                        <button onClick={() => updateOrderStatus(order.id, 'refunded')} className="bg-orange-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-orange-700 active:scale-95 font-rajdhani font-semibold">Refund</button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Order Details Modal */}
        {selectedOrder && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-[#1a1a1a] rounded-2xl p-6 w-full max-w-2xl border-2 border-cyan-400 shadow-[0_0_30px_rgba(0,255,255,0.5)] max-h-[90vh] overflow-y-auto">
              <h2 className="font-orbitron text-2xl text-cyan-400 mb-4">Order Details</h2>

              <div className="space-y-4">
                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm">Order Number</p>
                  <p className="text-white font-rajdhani text-xl">#{selectedOrder.order_number}</p>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Shipping Address</p>
                  <p className="text-white font-inter text-sm">{formatAddress(selectedOrder.shipping_address)}</p>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Order Items</p>
                  {selectedOrder.items && selectedOrder.items.length > 0 ? selectedOrder.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-white font-inter mb-1">
                      <span>{item.product_name} × {item.quantity}</span>
                      <span>${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  )) : <p className="text-gray-400 font-inter text-sm">No items</p>}
                  <div className="border-t border-gray-600 mt-2 pt-2 flex justify-between">
                    <span className="text-yellow-400 font-rajdhani text-lg">Total</span>
                    <span className="text-yellow-400 font-rajdhani text-lg">${(selectedOrder.final_amount ?? 0).toFixed(2)}</span>
                  </div>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-1">Payment Method</p>
                  <p className="text-white font-inter">{selectedOrder.payment_method || 'N/A'}</p>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Order Status</p>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(selectedOrder.status)}
                    <span className="text-white font-rajdhani text-lg capitalize">{selectedOrder.status}</span>
                  </div>
                </div>

                {selectedOrder.estimated_delivery && (
                  <div className="bg-[#222] rounded-lg p-4">
                    <p className="text-gray-400 font-inter text-sm mb-1">Estimated Delivery</p>
                    <p className="text-white font-inter">{new Date(selectedOrder.estimated_delivery).toLocaleDateString()}</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full mt-6 bg-gray-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:bg-gray-700 active:scale-95"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
