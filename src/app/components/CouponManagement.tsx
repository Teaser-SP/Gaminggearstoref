import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Tag, Save, X, ArrowLeft, Sparkles, TrendingUp, Calendar, Percent, DollarSign } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { getAllCoupons, createCoupon, updateCoupon, deleteCoupon, type Coupon } from '../utils/coupon-api';

interface CouponManagementProps {
  onBack: () => void;
}

export function CouponManagement({ onBack }: CouponManagementProps) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [code, setCode] = useState('');
  const [discountValue, setDiscountValue] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [description, setDescription] = useState('');
  const [minPurchase, setMinPurchase] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [active, setActive] = useState(true);

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      const fetchedCoupons = await getAllCoupons();
      setCoupons(fetchedCoupons);
    } catch (error) {
      console.error('Error loading coupons:', error);
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCode('');
    setDiscountValue('');
    setDiscountType('percentage');
    setDescription('');
    setMinPurchase('');
    setMaxDiscount('');
    setExpiryDate('');
    setUsageLimit('');
    setActive(true);
    setIsAdding(false);
    setEditingId(null);
  };

  const handleAddCoupon = async () => {
    if (!code.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    const discountNum = parseFloat(discountValue);
    if (isNaN(discountNum) || discountNum <= 0) {
      toast.error('Please enter a valid discount amount');
      return;
    }

    if (discountType === 'percentage' && discountNum > 100) {
      toast.error('Percentage discount cannot exceed 100%');
      return;
    }

    try {
      const couponData: Partial<Coupon> = {
        code: code.toUpperCase(),
        discountType,
        discountValue: discountNum,
        description,
        minPurchase: minPurchase ? parseFloat(minPurchase) : 0,
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : undefined,
        expiryDate: expiryDate || undefined,
        usageLimit: usageLimit ? parseInt(usageLimit) : undefined,
        active,
      };

      if (editingId) {
        await updateCoupon(editingId, couponData);
        toast.success('Coupon updated successfully!', {
          style: { background: '#00ffff', color: '#000', fontWeight: 'bold' },
        });
      } else {
        await createCoupon(couponData);
        toast.success('Coupon created successfully!', {
          style: { background: '#00ff00', color: '#000', fontWeight: 'bold' },
        });
      }

      resetForm();
      await loadCoupons();
    } catch (error) {
      console.error('Error saving coupon:', error);
      toast.error('Failed to save coupon');
    }
  };

  const handleEdit = (coupon: Coupon) => {
    setCode(coupon.code);
    setDiscountValue(coupon.discountValue.toString());
    setDiscountType(coupon.discountType);
    setDescription(coupon.description || '');
    setMinPurchase(coupon.minPurchase?.toString() || '');
    setMaxDiscount(coupon.maxDiscount?.toString() || '');
    setExpiryDate(coupon.expiryDate ? coupon.expiryDate.split('T')[0] : '');
    setUsageLimit(coupon.usageLimit?.toString() || '');
    setActive(coupon.active);
    setEditingId(coupon.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: string, code: string) => {
    if (!confirm(`Are you sure you want to delete coupon "${code}"?`)) return;

    try {
      await deleteCoupon(id);
      toast.success('Coupon deleted successfully!', {
        style: { background: '#ff0000', color: '#fff', fontWeight: 'bold' },
      });
      await loadCoupons();
    } catch (error) {
      console.error('Error deleting coupon:', error);
      toast.error('Failed to delete coupon');
    }
  };

  const handleToggleActive = async (coupon: Coupon) => {
    try {
      await updateCoupon(coupon.id, { active: !coupon.active });
      toast.success(`Coupon ${!coupon.active ? 'activated' : 'deactivated'}!`);
      await loadCoupons();
    } catch (error) {
      console.error('Error toggling coupon:', error);
      toast.error('Failed to update coupon');
    }
  };

  const stats = {
    total: coupons.length,
    active: coupons.filter(c => c.active).length,
    percentage: coupons.filter(c => c.discountType === 'percentage').length,
    fixed: coupons.filter(c => c.discountType === 'fixed').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#1a0a2e] to-[#0a0a0a] py-8 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="bg-gradient-to-r from-red-600 to-red-700 text-white p-3 rounded-xl hover:from-red-500 hover:to-red-600 transition-all duration-300 shadow-[0_0_20px_rgba(255,0,0,0.3)]"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="font-orbitron text-4xl text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 flex items-center gap-3">
                <Tag className="w-10 h-10 text-purple-400 animate-pulse" />
                Coupon Management
              </h1>
              <p className="text-gray-400 font-inter text-sm mt-1">
                Create and manage discount coupons for your store
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsAdding(true)}
            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-rajdhani font-semibold transition-all duration-300 hover:from-purple-500 hover:to-pink-500 shadow-[0_0_20px_rgba(168,85,247,0.5)] flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add New Coupon
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 backdrop-blur-sm border border-purple-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
            <div className="flex items-center justify-between mb-2">
              <Tag className="w-8 h-8 text-purple-400" />
              <Sparkles className="w-5 h-5 text-yellow-400" />
            </div>
            <p className="text-gray-400 font-inter text-sm mb-1">Total Coupons</p>
            <p className="font-rajdhani text-4xl text-purple-400 font-bold">{stats.total}</p>
          </div>

          <div className="bg-gradient-to-br from-green-900/40 to-green-800/20 backdrop-blur-sm border border-green-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(34,197,94,0.2)]">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="w-8 h-8 text-green-400" />
            </div>
            <p className="text-gray-400 font-inter text-sm mb-1">Active</p>
            <p className="font-rajdhani text-4xl text-green-400 font-bold">{stats.active}</p>
          </div>

          <div className="bg-gradient-to-br from-cyan-900/40 to-cyan-800/20 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
            <div className="flex items-center justify-between mb-2">
              <Percent className="w-8 h-8 text-cyan-400" />
            </div>
            <p className="text-gray-400 font-inter text-sm mb-1">Percentage</p>
            <p className="font-rajdhani text-4xl text-cyan-400 font-bold">{stats.percentage}</p>
          </div>

          <div className="bg-gradient-to-br from-orange-900/40 to-orange-800/20 backdrop-blur-sm border border-orange-500/30 rounded-2xl p-6 shadow-[0_0_30px_rgba(249,115,22,0.2)]">
            <div className="flex items-center justify-between mb-2">
              <DollarSign className="w-8 h-8 text-orange-400" />
            </div>
            <p className="text-gray-400 font-inter text-sm mb-1">Fixed Amount</p>
            <p className="font-rajdhani text-4xl text-orange-400 font-bold">{stats.fixed}</p>
          </div>
        </div>

        {/* Coupon List */}
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-400 font-inter">Loading coupons...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                className={`bg-gradient-to-br from-gray-900/90 to-gray-800/50 backdrop-blur-sm border-2 rounded-2xl p-6 transition-all duration-300 hover:scale-105 shadow-lg ${
                  coupon.active
                    ? 'border-green-500/50 shadow-[0_0_20px_rgba(34,197,94,0.3)]'
                    : 'border-gray-700/50 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Tag className={`w-6 h-6 ${coupon.active ? 'text-purple-400' : 'text-gray-500'}`} />
                    <h3 className="font-orbitron text-2xl text-white font-bold">{coupon.code}</h3>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    coupon.active
                      ? 'bg-green-900/50 text-green-300 border border-green-500/30'
                      : 'bg-gray-800 text-gray-500 border border-gray-700'
                  }`}>
                    {coupon.active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="text-3xl font-rajdhani font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">
                    {coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : `$${coupon.discountValue}`} OFF
                  </div>
                  {coupon.description && (
                    <p className="text-gray-400 font-inter text-sm mt-2">{coupon.description}</p>
                  )}
                </div>

                <div className="space-y-2 mb-4 text-sm">
                  {coupon.minPurchase && coupon.minPurchase > 0 && (
                    <div className="flex items-center justify-between text-gray-400">
                      <span>Min Purchase:</span>
                      <span className="text-cyan-400 font-semibold">${coupon.minPurchase}</span>
                    </div>
                  )}
                  {coupon.maxDiscount && (
                    <div className="flex items-center justify-between text-gray-400">
                      <span>Max Discount:</span>
                      <span className="text-orange-400 font-semibold">${coupon.maxDiscount}</span>
                    </div>
                  )}
                  {coupon.usageLimit && (
                    <div className="flex items-center justify-between text-gray-400">
                      <span>Usage Limit:</span>
                      <span className="text-purple-400 font-semibold">{coupon.usageCount || 0}/{coupon.usageLimit}</span>
                    </div>
                  )}
                  {coupon.expiryDate && (
                    <div className="flex items-center justify-between text-gray-400">
                      <span>Expires:</span>
                      <span className="text-red-400 font-semibold">
                        {new Date(coupon.expiryDate).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {coupon.createdBy && (
                    <div className="flex items-center gap-1 text-gray-500 text-xs">
                      {coupon.createdBy === 'AI Agent' && <Sparkles className="w-3 h-3" />}
                      <span>Created by: {coupon.createdBy}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(coupon)}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:from-blue-500 hover:to-blue-600 flex items-center justify-center gap-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleActive(coupon)}
                    className={`flex-1 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 ${
                      coupon.active
                        ? 'bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white'
                        : 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 text-white'
                    }`}
                  >
                    {coupon.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDelete(coupon.id, coupon.code)}
                    className="bg-gradient-to-r from-red-600 to-red-700 text-white p-2 rounded-lg transition-all duration-300 hover:from-red-500 hover:to-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {coupons.length === 0 && !loading && (
          <div className="text-center py-20 bg-gradient-to-br from-gray-900/50 to-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-2xl">
            <Tag className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 font-inter text-lg mb-2">No coupons created yet</p>
            <p className="text-gray-500 font-inter text-sm">Create your first coupon to get started!</p>
          </div>
        )}

        {/* Add/Edit Modal */}
        {isAdding && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 border-2 border-purple-500/50 rounded-2xl p-8 max-w-2xl w-full shadow-[0_0_50px_rgba(168,85,247,0.3)] max-h-[90vh] overflow-y-auto">
              <h2 className="font-orbitron text-2xl text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-6">
                {editingId ? 'Edit Coupon' : 'Create New Coupon'}
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-gray-400 font-inter text-sm mb-2">Coupon Code *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500 transition-all"
                    placeholder="SUMMER2026"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-400 font-inter text-sm mb-2">Discount Type *</label>
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                      className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500"
                    >
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed Amount</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-400 font-inter text-sm mb-2">Discount Value *</label>
                    <input
                      type="number"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500"
                      placeholder={discountType === 'percentage' ? '10' : '25'}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-400 font-inter text-sm mb-2">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500 resize-none"
                    rows={3}
                    placeholder="Summer sale discount..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-400 font-inter text-sm mb-2">Min Purchase ($)</label>
                    <input
                      type="number"
                      value={minPurchase}
                      onChange={(e) => setMinPurchase(e.target.value)}
                      className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-inter text-sm mb-2">Max Discount ($)</label>
                    <input
                      type="number"
                      value={maxDiscount}
                      onChange={(e) => setMaxDiscount(e.target.value)}
                      className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500"
                      placeholder="No limit"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-400 font-inter text-sm mb-2">Expiry Date</label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-inter text-sm mb-2">Usage Limit</label>
                    <input
                      type="number"
                      value={usageLimit}
                      onChange={(e) => setUsageLimit(e.target.value)}
                      className="w-full bg-gray-800/50 border border-purple-500/30 text-white rounded-lg p-3 font-rajdhani focus:outline-none focus:border-purple-500"
                      placeholder="Unlimited"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="active"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-5 h-5 rounded border-purple-500/30 bg-gray-800/50 text-purple-600 focus:ring-purple-500"
                  />
                  <label htmlFor="active" className="text-gray-400 font-inter text-sm">
                    Active (coupon can be used immediately)
                  </label>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={resetForm}
                    className="flex-1 bg-gray-700 text-white py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-600 flex items-center justify-center gap-2"
                  >
                    <X className="w-5 h-5" />
                    Cancel
                  </button>
                  <button
                    onClick={handleAddCoupon}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:from-purple-500 hover:to-pink-500 shadow-[0_0_20px_rgba(168,85,247,0.5)] flex items-center justify-center gap-2"
                  >
                    <Save className="w-5 h-5" />
                    {editingId ? 'Update Coupon' : 'Create Coupon'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
