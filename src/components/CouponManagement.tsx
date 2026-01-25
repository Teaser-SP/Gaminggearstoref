import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Tag, Save, X } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Coupon {
  id: string;
  code: string;
  discount: number;
  type: 'percentage' | 'fixed';
  active: boolean;
  createdAt: string;
}

interface CouponManagementProps {
  onBack: () => void;
}

export function CouponManagement({ onBack }: CouponManagementProps) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form states
  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [active, setActive] = useState(true);

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = () => {
    try {
      const savedCoupons = JSON.parse(localStorage.getItem('coupons') || '[]');
      setCoupons(savedCoupons);
    } catch (error) {
      console.error('Error loading coupons:', error);
      setCoupons([]);
    }
  };

  const saveCoupons = (updatedCoupons: Coupon[]) => {
    localStorage.setItem('coupons', JSON.stringify(updatedCoupons));
    setCoupons(updatedCoupons);
  };

  const resetForm = () => {
    setCode('');
    setDiscount('');
    setType('percentage');
    setActive(true);
    setIsAdding(false);
    setEditingId(null);
  };

  const handleAddCoupon = () => {
    if (!code.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    const discountNum = parseFloat(discount);
    if (isNaN(discountNum) || discountNum <= 0) {
      toast.error('Please enter a valid discount amount');
      return;
    }

    if (type === 'percentage' && discountNum > 100) {
      toast.error('Percentage discount cannot exceed 100%');
      return;
    }

    // Check for duplicate code
    if (coupons.some(c => c.code.toUpperCase() === code.toUpperCase() && c.id !== editingId)) {
      toast.error('Coupon code already exists');
      return;
    }

    if (editingId) {
      // Update existing coupon
      const updatedCoupons = coupons.map(c =>
        c.id === editingId
          ? { ...c, code: code.toUpperCase(), discount: discountNum, type, active }
          : c
      );
      saveCoupons(updatedCoupons);
      toast.success('Coupon updated successfully!', {
        style: {
          background: '#00ffff',
          color: '#000',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    } else {
      // Add new coupon
      const newCoupon: Coupon = {
        id: Date.now().toString(),
        code: code.toUpperCase(),
        discount: discountNum,
        type,
        active,
        createdAt: new Date().toISOString(),
      };
      saveCoupons([...coupons, newCoupon]);
      toast.success('Coupon created successfully!', {
        style: {
          background: '#00ff00',
          color: '#000',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    }

    resetForm();
  };

  const handleEditCoupon = (coupon: Coupon) => {
    setCode(coupon.code);
    setDiscount(coupon.discount.toString());
    setType(coupon.type);
    setActive(coupon.active);
    setEditingId(coupon.id);
    setIsAdding(true);
  };

  const handleDeleteCoupon = (id: string) => {
    if (confirm('Are you sure you want to delete this coupon?')) {
      const updatedCoupons = coupons.filter(c => c.id !== id);
      saveCoupons(updatedCoupons);
      toast.success('Coupon deleted', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
      });
    }
  };

  const handleToggleActive = (id: string) => {
    const updatedCoupons = coupons.map(c =>
      c.id === id ? { ...c, active: !c.active } : c
    );
    saveCoupons(updatedCoupons);
    toast.success('Coupon status updated', {
      style: {
        background: '#00ffff',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-orbitron text-3xl sm:text-4xl text-white mb-2">Coupon Management</h1>
            <p className="text-gray-400 font-inter">Create and manage discount coupons for your store</p>
          </div>
          <button
            onClick={onBack}
            className="bg-gray-600 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-700 active:scale-95"
          >
            Back to Profile
          </button>
        </div>

        {/* Add/Edit Coupon Form */}
        {isAdding ? (
          <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 mb-6 border border-cyan-400 shadow-[0_0_15px_rgba(0,255,255,0.3)]">
            <h2 className="font-rajdhani text-2xl text-cyan-400 mb-4 flex items-center gap-2">
              <Tag className="w-6 h-6" />
              {editingId ? 'Edit Coupon' : 'Create New Coupon'}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white">Coupon Code</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter uppercase"
                  placeholder="e.g., SAVE20"
                  maxLength={20}
                />
              </div>

              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white">Discount Amount</label>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  placeholder={type === 'percentage' ? 'e.g., 20' : 'e.g., 10.00'}
                  min="0"
                  step={type === 'percentage' ? '1' : '0.01'}
                />
              </div>

              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white">Discount Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as 'percentage' | 'fixed')}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount ($)</option>
                </select>
              </div>

              <div>
                <label className="block mb-2 font-rajdhani text-lg text-white">Status</label>
                <select
                  value={active ? 'active' : 'inactive'}
                  onChange={(e) => setActive(e.target.value === 'active')}
                  className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleAddCoupon}
                className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black active:scale-95 flex items-center justify-center gap-2"
              >
                <Save className="w-5 h-5" />
                {editingId ? 'Update Coupon' : 'Create Coupon'}
              </button>
              <button
                onClick={resetForm}
                className="flex-1 bg-gray-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:bg-gray-700 active:scale-95 flex items-center justify-center gap-2"
              >
                <X className="w-5 h-5" />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black active:scale-95 flex items-center justify-center gap-2 mb-6"
          >
            <Plus className="w-5 h-5" />
            Create New Coupon
          </button>
        )}

        {/* Coupons List */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
          <h2 className="font-rajdhani text-2xl text-red-400 mb-4">Active Coupons ({coupons.length})</h2>

          {coupons.length === 0 ? (
            <div className="text-center py-12">
              <Tag className="w-16 h-16 mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 font-inter text-lg">No coupons created yet</p>
              <p className="text-gray-500 font-inter text-sm mt-2">Click "Create New Coupon" to add your first coupon</p>
            </div>
          ) : (
            <div className="space-y-3">
              {coupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className={`bg-[#222] rounded-lg p-4 border ${
                    coupon.active ? 'border-green-500' : 'border-gray-600'
                  } transition-all hover:shadow-[0_0_10px_rgba(0,255,255,0.3)]`}
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-rajdhani text-xl text-cyan-400 bg-[#333] px-3 py-1 rounded">
                          {coupon.code}
                        </span>
                        <span
                          className={`text-sm font-inter px-2 py-1 rounded ${
                            coupon.active
                              ? 'bg-green-900/30 text-green-400'
                              : 'bg-gray-700 text-gray-400'
                          }`}
                        >
                          {coupon.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-white font-inter">
                        Discount: <span className="text-yellow-400 font-semibold">
                          {coupon.type === 'percentage' ? `${coupon.discount}%` : `$${coupon.discount.toFixed(2)}`} off
                        </span>
                      </p>
                      <p className="text-gray-400 font-inter text-sm">
                        Created: {new Date(coupon.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleToggleActive(coupon.id)}
                        className={`px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 ${
                          coupon.active
                            ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
                            : 'bg-green-600 hover:bg-green-700 text-white'
                        }`}
                      >
                        {coupon.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleEditCoupon(coupon)}
                        className="bg-blue-600 text-white p-2 rounded-lg transition-all duration-300 hover:bg-blue-700 active:scale-95"
                        aria-label="Edit coupon"
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCoupon(coupon.id)}
                        className="bg-red-600 text-white p-2 rounded-lg transition-all duration-300 hover:bg-red-700 active:scale-95"
                        aria-label="Delete coupon"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
