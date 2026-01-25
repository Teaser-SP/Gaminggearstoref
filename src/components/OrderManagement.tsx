import { useState, useEffect } from 'react';
import { ShoppingCart, Package, Truck, CheckCircle, XCircle, Eye, Filter } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Order {
  id: string;
  orderNumber: string;
  customer: string;
  email: string;
  items: { name: string; price: number }[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentMethod: string;
  shippingAddress: string;
  createdAt: string;
}

interface OrderManagementProps {
  onBack: () => void;
}

export function OrderManagement({ onBack }: OrderManagementProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = () => {
    try {
      const savedOrders = JSON.parse(localStorage.getItem('orders') || '[]');
      setOrders(savedOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
      setOrders([]);
    }
  };

  const updateOrderStatus = (orderId: string, newStatus: Order['status']) => {
    const updatedOrders = orders.map(order =>
      order.id === orderId ? { ...order, status: newStatus } : order
    );
    localStorage.setItem('orders', JSON.stringify(updatedOrders));
    setOrders(updatedOrders);
    
    // Log activity
    const logs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
    logs.push({
      action: 'order_status_updated',
      data: { orderId, newStatus },
      timestamp: new Date().toISOString(),
      admin: 'admin'
    });
    localStorage.setItem('adminLogs', JSON.stringify(logs));
    
    toast.success('Order status updated', {
      style: {
        background: '#00ffff',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
    });
  };

  const filteredOrders = filterStatus
    ? orders.filter(o => o.status === filterStatus)
    : orders;

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'bg-yellow-900/30 text-yellow-400 border-yellow-500';
      case 'processing': return 'bg-blue-900/30 text-blue-400 border-blue-500';
      case 'shipped': return 'bg-purple-900/30 text-purple-400 border-purple-500';
      case 'delivered': return 'bg-green-900/30 text-green-400 border-green-500';
      case 'cancelled': return 'bg-red-900/30 text-red-400 border-red-500';
      default: return 'bg-gray-900/30 text-gray-400 border-gray-500';
    }
  };

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending': return <Package className="w-5 h-5" />;
      case 'processing': return <ShoppingCart className="w-5 h-5" />;
      case 'shipped': return <Truck className="w-5 h-5" />;
      case 'delivered': return <CheckCircle className="w-5 h-5" />;
      case 'cancelled': return <XCircle className="w-5 h-5" />;
      default: return <Package className="w-5 h-5" />;
    }
  };

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;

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
          <button
            onClick={onBack}
            className="bg-gray-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-700 active:scale-95"
          >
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
              <option key="all" value="">All Orders</option>
              <option key="pending" value="pending">Pending</option>
              <option key="processing" value="processing">Processing</option>
              <option key="shipped" value="shipped">Shipped</option>
              <option key="delivered" value="delivered">Delivered</option>
              <option key="cancelled" value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Orders List */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
          <h2 className="font-rajdhani text-2xl text-red-400 mb-4">
            Orders ({filteredOrders.length})
          </h2>

          {filteredOrders.length === 0 ? (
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
                    {/* Order Info */}
                    <div className="flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                        <div>
                          <h3 className="font-rajdhani text-xl text-white mb-1">
                            Order #{order.orderNumber}
                          </h3>
                          <p className="text-cyan-400 font-inter text-sm">{order.customer}</p>
                          <p className="text-gray-400 font-inter text-xs">{order.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(order.status)}
                          <span className="font-rajdhani text-lg capitalize">{order.status}</span>
                        </div>
                      </div>

                      <div className="bg-[#333] rounded-lg p-3 mb-3">
                        <p className="text-gray-400 font-inter text-sm mb-1">Items:</p>
                        {order.items && order.items.map((item, idx) => (
                          <p key={`${order.id}-item-${idx}`} className="text-white font-inter text-sm">
                            • {item.name} - ${(item.price || 0).toFixed(2)}
                          </p>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                        <p className="text-gray-400 font-inter">
                          <span className="text-white">Total:</span> ${(order.total || 0).toFixed(2)}
                        </p>
                        <p className="text-gray-400 font-inter">
                          <span className="text-white">Payment:</span> {order.paymentMethod || 'N/A'}
                        </p>
                        <p className="text-gray-400 font-inter">
                          <span className="text-white">Date:</span> {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex lg:flex-col gap-2">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="bg-cyan-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-cyan-700 active:scale-95 flex items-center gap-2 font-rajdhani font-semibold"
                      >
                        <Eye size={18} />
                        View
                      </button>
                      
                      {order.status === 'pending' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'processing')}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-blue-700 active:scale-95 font-rajdhani font-semibold"
                        >
                          Process
                        </button>
                      )}
                      
                      {order.status === 'processing' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'shipped')}
                          className="bg-purple-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-purple-700 active:scale-95 font-rajdhani font-semibold"
                        >
                          Ship
                        </button>
                      )}
                      
                      {order.status === 'shipped' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'delivered')}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-green-700 active:scale-95 font-rajdhani font-semibold"
                        >
                          Deliver
                        </button>
                      )}
                      
                      {order.status !== 'cancelled' && order.status !== 'delivered' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'cancelled')}
                          className="bg-red-600 text-white px-4 py-2 rounded-lg transition-all duration-300 hover:bg-red-700 active:scale-95 font-rajdhani font-semibold"
                        >
                          Cancel
                        </button>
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
                  <p className="text-white font-rajdhani text-xl">#{selectedOrder.orderNumber}</p>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Customer Information</p>
                  <p className="text-white font-inter">{selectedOrder.customer}</p>
                  <p className="text-cyan-400 font-inter text-sm">{selectedOrder.email}</p>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Shipping Address</p>
                  <p className="text-white font-inter">{selectedOrder.shippingAddress}</p>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Order Items</p>
                  {selectedOrder.items && selectedOrder.items.map((item, idx) => (
                    <div key={`${selectedOrder.id}-modal-item-${idx}`} className="flex justify-between text-white font-inter mb-1">
                      <span>{item.name}</span>
                      <span>${(item.price || 0).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="border-t border-gray-600 mt-2 pt-2 flex justify-between">
                    <span className="text-yellow-400 font-rajdhani text-lg">Total</span>
                    <span className="text-yellow-400 font-rajdhani text-lg">${(selectedOrder.total || 0).toFixed(2)}</span>
                  </div>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Payment Method</p>
                  <p className="text-white font-inter">{selectedOrder.paymentMethod || 'N/A'}</p>
                </div>

                <div className="bg-[#222] rounded-lg p-4">
                  <p className="text-gray-400 font-inter text-sm mb-2">Order Status</p>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(selectedOrder.status)}
                    <span className="text-white font-rajdhani text-lg capitalize">{selectedOrder.status}</span>
                  </div>
                </div>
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