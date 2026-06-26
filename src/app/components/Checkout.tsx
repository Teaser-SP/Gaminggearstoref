import { useState, useEffect } from 'react';
import { toast } from 'sonner@2.0.3';
import { lookupPincode } from '../utils/pincodeService';
import { Package, Tag, X } from 'lucide-react';

interface CheckoutProps {
  onComplete: () => void;
  onBack: () => void;
}

interface CountryData {
  name: string;
  code: string;
  dialCode: string;
  maxLength: number;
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

const countries: CountryData[] = [
  { name: 'United States', code: 'US', dialCode: '+1', maxLength: 10 },
  { name: 'India', code: 'IN', dialCode: '+91', maxLength: 10 },
  { name: 'United Kingdom', code: 'UK', dialCode: '+44', maxLength: 10 },
  { name: 'Australia', code: 'AU', dialCode: '+61', maxLength: 9 },
  { name: 'Canada', code: 'CA', dialCode: '+1', maxLength: 10 },
  { name: 'Germany', code: 'DE', dialCode: '+49', maxLength: 11 },
  { name: 'France', code: 'FR', dialCode: '+33', maxLength: 9 },
  { name: 'Japan', code: 'JP', dialCode: '+81', maxLength: 10 },
  { name: 'Brazil', code: 'BR', dialCode: '+55', maxLength: 11 },
  { name: 'South Africa', code: 'ZA', dialCode: '+27', maxLength: 9 },
];

export function Checkout({ onComplete, onBack }: CheckoutProps) {
  const [userName, setUserName] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryData | null>(null);
  const [mobileNumber, setMobileNumber] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [showExtraFields, setShowExtraFields] = useState(false);
  const [mobileError, setMobileError] = useState(false);
  const [hasCompleteProfile, setHasCompleteProfile] = useState(false);
  const [isAutoCheckingOut, setIsAutoCheckingOut] = useState(false);
  const [isLoadingPincode, setIsLoadingPincode] = useState(false);
  
  // Coupon states
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [finalTotal, setFinalTotal] = useState(0);

  useEffect(() => {
    // Load cart items
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      setCartItems(cart);
      
      // Calculate total
      const total = cart.reduce((sum: number, item: CartItem) => sum + item.price, 0);
      setCartTotal(total);
      setFinalTotal(total);
    } catch (error) {
      console.error('Error loading cart:', error);
    }

    // Check if user is logged in and has saved profile
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    
    if (isLoggedIn) {
      const savedProfile = localStorage.getItem('userProfile');
      
      if (savedProfile) {
        try {
          const profile = JSON.parse(savedProfile);
          
          // Check if profile has all required fields
          const isComplete = profile.name && 
                           profile.countryCode && 
                           profile.mobile && 
                           profile.state && 
                           profile.district && 
                           profile.address && 
                           profile.pincode;
          
          if (isComplete) {
            // Profile is complete - auto-fill and proceed
            setHasCompleteProfile(true);
            setIsAutoCheckingOut(true);
            
            // Save shipping details from profile
            const shippingDetails = {
              name: profile.name,
              country: profile.country,
              countryCode: profile.countryCode,
              state: profile.state,
              district: profile.district,
              address: profile.address,
              houseNumber: profile.houseNumber || '',
              landmark: profile.landmark || '',
              pincode: profile.pincode,
              mobile: profile.mobile
            };
            
            localStorage.setItem('shippingDetails', JSON.stringify(shippingDetails));
            
            // Show success message and proceed to payment
            toast.success('Using saved profile for shipping!', {
              style: {
                background: '#00ff00',
                color: '#000',
                fontWeight: 'bold',
                border: 'none',
              },
              duration: 1500,
            });
            
            // Proceed to payment after a short delay
            setTimeout(() => {
              onComplete();
            }, 1500);
            
            return;
          }
          
          // Profile exists but incomplete - auto-fill fields
          setUserName(profile.name || '');
          setState(profile.state || '');
          setDistrict(profile.district || '');
          setAddress(profile.address || '');
          setHouseNumber(profile.houseNumber || '');
          setLandmark(profile.landmark || '');
          setPincode(profile.pincode || '');
          
          if (profile.countryCode) {
            const country = countries.find(c => c.code === profile.countryCode);
            setSelectedCountry(country || null);
          }
          
          // Extract mobile number without dial code
          if (profile.mobile) {
            const mobileStr = profile.mobile.replace(/\s/g, '');
            const dialCode = profile.dialCode || '';
            const numberPart = mobileStr.replace(dialCode, '');
            setMobileNumber(numberPart);
          }
        } catch (error) {
          console.error('Error loading profile:', error);
        }
      }
    }
  }, [onComplete]);

