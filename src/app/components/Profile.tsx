import { useState, useEffect } from 'react';
import { User, MapPin, Phone, Camera, Upload, Link as LinkIcon, X } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { lookupPincode } from '../utils/pincodeService';
import { useAuth } from '../../hooks/useAuth';
import { getProfile, fromUserProfile, updateProfile, toUpdateParams } from '../../services/profileService';

interface ProfileProps {
  onBack: () => void;
}

interface CountryData {
  name: string;
  code: string;
  dialCode: string;
  maxLength: number;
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

export function Profile({ onBack }: ProfileProps) {
  const { user } = useAuth();
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryData | null>(null);
  const [mobileNumber, setMobileNumber] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [mobileError, setMobileError] = useState(false);
  const [isLoadingPincode, setIsLoadingPincode] = useState(false);
  
  // Profile Picture States
  const [profilePicture, setProfilePicture] = useState('');
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  // Default Avatar Options
  const defaultAvatars = [
    'https://i.pravatar.cc/150?img=1',
    'https://i.pravatar.cc/150?img=2',
    'https://i.pravatar.cc/150?img=3',
    'https://i.pravatar.cc/150?img=4',
    'https://i.pravatar.cc/150?img=5',
    'https://i.pravatar.cc/150?img=6',
    'https://i.pravatar.cc/150?img=7',
    'https://i.pravatar.cc/150?img=8',
    'https://i.pravatar.cc/150?img=12',
    'https://i.pravatar.cc/150?img=13',
    'https://i.pravatar.cc/150?img=14',
    'https://i.pravatar.cc/150?img=15',
  ];

  useEffect(() => {
    // ── Supabase-first load ───────────────────────────────────────────────────
    // If an authenticated Supabase session exists, fetch the profile row and
    // populate state via fromUserProfile(). Email comes directly from the Auth
    // user object — it is never read from localStorage['users'] in this path.
    //
    // If getProfile() returns null (RLS error, no row yet, network failure),
    // the code falls through to the existing localStorage fallback below so the
    // component continues to work during the migration.

    if (user) {
      // Email from Supabase Auth — the definitive source
      setEmail(user.email ?? '');

      getProfile(user.id).then(supabaseProfile => {
        if (supabaseProfile) {
          const f = fromUserProfile(supabaseProfile);
          setUserName(f.name);
          setProfilePicture(f.profilePicture ?? '');
          setState(f.state ?? '');
          setDistrict(f.district ?? '');
          setAddress(f.address ?? '');
          setHouseNumber(f.houseNumber ?? '');
          setLandmark(f.landmark ?? '');
          setPincode(f.pincode ?? '');

          // Resolve country object from the stored country_code
          if (f.countryCode) {
            const country = countries.find(c => c.code === f.countryCode);
            setSelectedCountry(country ?? null);
          }

          // Strip dial code from the stored phone to get bare digits
          if (f.phone) {
            const dialCode = countries.find(c => c.code === f.countryCode)?.dialCode ?? '';
            const bare = f.phone.replace(/\s/g, '').replace(dialCode, '');
            setMobileNumber(bare);
          }

          // Supabase load succeeded — skip localStorage fallback
          return;
        }

        // Supabase returned null — fall through to localStorage fallback
        loadFromLocalStorage();
      });

      return; // Effect cleanup — localStorage path runs inside the promise above
    }

    // ── localStorage fallback ─────────────────────────────────────────────────
    // Runs when there is no Supabase session (pre-auth or auth migration in
    // progress). Preserves full backward compatibility with Checkout, UserMenu,
    // and App.tsx which still depend on these keys.
    loadFromLocalStorage();

    function loadFromLocalStorage() {
      const username = localStorage.getItem('username');
      const userId = localStorage.getItem('currentUserId');
      const savedProfile = localStorage.getItem('userProfile');

      if (username) {
        setUserName(username);
      }

      // Get user data from registration - ALWAYS auto-fill email and phone
      if (userId) {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const currentUser = users.find((u: any) => u.id === userId);

        if (currentUser) {
          // Auto-fill email from registration data - THIS IS THE SOURCE OF TRUTH
          if (currentUser.email) {
            setEmail(currentUser.email);
          }

          // Auto-fill phone and detect country from registration data (only if phone exists)
          if (currentUser.phone && currentUser.phone.trim() !== '') {
            let detectedCountry: CountryData | null = null;
            let phoneNumber = currentUser.phone;

            // Detect country from phone number format
            if (currentUser.phone.startsWith('+91')) {
              detectedCountry = countries.find(c => c.code === 'IN') || null;
              phoneNumber = currentUser.phone.replace('+91', '').trim();
            } else if (currentUser.phone.startsWith('+1')) {
              detectedCountry = countries.find(c => c.code === 'US') || null;
              phoneNumber = currentUser.phone.replace('+1', '').trim();
            } else if (currentUser.phone.startsWith('+44')) {
              detectedCountry = countries.find(c => c.code === 'UK') || null;
              phoneNumber = currentUser.phone.replace('+44', '').trim();
            } else if (currentUser.phone.startsWith('+61')) {
              detectedCountry = countries.find(c => c.code === 'AU') || null;
              phoneNumber = currentUser.phone.replace('+61', '').trim();
            } else if (currentUser.phone.startsWith('+49')) {
              detectedCountry = countries.find(c => c.code === 'DE') || null;
              phoneNumber = currentUser.phone.replace('+49', '').trim();
            } else if (currentUser.phone.startsWith('+33')) {
              detectedCountry = countries.find(c => c.code === 'FR') || null;
              phoneNumber = currentUser.phone.replace('+33', '').trim();
            } else if (currentUser.phone.startsWith('+81')) {
              detectedCountry = countries.find(c => c.code === 'JP') || null;
              phoneNumber = currentUser.phone.replace('+81', '').trim();
            } else if (currentUser.phone.startsWith('+55')) {
              detectedCountry = countries.find(c => c.code === 'BR') || null;
              phoneNumber = currentUser.phone.replace('+55', '').trim();
            } else if (currentUser.phone.startsWith('+27')) {
              detectedCountry = countries.find(c => c.code === 'ZA') || null;
              phoneNumber = currentUser.phone.replace('+27', '').trim();
            } else {
              // No country code detected, use the number as-is
              phoneNumber = currentUser.phone;
            }

            if (detectedCountry) {
              setSelectedCountry(detectedCountry);
            }
            setMobileNumber(phoneNumber);
          }
        }
      }

      // Load saved profile and override with saved data (EXCEPT email)
      if (savedProfile) {
        try {
          const profile = JSON.parse(savedProfile);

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

          if (profile.mobile) {
            const mobileStr = profile.mobile.replace(/\s/g, '');
            const dialCode = profile.dialCode || '';
            const numberPart = mobileStr.replace(dialCode, '');
            setMobileNumber(numberPart);
          }

          if (profile.profilePicture) {
            setProfilePicture(profile.profilePicture);
          }
        } catch (error) {
          console.error('Error loading profile:', error);
        }
      }
    }
  }, [user]);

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
    
    // Auto-fill when pincode length is sufficient (4-10 digits depending on country)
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ── Validation (unchanged) ────────────────────────────────────────────────

    if (!userName.trim()) {
      toast.error('Please enter your name.');
      return;
    }

    if (mobileNumber && selectedCountry) {
      if (mobileNumber.length < 7 || mobileNumber.length > selectedCountry.maxLength) {
        setMobileError(true);
        toast.error('Invalid mobile number length.');
        return;
      }
    }

    // ── Build frontend profile object (unchanged shape) ───────────────────────

    const profileData = {
      name: userName,
      email,
      country: selectedCountry?.name || '',
      countryCode: selectedCountry?.code || '',
      dialCode: selectedCountry?.dialCode || '',
      state,
      district,
      address,
      houseNumber,
      landmark,
      pincode,
      mobile: selectedCountry && mobileNumber ? `${selectedCountry.dialCode}${mobileNumber}` : '',
      profilePicture,
    };

    // ── Supabase update (primary write) ───────────────────────────────────────
    // Only if an authenticated session exists. toUpdateParams() handles all key
    // renames (name→full_name, houseNumber→house_no, profilePicture→avatar_url).

    if (user) {
      const params = toUpdateParams(profileData);
      const saved = await updateProfile(user.id, params);

      if (!saved) {
        toast.error('Failed to save profile. Please try again.', {
          style: { background: '#ff0000', color: '#fff', fontWeight: 'bold', border: 'none' },
        });
        // Form stays open; localStorage is NOT written
        return;
      }
    }

    // ── Compatibility bridge (runs only after Supabase succeeds, or when no session) ──
    // These writes keep Checkout.tsx, UserMenu.tsx, and App.tsx working while
    // they still read from localStorage.

    localStorage.setItem('userProfile', JSON.stringify(profileData));
    localStorage.setItem('username', userName);

    // Dispatch event so UserMenu re-reads the avatar without a page reload
    window.dispatchEvent(new Event('profileUpdated'));

    // Update the user record in localStorage for admin panel visibility
    const userId = localStorage.getItem('currentUserId');
    if (userId) {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const userIndex = users.findIndex((u: any) => u.id === userId);

      if (userIndex !== -1) {
        users[userIndex] = {
          ...users[userIndex],
          username: userName,
          email: email || users[userIndex].email,
          phone: profileData.mobile || users[userIndex].phone,
          profile: profileData,
          lastUpdated: new Date().toISOString(),
        };

        localStorage.setItem('users', JSON.stringify(users));

        const logs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
        logs.push({
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          type: 'profile_update',
          description: `User ${userName} updated their profile`,
          user: userName,
        });
        localStorage.setItem('adminLogs', JSON.stringify(logs));
      }
    }

    toast.success('Profile saved successfully!', {
      style: { background: '#00ff00', color: '#000', fontWeight: 'bold', border: 'none' },
      duration: 2000,
    });

    onBack();
  };

