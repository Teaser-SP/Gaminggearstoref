import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Package, Truck, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { supabase } from '../../lib/supabase';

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
  estimatedDelivery?: string;
}

interface CalendarProps {
  onBack: () => void;
}

export function OrderCalendar({ onBack }: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedOrders, setSelectedOrders] = useState<Order[]>([]);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, order_number, order_date, estimated_delivery, status, payment_method, final_amount, shipping_address')
        .order('order_date', { ascending: false });

      if (error) {
        console.error('Error loading orders:', error.message);
        setOrders([]);
        return;
      }

      // Map DB column names to the existing Order interface so no UI changes are needed.
      const mapped: Order[] = (data ?? []).map((row: any) => {
        const addr = row.shipping_address ?? {};
        return {
          id:                row.id,
          orderNumber:       row.order_number,
          createdAt:         row.order_date,
          estimatedDelivery: row.estimated_delivery ?? undefined,
          status:            row.status,
          paymentMethod:     row.payment_method ?? '',
          total:             Number(row.final_amount),
          customer:          addr.name ?? '',
          email:             '',          // email not stored in orders; omit rather than invent
          shippingAddress:   addr.address ?? '',
          items:             [],          // order_items not joined here; calendar only needs totals/status
        };
      });

      setOrders(mapped);
    } catch (err) {
      console.error('Error loading orders:', err);
      setOrders([]);
    }
  };

  // Calendar calculations
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  // Get orders for a specific date (includes both order date and delivery date)
  const getOrdersForDate = (date: Date): Order[] => {
    return orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      const deliveryDate = order.estimatedDelivery ? new Date(order.estimatedDelivery) : null;
      
      const matchesOrderDate = (
        orderDate.getDate() === date.getDate() &&
        orderDate.getMonth() === date.getMonth() &&
        orderDate.getFullYear() === date.getFullYear()
      );
      
      const matchesDeliveryDate = deliveryDate && (
        deliveryDate.getDate() === date.getDate() &&
        deliveryDate.getMonth() === date.getMonth() &&
        deliveryDate.getFullYear() === date.getFullYear()
      );
      
      return matchesOrderDate || matchesDeliveryDate;
    });
  };

  // Get order statistics for a date
  const getDateStats = (date: Date) => {
    const dateOrders = getOrdersForDate(date);
    return {
      total: dateOrders.length,
      pending: dateOrders.filter(o => o.status === 'pending').length,
      processing: dateOrders.filter(o => o.status === 'processing').length,
      shipped: dateOrders.filter(o => o.status === 'shipped').length,
      delivered: dateOrders.filter(o => o.status === 'delivered').length,
    };
  };

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(clickedDate);
    const dateOrders = getOrdersForDate(clickedDate);
    setSelectedOrders(dateOrders);
  };

  // Render calendar days
  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="aspect-square p-1 sm:p-2"></div>
      );
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const stats = getDateStats(date);
      const isToday = 
        date.getDate() === new Date().getDate() &&
        date.getMonth() === new Date().getMonth() &&
        date.getFullYear() === new Date().getFullYear();
      const isSelected = selectedDate && 
        date.getDate() === selectedDate.getDate() &&
        date.getMonth() === selectedDate.getMonth() &&
        date.getFullYear() === selectedDate.getFullYear();

      days.push(
        <div
          key={day}
          onClick={() => handleDateClick(day)}
          className={`
            aspect-square p-1 sm:p-2 border border-gray-700 rounded-lg cursor-pointer transition-all duration-200
            ${isToday ? 'border-cyan-400 bg-cyan-900/30' : 'bg-[#1a1a1a]'}
            ${isSelected ? 'border-red-600 shadow-[0_0_10px_rgba(255,0,0,0.5)]' : ''}
            ${stats.total > 0 ? 'hover:border-red-600 hover:shadow-[0_0_10px_rgba(255,0,0,0.3)]' : 'hover:border-gray-600'}
          `}
        >
          <div className="h-full flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className={`font-rajdhani text-sm sm:text-base ${isToday ? 'text-cyan-400' : 'text-white'}`}>
                {day}
              </span>
              {stats.total > 0 && (
                <span className="bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5 font-inter">
                  {stats.total}
                </span>
              )}
            </div>
            
            {stats.total > 0 && (
              <div className="space-y-0.5 mt-1">
                {stats.pending > 0 && (
                  <div className="flex items-center gap-1 text-yellow-400">
                    <Clock className="w-2 h-2 sm:w-3 sm:h-3" />
                    <span className="text-xs font-inter">{stats.pending}</span>
                  </div>
                )}
                {stats.shipped > 0 && (
                  <div className="flex items-center gap-1 text-purple-400">
                    <Truck className="w-2 h-2 sm:w-3 sm:h-3" />
                    <span className="text-xs font-inter">{stats.shipped}</span>
                  </div>
                )}
                {stats.delivered > 0 && (
                  <div className="flex items-center gap-1 text-green-400">
                    <CheckCircle className="w-2 h-2 sm:w-3 sm:h-3" />
                    <span className="text-xs font-inter">{stats.delivered}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return days;
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-orbitron text-3xl sm:text-4xl text-white mb-2 flex items-center gap-3">
              <CalendarIcon className="w-10 h-10 text-cyan-400" />
              Order Calendar
            </h1>
            <p className="text-gray-400 font-inter">Track orders by date and manage deliveries</p>
          </div>
          <button
            onClick={onBack}
            className="bg-gray-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-700 active:scale-95"
          >
            Back to Dashboard
          </button>
        </div>

        {/* Legend */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 mb-6 border border-cyan-400">
          <h3 className="font-rajdhani text-lg text-white mb-3">Order Status Legend</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-yellow-400" />
              <span className="text-gray-300 font-inter text-sm">Pending</span>
            </div>
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-400" />
              <span className="text-gray-300 font-inter text-sm">Processing</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-purple-400" />
              <span className="text-gray-300 font-inter text-sm">Shipped</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <span className="text-gray-300 font-inter text-sm">Delivered</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <div className="lg:col-span-2 bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={previousMonth}
                className="p-2 rounded-lg bg-[#222] border border-red-600 text-white hover:bg-red-600 transition-all"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              
              <h2 className="font-orbitron text-2xl text-red-400">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h2>
              
              <button
                onClick={nextMonth}
                className="p-2 rounded-lg bg-[#222] border border-red-600 text-white hover:bg-red-600 transition-all"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Day Names */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
              {dayNames.map(day => (
                <div key={day} className="text-center font-rajdhani text-gray-400 text-sm sm:text-base">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {renderCalendarDays()}
            </div>
          </div>

          {/* Selected Date Details */}
          <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-cyan-400">
            <h3 className="font-rajdhani text-xl text-cyan-400 mb-4">
              {selectedDate ? (
                <>
                  {selectedDate.toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </>
              ) : (
                'Select a Date'
              )}
            </h3>

            {selectedDate ? (
              selectedOrders.length > 0 ? (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {selectedOrders.map(order => (
                    <div
                      key={order.id}
                      className="bg-[#222] rounded-lg p-3 border border-gray-700 hover:border-red-600 transition-all"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-rajdhani text-white">#{order.orderNumber}</p>
                          <p className="text-cyan-400 font-inter text-sm">{order.customer}</p>
                        </div>
                        <div className={`
                          px-2 py-1 rounded text-xs font-inter
                          ${order.status === 'pending' ? 'bg-yellow-900/30 text-yellow-400' : ''}
                          ${order.status === 'processing' ? 'bg-blue-900/30 text-blue-400' : ''}
                          ${order.status === 'shipped' ? 'bg-purple-900/30 text-purple-400' : ''}
                          ${order.status === 'delivered' ? 'bg-green-900/30 text-green-400' : ''}
                          ${order.status === 'cancelled' ? 'bg-red-900/30 text-red-400' : ''}
                        `}>
                          {order.status}
                        </div>
                      </div>
                      <p className="text-gray-400 font-inter text-sm">
                        ${order.total.toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                  <p className="text-gray-400 font-inter">No orders on this date</p>
                </div>
              )
            ) : (
              <div className="text-center py-8">
                <CalendarIcon className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                <p className="text-gray-400 font-inter">Click on a date to view orders</p>
              </div>
            )}
          </div>
        </div>

        {/* Monthly Summary */}
        <div className="mt-6 bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
          <h3 className="font-rajdhani text-xl text-red-400 mb-4">
            Monthly Summary - {monthNames[currentDate.getMonth()]}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Total Orders</p>
              <p className="font-rajdhani text-2xl text-blue-400">
                {orders.filter(o => {
                  const d = new Date(o.createdAt);
                  return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
                }).length}
              </p>
            </div>
            <div className="bg-yellow-900/30 border border-yellow-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Pending</p>
              <p className="font-rajdhani text-2xl text-yellow-400">
                {orders.filter(o => {
                  const d = new Date(o.createdAt);
                  return o.status === 'pending' && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
                }).length}
              </p>
            </div>
            <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Processing</p>
              <p className="font-rajdhani text-2xl text-blue-400">
                {orders.filter(o => {
                  const d = new Date(o.createdAt);
                  return o.status === 'processing' && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
                }).length}
              </p>
            </div>
            <div className="bg-purple-900/30 border border-purple-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Shipped</p>
              <p className="font-rajdhani text-2xl text-purple-400">
                {orders.filter(o => {
                  const d = new Date(o.createdAt);
                  return o.status === 'shipped' && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
                }).length}
              </p>
            </div>
            <div className="bg-green-900/30 border border-green-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Delivered</p>
              <p className="font-rajdhani text-2xl text-green-400">
                {orders.filter(o => {
                  const d = new Date(o.createdAt);
                  return o.status === 'delivered' && d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
                }).length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}