  useEffect(() => {
    if (userName.trim() !== '' && selectedCountry !== null) {
      setShowExtraFields(true);
    } else {
      setShowExtraFields(false);
    }
  }, [userName, selectedCountry]);

  // Recalculate final total when coupon is applied/removed
  useEffect(() => {
    if (appliedCoupon) {
      let discount = 0;
      if (appliedCoupon.type === 'percentage') {
        discount = (cartTotal * appliedCoupon.discount) / 100;
      } else {
        discount = appliedCoupon.discount;
      }
      setFinalTotal(Math.max(0, cartTotal - discount));
    } else {
      setFinalTotal(cartTotal);
    }
  }, [appliedCoupon, cartTotal]);

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const countryCode = e.target.value;
    const country = countries.find(c => c.code === countryCode);
    setSelectedCountry(country || null);
    setMobileNumber('');
    setMobileError(false);
  };

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    if (selectedCountry && value.length <= selectedCountry.maxLength) {
      setMobileNumber(value);
      setMobileError(false);
    }
  };

  const handlePincodeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPincode(value);
    
    // Auto-fill when pincode length is sufficient
    if (value.length >= 4) {
      setIsLoadingPincode(true);
      
      try {
        const locationData = await lookupPincode(value);
        
        if (locationData.found) {
          setState(locationData.state);
          setDistrict(locationData.district);
          
          // Auto-select country if found
          const country = countries.find(c => c.code === locationData.country);
          if (country && !selectedCountry) {
            setSelectedCountry(country);
          }
          
          toast.success('Location auto-filled!', {
            style: {
              background: '#00ffff',
              color: '#000',
              fontWeight: 'bold',
              border: 'none',
            },
            duration: 1500,
          });
        }
      } catch (error) {
        console.error('Error looking up pincode:', error);
      } finally {
        setIsLoadingPincode(false);
      }
    }
  };

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    try {
      const coupons = JSON.parse(localStorage.getItem('coupons') || '[]');
      const coupon = coupons.find((c: Coupon) => c.code.toUpperCase() === couponCode.toUpperCase() && c.active);

      if (coupon) {
        setAppliedCoupon(coupon);
        toast.success(`Coupon applied! ${coupon.type === 'percentage' ? `${coupon.discount}% off` : `$${coupon.discount} off`}`, {
          style: {
            background: '#00ff00',
            color: '#000',
            fontWeight: 'bold',
            border: 'none',
          },
          duration: 2000,
        });
      } else {
        toast.error('Invalid or expired coupon code');
      }
    } catch (error) {
      console.error('Error applying coupon:', error);
      toast.error('Error applying coupon');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    toast.success('Coupon removed', {
      style: {
        background: '#00ffff',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
      duration: 1500,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!userName.trim()) {
      toast.error('Please enter your name.');
      return;
    }

    if (!selectedCountry) {
      toast.error('Please select a country.');
      return;
    }

    if (!mobileNumber || mobileNumber.length < 7 || mobileNumber.length > selectedCountry.maxLength) {
      setMobileError(true);
      toast.error('Invalid mobile number length.');
      return;
    }

    if (!state || !district || !address || !pincode) {
      toast.error('Please fill in all required fields.');
      return;
    }

    const shippingDetails = {
      name: userName,
      country: selectedCountry.name,
      countryCode: selectedCountry.code,
      state,
      district,
      address,
      houseNumber,
      landmark,
      pincode,
      mobile: `${selectedCountry.dialCode} ${mobileNumber}`
    };

    localStorage.setItem('shippingDetails', JSON.stringify(shippingDetails));
    
    // Save applied coupon for payment page
    if (appliedCoupon) {
      localStorage.setItem('appliedCoupon', JSON.stringify(appliedCoupon));
    } else {
      localStorage.removeItem('appliedCoupon');
    }
    
    onComplete();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-8 px-4">
      <div className="w-full max-w-6xl mx-auto bg-gradient-to-br from-gray-900/95 via-purple-900/30 to-gray-900/95 backdrop-blur-2xl rounded-3xl shadow-[0_0_60px_rgba(168,85,247,0.5),0_0_100px_rgba(0,255,255,0.2)] p-8 lg:p-10 border-2 border-purple-500/40 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
          <div className="absolute top-0 left-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        </div>

        <div className="relative z-10">
        {isAutoCheckingOut ? (
          <div className="text-center py-8 sm:py-12">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin shadow-[0_0_20px_rgba(0,255,255,0.8)]"></div>
            <h2 className="font-orbitron text-xl sm:text-2xl text-white mb-2 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">Processing Checkout</h2>
            <p className="font-inter text-sm sm:text-base text-gray-400">Using your saved profile information...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {/* Left: Shipping Form */}
            <div className="lg:col-span-2 order-2 lg:order-1">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 rounded-lg blur-xl"></div>
                <h2 className="relative font-orbitron text-3xl sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                  Shipping Details
                </h2>
              </div>

              {!hasCompleteProfile && (
                <div className="mb-6 p-5 bg-gradient-to-br from-cyan-900/20 via-blue-900/20 to-purple-900/20 backdrop-blur-xl border-2 border-cyan-400/40 rounded-2xl shadow-[0_0_25px_rgba(0,255,255,0.2)]">
                  <p className="text-cyan-300 font-inter text-sm flex items-start gap-3">
                    <span className="text-2xl">💡</span>
                    <span>
                      <strong className="text-cyan-400">Tip:</strong> Save your shipping details in your profile for faster checkout next time!
                    </span>
                  </p>
                </div>
              )}
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="relative">
                  <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">User Name</label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div>
                  <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">Select Country</label>
                  <select
                    value={selectedCountry?.code || ''}
                    onChange={handleCountryChange}
                    className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                    required
                  >
                    <option value="">Choose Country</option>
                    {countries.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={`space-y-6 transition-all duration-500 ${showExtraFields ? 'opacity-100 max-h-[2000px]' : 'opacity-0 max-h-0 overflow-hidden'}`}>
                  <div>
                    <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">Mobile Number</label>
                    <div className="flex">
                      <span className="inline-flex items-center px-4 bg-gradient-to-br from-gray-800/90 to-black/90 backdrop-blur-xl text-purple-300 border-2 border-r-0 border-purple-500/30 rounded-l-2xl font-rajdhani text-lg font-semibold">
                        {selectedCountry?.dialCode || '+1'}
                      </span>
                      <input
                        type="tel"
                        value={mobileNumber}
                        onChange={handleMobileChange}
                        className="flex-1 p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-r-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                        placeholder="Enter your mobile number"
                        required
                      />
                    </div>
                    {mobileError && (
                      <p className="mt-2 text-red-400 text-sm font-inter">Invalid mobile number length.</p>
                    )}
                  </div>

                  <div>
                    <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">
                      Pincode {isLoadingPincode && <span className="text-cyan-400 text-sm animate-pulse">(Looking up...)</span>}
                    </label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={handlePincodeChange}
                      className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                      placeholder="Enter pincode to auto-fill location"
                      maxLength={10}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">State</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                        placeholder="State Name"
                        required
                      />
                    </div>

                    <div>
                      <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">District</label>
                      <input
                        type="text"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                        placeholder="District Name"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">Address/Village/Street Name</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                      placeholder="Address/Village/Street Name"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">House Number</label>
                      <input
                        type="text"
                        value={houseNumber}
                        onChange={(e) => setHouseNumber(e.target.value)}
                        className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                        placeholder="House Number (Optional)"
                      />
                    </div>

                    <div>
                      <label className="block mb-3 font-rajdhani text-lg text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 font-semibold">Landmark</label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full p-4 bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-xl text-white border-2 border-purple-500/30 rounded-2xl focus:border-cyan-400 focus:shadow-[0_0_20px_rgba(0,255,255,0.4)] focus:outline-none transition-all font-inter text-lg"
                        placeholder="Landmark (Optional)"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button
                      type="button"
                      onClick={onBack}
                      className="w-full sm:flex-1 bg-gradient-to-r from-gray-800 to-gray-900 border-2 border-purple-500/40 text-white px-8 py-4 rounded-2xl transition-all duration-300 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(0,255,255,0.3)] font-rajdhani font-bold text-xl tracking-wide group"
                    >
                      <span className="flex items-center justify-center gap-2">
                        <span className="group-hover:-translate-x-1 transition-transform">←</span>
                        Back to Cart
                      </span>
                    </button>
                    <button
                      type="submit"
                      className="relative overflow-hidden w-full sm:flex-1 bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-600 text-white px-8 py-4 rounded-2xl transition-all duration-500 hover:shadow-[0_0_30px_rgba(168,85,247,0.6),0_0_60px_rgba(0,255,255,0.3)] font-rajdhani font-black text-xl tracking-wide group/btn"
                    >
                      <span className="relative z-10 flex items-center justify-center gap-3">
                        Proceed to Payment
                        <span className="transform group-hover/btn:translate-x-1 transition-transform">→</span>
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000"></div>
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Right: Order Summary & Coupon */}
            <div className="space-y-3 sm:space-y-4 order-1 lg:order-2">
              {/* Order Summary */}
              <div className="bg-gradient-to-br from-[#222] to-[#1a1a1a] rounded-lg sm:rounded-xl p-4 sm:p-5 border-2 border-cyan-400 shadow-[0_0_20px_rgba(0,255,255,0.4)] sticky top-4">
                <h3 className="font-rajdhani text-lg sm:text-xl text-cyan-400 mb-3 sm:mb-4 flex items-center gap-2 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">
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
                
                <div className="border-t-2 border-gray-600 pt-2 sm:pt-3 space-y-2">
                  <div className="flex justify-between font-inter text-xs sm:text-sm">
                    <span className="text-gray-300">Subtotal:</span>
                    <span className="text-white">${cartTotal.toFixed(2)}</span>
                  </div>
                  
                  {appliedCoupon && (
                    <div className="flex justify-between font-inter text-xs sm:text-sm text-green-400">
                      <span className="truncate pr-2">Discount ({appliedCoupon.code}):</span>
                      <span className="whitespace-nowrap">
                        -{appliedCoupon.type === 'percentage' 
                          ? `${appliedCoupon.discount}%` 
                          : `$${appliedCoupon.discount.toFixed(2)}`}
                      </span>
                    </div>
                  )}
                  
                  <div className="flex justify-between font-rajdhani text-base sm:text-lg border-t-2 border-gray-600 pt-2">
                    <span className="text-white">Total:</span>
                    <span className="text-cyan-400 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">${finalTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Coupon Section */}
              <div className="bg-gradient-to-br from-[#222] to-[#1a1a1a] rounded-lg sm:rounded-xl p-4 sm:p-5 border-2 border-red-600 shadow-[0_0_20px_rgba(255,0,0,0.4)]">
                <h3 className="font-rajdhani text-lg sm:text-xl text-red-400 mb-3 sm:mb-4 flex items-center gap-2 drop-shadow-[0_0_10px_rgba(255,100,103,0.8)]">
                  <Tag className="w-4 h-4 sm:w-5 sm:h-5" />
                  Apply Coupon (Optional)
                </h3>
                
                {appliedCoupon ? (
                  <div className="bg-green-900/30 border-2 border-green-400 rounded-lg p-3 sm:p-4 shadow-[0_0_15px_rgba(0,255,100,0.3)]">
                    <div className="flex justify-between items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-rajdhani text-sm sm:text-base text-green-400 truncate">Code: {appliedCoupon.code}</p>
                        <p className="font-inter text-xs sm:text-sm text-gray-300">
                          {appliedCoupon.type === 'percentage' 
                            ? `${appliedCoupon.discount}% discount` 
                            : `$${appliedCoupon.discount} off`}
                        </p>
                      </div>
                      <button
                        onClick={handleRemoveCoupon}
                        className="text-red-400 hover:text-red-300 transition-colors flex-shrink-0 hover:scale-110 active:scale-95"
                        aria-label="Remove coupon"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 sm:space-y-3">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      className="w-full p-2.5 sm:p-3 text-sm sm:text-base bg-[#333] text-white border-2 border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                      placeholder="Enter coupon code"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="w-full bg-gradient-to-r from-red-600 to-orange-500 text-white px-4 py-2 sm:py-2.5 rounded-lg font-rajdhani text-sm sm:text-base tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black hover:shadow-[0_0_15px_rgba(0,255,255,0.8)] active:scale-95 border-2 border-red-500 hover:border-cyan-400"
                    >
                      Apply Coupon
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}