  const handleAvatarClick = () => {
    setShowAvatarModal(true);
  };

  const handleAvatarClose = () => {
    setShowAvatarModal(false);
    setShowUrlInput(false);
  };

  const handleAvatarSelect = (url: string) => {
    setProfilePicture(url);
    setShowAvatarModal(false);
  };

  const handleUrlInput = () => {
    setShowUrlInput(true);
  };

  const handleImageUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageUrl(e.target.value);
  };

  const handleImageUrlSubmit = () => {
    if (imageUrl) {
      setProfilePicture(imageUrl);
      setShowAvatarModal(false);
      setShowUrlInput(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-8 px-4">
      <div className="container mx-auto max-w-4xl">
        <div className="bg-[#1a1a1a] rounded-2xl shadow-[0_0_15px_rgba(255,0,0,0.7)] p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-red-600 to-cyan-400 rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="font-orbitron text-3xl text-white">My Profile</h2>
                <p className="text-gray-400 font-inter text-sm mt-1">Manage your account and shipping details</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Profile Picture Section */}
            <div className="bg-[#222] rounded-xl p-6 border border-cyan-400">
              <h3 className="font-rajdhani text-xl text-cyan-400 mb-4 flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Profile Picture
              </h3>
              
              <div className="flex items-center gap-6">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-full border-4 border-cyan-400 overflow-hidden bg-[#333] flex items-center justify-center">
                    {profilePicture ? (
                      <img
                        src={profilePicture}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
                        }}
                      />
                    ) : (
                      <User className="w-16 h-16 text-gray-500" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleAvatarClick}
                    className="absolute bottom-0 right-0 bg-gradient-to-r from-red-600 to-cyan-400 p-2 rounded-full hover:scale-110 transition-transform shadow-lg border-2 border-white"
                  >
                    <Camera className="w-5 h-5 text-white" />
                  </button>
                </div>
                
                <div className="flex-1">
                  <p className="text-white font-rajdhani text-lg mb-2">Update Your Profile Picture</p>
                  <p className="text-gray-400 font-inter text-sm mb-4">
                    Choose from our avatar gallery or use a custom image URL
                  </p>
                  <button
                    type="button"
                    onClick={handleAvatarClick}
                    className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-6 py-2 rounded-lg font-rajdhani font-semibold transition-all hover:scale-105 hover:shadow-[0_0_15px_rgba(0,255,255,0.7)]"
                  >
                    Change Picture
                  </button>
                </div>
              </div>
            </div>

            {/* Personal Information Section */}
            <div className="bg-[#222] rounded-xl p-6 border border-red-600">
              <h3 className="font-rajdhani text-xl text-cyan-400 mb-4 flex items-center gap-2">
                <User className="w-5 h-5" />
                Personal Information
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">Full Name</label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="Enter your name"
                    required
                  />
                </div>

                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">
                    Email Address
                    <span className="text-gray-400 text-sm ml-2"> (from registration)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    readOnly
                    className="w-full p-3 bg-[#2a2a2a] text-gray-300 border border-gray-600 rounded-lg cursor-not-allowed font-inter"
                    placeholder="your.email@example.com"
                  />
                  <p className="text-gray-500 text-xs mt-1 font-inter">
                    Email cannot be changed. It matches your registration email.
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Information Section */}
            <div className="bg-[#222] rounded-xl p-6 border border-red-600">
              <h3 className="font-rajdhani text-xl text-cyan-400 mb-4 flex items-center gap-2">
                <Phone className="w-5 h-5" />
                Contact Information
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">Country</label>
                  <select
                    value={selectedCountry?.code || ''}
                    onChange={handleCountryChange}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                  >
                    <option value="">Choose Country</option>
                    {countries.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">Mobile Number</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-4 bg-[#444] text-white border border-r-0 border-red-600 rounded-l-lg font-rajdhani text-lg">
                      {selectedCountry?.dialCode || '+'}
                    </span>
                    <input
                      type="tel"
                      value={mobileNumber}
                      onChange={handleMobileChange}
                      className="flex-1 p-3 bg-[#333] text-white border border-red-600 rounded-r-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                      placeholder="Mobile number"
                    />
                  </div>
                  {mobileError && (
                    <p className="mt-1 text-red-500 text-sm font-inter">Invalid mobile number length.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Shipping Address Section */}
            <div className="bg-[#222] rounded-xl p-6 border border-red-600">
              <h3 className="font-rajdhani text-xl text-cyan-400 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Shipping Address
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="State Name"
                  />
                </div>

                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">District</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="District Name"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block mb-2 font-rajdhani text-lg text-white">Address/Village/Street Name</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="Address/Village/Street Name"
                  />
                </div>

                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">House Number</label>
                  <input
                    type="text"
                    value={houseNumber}
                    onChange={(e) => setHouseNumber(e.target.value)}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="House Number"
                  />
                </div>

                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">Landmark</label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="Landmark"
                  />
                </div>

                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">Pincode</label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={handlePincodeChange}
                    className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="Pincode"
                    maxLength={10}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={onBack}
                className="flex-1 bg-gray-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:bg-gray-700 hover:scale-105"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black hover:scale-105"
              >
                Save Profile
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Avatar Selection Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] rounded-2xl border-2 border-cyan-400 shadow-[0_0_30px_rgba(0,255,255,0.7)] w-full max-w-3xl p-8 relative">
            <button
              onClick={handleAvatarClose}
              className="absolute -top-4 -right-4 text-white hover:text-cyan-400 transition-all z-50 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-full p-3 shadow-lg hover:shadow-[0_0_20px_rgba(0,255,255,0.8)] hover:scale-110 border-2 border-white"
              aria-label="Close"
            >
              <X size={24} />
            </button>

            <h3 className="font-orbitron text-2xl text-white mb-6 flex items-center gap-2">
              <Camera className="w-6 h-6 text-cyan-400" />
              Choose Profile Picture
            </h3>

            {!showUrlInput ? (
              <>
                <div className="grid grid-cols-4 md:grid-cols-6 gap-4 mb-6">
                  {defaultAvatars.map((avatar, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleAvatarSelect(avatar)}
                      className="w-full aspect-square rounded-full border-4 border-transparent hover:border-cyan-400 transition-all overflow-hidden group"
                    >
                      <img
                        src={avatar}
                        alt={`Avatar ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                      />
                    </button>
                  ))}
                </div>

                <div className="border-t border-gray-700 pt-4">
                  <button
                    type="button"
                    onClick={handleUrlInput}
                    className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg transition-all hover:scale-105 hover:shadow-[0_0_15px_rgba(0,255,255,0.7)] flex items-center justify-center gap-2"
                  >
                    <LinkIcon className="w-5 h-5" />
                    Use Custom Image URL
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block mb-2 font-rajdhani text-lg text-white">
                    Image URL
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={handleImageUrlChange}
                    className="w-full p-3 bg-[#333] text-white border border-cyan-400 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>

                {imageUrl && (
                  <div className="flex justify-center">
                    <div className="w-32 h-32 rounded-full border-4 border-cyan-400 overflow-hidden bg-[#333]">
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setShowUrlInput(false)}
                    className="flex-1 bg-gray-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg transition-all hover:bg-gray-700"
                  >
                    Back to Avatars
                  </button>
                  <button
                    type="button"
                    onClick={handleImageUrlSubmit}
                    className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg transition-all hover:scale-105 hover:shadow-[0_0_15px_rgba(0,255,255,0.7)]"
                  >
                    Set Picture
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}