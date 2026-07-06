import React, { useState, useEffect } from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { ShoppingCart, Gamepad2, LogIn, Menu, X, User, Shield } from 'lucide-react';
import { Shop } from './components/Shop';
import { Cart } from './components/Cart';
import { AboutUs } from './components/AboutUs';
import { Checkout } from './components/Checkout';
import { Payment } from './components/Payment';
import { ProductDetailsModal } from './components/ProductDetailsModal';
import { Profile } from './components/Profile';
import { MyOrders } from './components/MyOrders';
import { CouponManagement } from './components/CouponManagement';
import { AdminLoginSecure } from './components/AdminLoginSecure';
import { AdminDashboard, type AdminSection } from './components/AdminDashboard';
import { ProductManagement } from './components/ProductManagement';
import { CatalogTable } from './components/CatalogTable';
import { OrderManagement } from './components/OrderManagement';
import { AdminLogs } from './components/AdminLogs';
import { UserManagement } from './components/UserManagement';
import { DatabaseManagement } from './components/DatabaseManagement';
import { OrderCalendar } from './components/OrderCalendar';
import { SecurityDashboard } from './components/SecurityDashboard';
import { AI_AGENT_PENDING_PRODUCTS } from './components/AI_AGENT_PENDING_PRODUCTS';
import { ProductVerification } from './components/ProductVerification';
import { ProductRepairEngine } from './components/ProductRepairEngine';
import { BatchRepairWorkflow } from './components/BatchRepairWorkflow';
import { AIOperations } from './components/AIOperations';
import { Login } from './components/Login';
import { Signup } from './components/Signup';
import { UserMenu } from './components/UserMenu';
import { CountdownTimer } from './components/CountdownTimer';
import { ProductCard } from './components/ProductCard';
import { BrandProducts } from './components/BrandProducts';
import { toast, Toaster } from 'sonner@2.0.3';
import { validateAdminSession } from './utils/adminSecurity';

type Page =
  | 'home' | 'shop' | 'about' | 'checkout' | 'payment' | 'profile' | 'myOrders'
  // Admin — catalog
  | 'admin' | 'catalogTable' | 'productManagement' | 'orderManagement' | 'adminLogs'
  | 'couponManagement' | 'userManagement' | 'databaseManagement'
  // Admin — system
  | 'calendar' | 'security' | 'aiDiscovery' | 'productVerification'
  // Admin — AI
  | 'repairEngine' | 'batchRepair' | 'aiOperations';

type AccessMode = 'user' | 'admin' | null;

interface Product {
  name: string;
  price?: number;
  img: string;
  category: string;
  description: string;
}

export default function App() {
  const [accessMode, setAccessMode] = useState<AccessMode>(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showProductDetails, setShowProductDetails] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartItemCount, setCartItemCount] = useState(0);
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [shopCategory, setShopCategory] = useState<string>('');
  const [shopBrand, setShopBrand] = useState<string>('');
  const [logoClickCount, setLogoClickCount] = useState(0);
  const [selectedHomeBrand, setSelectedHomeBrand] = useState<string | null>(null);

  useEffect(() => {
    const loggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const adminLoggedIn = localStorage.getItem('isAdmin') === 'true';
    
    // Prevent both from being active at the same time
    if (adminLoggedIn && loggedIn) {
      // Admin takes priority - clear user session
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('username');
    }
    
    // Determine access mode
    if (adminLoggedIn) {
      setAccessMode('admin');
      setCurrentPage('admin');
    } else if (loggedIn) {
      setAccessMode('user');
    } else {
      setAccessMode(null);
    }
    
    updateCartCount();
  }, []);

  const updateCartCount = () => {
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      setCartItemCount(Array.isArray(cart) ? cart.length : 0);
    } catch {
      setCartItemCount(0);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('username');
    localStorage.removeItem('currentUserId');
    setAccessMode(null);
    setCurrentPage('home');
    toast.success('Logged out successfully!', {
      style: {
        background: '#00ffff',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
      duration: 2000,
    });
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('adminSession');
    setAccessMode(null);
    setCurrentPage('home');
    toast.success('Admin logged out successfully!', {
      style: {
        background: '#ff0000',
        color: '#fff',
        fontWeight: 'bold',
        border: 'none',
      },
      duration: 2000,
    });
  };

  const handleAdminLoginSuccess = () => {
    // Clear any user session before admin login
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('username');
    localStorage.removeItem('currentUserId');
    
    setAccessMode('admin');
    setShowAdminLogin(false);
    setCurrentPage('admin');
  };

  const handleLoginSuccess = (username: string) => {
    // Clear any admin session before user login
    const isAdmin = localStorage.getItem('isAdmin') === 'true';
    if (isAdmin) {
      toast.error('Please logout from admin panel first!', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
        duration: 3000,
      });
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('username');
      localStorage.removeItem('currentUserId');
      return;
    }
    
    setAccessMode('user');
    setShowLogin(false);
  };

  const handleSignupSuccess = (username: string) => {
    // Clear any admin session before user signup
    const isAdmin = localStorage.getItem('isAdmin') === 'true';
    if (isAdmin) {
      toast.error('Please logout from admin panel first!', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
        duration: 3000,
      });
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('username');
      localStorage.removeItem('currentUserId');
      return;
    }
    
    setAccessMode('user');
    setShowSignup(false);
  };

  const handleOpenLogin = () => {
    if (accessMode === 'admin') {
      toast.error('Please logout from admin panel first!', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
        duration: 3000,
      });
      return;
    }
    setShowLogin(true);
  };

  const handleOpenSignup = () => {
    if (accessMode === 'admin') {
      toast.error('Please logout from admin panel first!', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
        duration: 3000,
      });
      return;
    }
    setShowSignup(true);
  };

  const handleSwitchToSignup = () => {
    setShowLogin(false);
    setShowSignup(true);
  };

  const handleSwitchToLogin = () => {
    setShowSignup(false);
    setShowLogin(true);
  };

  const handleAddToCart = (item: { id?: string; name: string; price: number; quantity?: number }) => {
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      
      // **FIX: Check if item already exists in cart**
      const existingItemIndex = cart.findIndex((cartItem: any) => 
        cartItem.id === item.id || (cartItem.name === item.name && cartItem.price === item.price)
      );
      
      if (existingItemIndex !== -1) {
        // Item exists, increase quantity
        cart[existingItemIndex].quantity = (cart[existingItemIndex].quantity || 1) + 1;
        toast.success(`${item.name} quantity increased in cart!`, {
          style: {
            background: '#00ff00',
            color: '#000',
            fontWeight: 'bold',
            border: 'none',
          },
          duration: 2000,
        });
      } else {
        // New item, add to cart
        cart.push({ ...item, quantity: item.quantity || 1 });
        toast.success(`${item.name} added to cart!`, {
          style: {
            background: '#00ff00',
            color: '#000',
            fontWeight: 'bold',
            border: 'none',
          },
          duration: 2000,
        });
      }
      
      localStorage.setItem('cart', JSON.stringify(cart));
      updateCartCount();
      
      // **FIX: Trigger cart updated event**
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.error('Failed to add item to cart');
    }
  };

  const handleCartClose = () => {
    setShowCart(false);
    updateCartCount();
  };

  const handleCheckout = () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    if (cart.length === 0) {
      toast.error('Your cart is empty. Add items before checkout.');
      return;
    }
    setCurrentPage('checkout');
  };

  const handleCheckoutComplete = () => {
    setCurrentPage('payment');
  };

  const handleCheckoutBack = () => {
    setCurrentPage('home');
    setShowCart(true);
  };

  const handlePaymentComplete = () => {
    setCurrentPage('home');
    updateCartCount();
    toast.success('Order placed successfully! Thank you for your purchase.', {
      style: {
        background: '#00ff00',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
      duration: 3000,
    });
  };

  const handlePaymentBack = () => {
    setCurrentPage('checkout');
  };

  const handleShopNow = (product: Product) => {
    const categoryMap: { [key: string]: string } = {
      'Peripherals': 'Keyboards',
      'Audio': 'Headsets'
    };
    
    let targetCategory = '';
    if (product.name.toLowerCase().includes('keyboard')) {
      targetCategory = 'Keyboards';
    } else if (product.name.toLowerCase().includes('mouse')) {
      targetCategory = 'Mouses';
    } else if (product.name.toLowerCase().includes('headset')) {
      targetCategory = 'Headsets';
    } else {
      targetCategory = categoryMap[product.category] || '';
    }
    
    setShopCategory(targetCategory);
    setCurrentPage('shop');
  };

  const handleCloseProductDetails = () => {
    setShowProductDetails(false);
    setSelectedProduct(null);
  };

  const handleAdminNavigate = (section: AdminSection) => {
    if (section === 'products') {
      setCurrentPage('catalogTable');
    } else if (section === 'orders') {
      setCurrentPage('orderManagement');
    } else if (section === 'logs') {
      setCurrentPage('adminLogs');
    } else if (section === 'coupons') {
      setCurrentPage('couponManagement');
    } else if (section === 'users') {
      setCurrentPage('userManagement');
    } else if (section === 'database') {
      setCurrentPage('databaseManagement');
    } else if (section === 'calendar') {
      setCurrentPage('calendar');
    } else if (section === 'security') {
      setCurrentPage('security');
    } else if (section === 'batch-repair') {
      setCurrentPage('batchRepair');
    } else if (section === 'ai-operations') {
      setCurrentPage('aiOperations');
    } else if (section === 'categories' || section === 'emails' || section === 'settings') {
      // Dedicated pages coming in Phase 2/4
      setCurrentPage('admin');
    } else {
      setCurrentPage('admin');
    }
  };

  const handleLogoClick = () => {
    if (accessMode === 'admin') {
      setCurrentPage('admin');
      return;
    }
    
    setLogoClickCount(prev => prev + 1);
    if (logoClickCount + 1 === 3) {
      setShowAdminLogin(true);
      setLogoClickCount(0);
    }
    setTimeout(() => setLogoClickCount(0), 2000);
    setCurrentPage('home');
  };

  const products = [
    {
      title: 'Gaming Keyboard',
      description: 'High-performance mechanical keyboard with RGB lighting.',
      imageUrl: 'https://images.unsplash.com/photo-1643869094397-962f806fe3ab?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBrZXlib2FyZCUyMFJHQnxlbnwxfHx8fDE3NjExNTEyOTV8MA&ixlib=rb-4.1.0&q=80&w=1080',
      category: 'Peripherals',
    },
    {
      title: 'Gaming Mouse',
      description: 'Ultra-responsive gaming mouse with precision tracking.',
      imageUrl: 'https://images.unsplash.com/photo-1628832307345-7404b47f1751?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBtb3VzZXxlbnwxfHx8fDE3NjExNTQ5MTZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
      category: 'Peripherals',
    },
    {
      title: 'Gaming Headset',
      description: 'Surround sound headset for the best immersive experience.',
      imageUrl: 'https://images.unsplash.com/photo-1677086813101-496781a0f327?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBoZWFkc2V0fGVufDF8fHx8MTc2MTE4MDkxMXww&ixlib=rb-4.1.0&q=80&w=1080',
      category: 'Audio',
    },
  ];

  // Render Admin Interface
  if (accessMode === 'admin') {
    return (
      <AuthProvider>
      <div className="min-h-screen bg-[#0a0a0a] text-white">
        {/* Admin Navigation */}
        <nav className="bg-gradient-to-r from-red-900 to-red-700 shadow-[0_0_20px_rgba(255,0,0,0.8)] sticky top-0 z-[100]">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between py-4">
              <button
                onClick={handleLogoClick}
                className="text-white no-underline flex items-center gap-2 group"
              >
                <Shield className="w-8 h-8 text-yellow-400 group-hover:text-cyan-400 transition-colors animate-pulse" />
                <span className="font-orbitron text-xl font-semibold tracking-wide group-hover:text-cyan-400 transition-colors">
                  ADMIN PANEL
                </span>
              </button>

              <div className="flex items-center gap-4">
                <div className="hidden md:block px-4 py-2 bg-red-950 rounded-lg border border-yellow-400">
                  <span className="font-rajdhani text-sm text-yellow-400 font-semibold">⚠️ ADMIN MODE ACTIVE</span>
                </div>
              </div>
            </div>
          </div>
        </nav>

        {/* Admin Page Content */}
        {currentPage === 'admin' ? (
          <AdminDashboard onLogout={handleAdminLogout} onNavigate={handleAdminNavigate} />
        ) : currentPage === 'catalogTable' ? (
          <CatalogTable onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'productManagement' ? (
          <ProductManagement onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'orderManagement' ? (
          <OrderManagement onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'adminLogs' ? (
          <AdminLogs onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'couponManagement' ? (
          <CouponManagement onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'userManagement' ? (
          <UserManagement onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'databaseManagement' ? (
          <DatabaseManagement onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'calendar' ? (
          <OrderCalendar onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'security' ? (
          <SecurityDashboard onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'aiDiscovery' ? (
          <AI_AGENT_PENDING_PRODUCTS onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'productVerification' ? (
          <ProductVerification onBack={() => setCurrentPage('admin')} onOpenRepairEngine={() => setCurrentPage('repairEngine')} />
        ) : currentPage === 'repairEngine' ? (
          <ProductRepairEngine onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'batchRepair' ? (
          <BatchRepairWorkflow onBack={() => setCurrentPage('admin')} />
        ) : currentPage === 'aiOperations' ? (
          <AIOperations onBack={() => setCurrentPage('admin')} />
        ) : (
          <AdminDashboard onLogout={handleAdminLogout} onNavigate={handleAdminNavigate} />
        )}

        {/* Admin Footer */}
        <footer className="bg-gradient-to-r from-red-900 to-red-700 text-white text-center py-4 mt-5">
          <p className="font-inter text-sm flex items-center justify-center gap-2">
            <Shield className="w-4 h-4 text-yellow-400" />
            <span>&copy; 2025 Gaming Gear Store - Admin Panel (Secure Access)</span>
          </p>
        </footer>

        {/* Toast Notifications for Admin */}
        <Toaster position="bottom-right" />
      </div>
      </AuthProvider>
    );
  }

  // Render User Interface
  return (
    <AuthProvider>
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* User Navigation */}
      <nav className="bg-[#111] shadow-[0_0_15px_rgba(255,0,0,0.5)] sticky top-0 z-[100]">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between py-4">
            <button
              onClick={handleLogoClick}
              className="text-white no-underline flex items-center gap-2 group"
            >
              <Gamepad2 className="w-8 h-8 text-red-600 group-hover:text-cyan-400 transition-colors" />
              <span className="font-orbitron text-xl font-semibold tracking-wide group-hover:text-cyan-400 transition-colors">Gaming Gear</span>
            </button>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-6">
              <button
                onClick={() => setCurrentPage('home')}
                className={`hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg ${
                  currentPage === 'home' ? 'text-cyan-400' : 'text-white'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => {
                  setShopCategory('');
                  setShopBrand('');
                  setCurrentPage('shop');
                }}
                className={`hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg ${
                  currentPage === 'shop' ? 'text-cyan-400' : 'text-white'
                }`}
              >
                Shop
              </button>
              <button
                onClick={() => setShowCart(true)}
                className="text-white hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg relative flex items-center gap-2"
              >
                <ShoppingCart size={20} />
                Cart
                {cartItemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {cartItemCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setCurrentPage('about')}
                className={`hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg ${
                  currentPage === 'about' ? 'text-cyan-400' : 'text-white'
                }`}
              >
                About Us
              </button>
              
              {/* User Login/Profile */}
              {accessMode === 'user' ? (
                <UserMenu
                  onProfile={() => setCurrentPage('profile')}
                  onMyOrders={() => setCurrentPage('myOrders')}
                  onLogout={handleLogout}
                />
              ) : (
                <button
                  onClick={handleOpenLogin}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 shadow-[0_0_15px_rgba(0,100,255,0.5)]"
                >
                  <LogIn size={18} />
                  <span className="font-rajdhani font-semibold">Login</span>
                </button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden text-white"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden pb-4 flex flex-col space-y-2">
              <button
                onClick={() => {
                  setCurrentPage('home');
                  setMobileMenuOpen(false);
                }}
                className={`hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg text-left ${
                  currentPage === 'home' ? 'text-cyan-400' : 'text-white'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => {
                  setShopCategory('');
                  setShopBrand('');
                  setCurrentPage('shop');
                  setMobileMenuOpen(false);
                }}
                className={`hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg text-left ${
                  currentPage === 'shop' ? 'text-cyan-400' : 'text-white'
                }`}
              >
                Shop
              </button>
              <button
                onClick={() => {
                  setShowCart(true);
                  setMobileMenuOpen(false);
                }}
                className="text-white hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg text-left flex items-center gap-2"
              >
                <ShoppingCart size={20} />
                Cart
                {cartItemCount > 0 && (
                  <span className="bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {cartItemCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  setCurrentPage('about');
                  setMobileMenuOpen(false);
                }}
                className={`hover:text-cyan-400 transition-colors font-rajdhani font-medium text-lg text-left ${
                  currentPage === 'about' ? 'text-cyan-400' : 'text-white'
                }`}
              >
                About Us
              </button>
              
              {/* User Login/Profile for Mobile */}
              {accessMode === 'user' ? (
                <>
                  <button
                    onClick={() => {
                      setCurrentPage('profile');
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 transition-all duration-300 shadow-[0_0_15px_rgba(0,255,255,0.5)]"
                  >
                    <User size={18} />
                    <span className="font-rajdhani font-semibold">My Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      setCurrentPage('myOrders');
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 transition-all duration-300"
                  >
                    <ShoppingCart size={18} />
                    <span className="font-rajdhani font-semibold">My Orders</span>
                  </button>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-red-600/80 hover:bg-red-600 transition-all duration-300 font-rajdhani font-semibold text-left"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    handleOpenLogin();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 transition-all duration-300 shadow-[0_0_15px_rgba(0,100,255,0.5)]"
                >
                  <LogIn size={18} />
                  <span className="font-rajdhani font-semibold">Login</span>
                </button>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* User Page Content */}
      {currentPage === 'home' ? (
        <>
          {/* Hero Section */}
          <div
            className="h-[60vh] flex flex-col items-center justify-center text-center px-5 relative"
            style={{
              background: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('https://images.unsplash.com/photo-1617507171089-6cb9aa5add36?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBzZXR1cCUyMG5lb258ZW58MXx8fHwxNjExNjAxMjJ8MA&ixlib=rb-4.1.0&q=80&w=1080') no-repeat center center/cover`,
            }}
          >
            <h1 className="text-5xl md:text-7xl mb-5 animate-pulse-glow font-orbitron tracking-tight">
              Welcome to the Ultimate Gaming Store
            </h1>
            <p className="text-cyan-400 text-2xl md:text-3xl mb-4 animate-slide-up mt-2.5 font-rajdhani font-semibold">
              🔥 The Best Gear for True Gamers 🔥
            </p>
            <p className="max-w-2xl opacity-0 animate-fade-in mt-4 text-lg font-inter font-light leading-relaxed">
              Your one-stop destination for high-quality Gaming Accessories, latest consoles, and
              powerful Gaming Gears. Level up your gaming experience with our exclusive gear and
              unbeatable deals!
            </p>
          </div>

          {/* Countdown Section */}
          <div className="container mx-auto px-4 mt-12 text-center">
            <h2 className="text-yellow-400 text-3xl md:text-4xl mb-4 animate-slide-up font-orbitron">🔥 Limited Time Offer! 🔥</h2>
            <CountdownTimer durationInMinutes={10} />
          </div>

          {/* Featured Products */}
          <div className="container mx-auto px-4 mt-12 pb-12">
            <h2 className="text-center text-3xl md:text-4xl mb-8 font-orbitron tracking-wide">Featured Products</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product.title}
                  title={product.title}
                  description={product.description}
                  imageUrl={product.imageUrl}
                  category={product.category}
                  onShopNow={handleShopNow}
                />
              ))}
            </div>
          </div>

          {/* Brand Sections */}
          <div className="container mx-auto px-4 mt-16 pb-12">

            {/* Section Title */}
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-orbitron tracking-wide mb-4 text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-cyan-400">
                Shop by Brand
              </h2>
              <p className="text-gray-400 font-rajdhani text-lg">Explore premium gaming gear from the world's leading brands</p>
            </div>

            {/* Horizontal Scrolling Brand Carousel */}
            <div className="relative group/carousel">
              {/* Scroll Container */}
              <div
                id="brand-scroll-container"
                className="flex overflow-x-auto gap-6 pb-6 snap-x snap-mandatory scroll-smooth scrollbar-hide"
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
              >
                {/* Razer */}
                <button
                  onClick={() => setSelectedHomeBrand('Razer')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-green-500/30 rounded-xl p-6 hover:border-green-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,0,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(0,255,0,0.5)] group-hover:shadow-[0_0_30px_rgba(0,255,0,0.8)] transition-all duration-300">
                        <span className="text-black font-orbitron font-bold text-2xl">RAZER</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-green-400 transition-colors duration-300">
                      For Gamers. By Gamers.
                    </p>
                  </div>
                </button>

                {/* Corsair */}
                <button
                  onClick={() => setSelectedHomeBrand('Corsair')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-yellow-500/30 rounded-xl p-6 hover:border-yellow-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,255,0,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(255,255,0,0.5)] group-hover:shadow-[0_0_30px_rgba(255,255,0,0.8)] transition-all duration-300">
                        <span className="text-black font-orbitron font-bold text-2xl">CORSAIR</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-yellow-400 transition-colors duration-300">
                      Dream It. Build It. Game On.
                    </p>
                  </div>
                </button>

                {/* Logitech G */}
                <button
                  onClick={() => setSelectedHomeBrand('Logitech G')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-blue-500/30 rounded-xl p-6 hover:border-blue-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,100,255,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(0,100,255,0.5)] group-hover:shadow-[0_0_30px_rgba(0,100,255,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">LOGITECH G</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-blue-400 transition-colors duration-300">
                      Play Advanced. Win with Science.
                    </p>
                  </div>
                </button>

                {/* SteelSeries */}
                <button
                  onClick={() => setSelectedHomeBrand('SteelSeries')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-orange-500/30 rounded-xl p-6 hover:border-orange-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,150,0,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(255,150,0,0.5)] group-hover:shadow-[0_0_30px_rgba(255,150,0,0.8)] transition-all duration-300">
                        <span className="text-black font-orbitron font-bold text-2xl">STEELSERIES</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-orange-400 transition-colors duration-300">
                      Victory Needs a Strong Foundation.
                    </p>
                  </div>
                </button>

                {/* HyperX */}
                <button
                  onClick={() => setSelectedHomeBrand('HyperX')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-red-500/30 rounded-xl p-6 hover:border-red-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,0,0,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-red-500 to-red-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(255,0,0,0.5)] group-hover:shadow-[0_0_30px_rgba(255,0,0,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">HYPERX</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-red-400 transition-colors duration-300">
                      We're All Gamers.
                    </p>
                  </div>
                </button>

                {/* ASUS ROG */}
                <button
                  onClick={() => setSelectedHomeBrand('ASUS ROG')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-purple-500/30 rounded-xl p-6 hover:border-purple-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(150,0,255,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(150,0,255,0.5)] group-hover:shadow-[0_0_30px_rgba(150,0,255,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">ASUS ROG</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-purple-400 transition-colors duration-300">
                      Republic of Gamers
                    </p>
                  </div>
                </button>

                {/* Sony */}
                <button
                  onClick={() => setSelectedHomeBrand('Sony')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-cyan-500/30 rounded-xl p-6 hover:border-cyan-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,255,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-cyan-500 to-cyan-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(0,255,255,0.5)] group-hover:shadow-[0_0_30px_rgba(0,255,255,0.8)] transition-all duration-300">
                        <span className="text-black font-orbitron font-bold text-2xl">SONY</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-cyan-400 transition-colors duration-300">
                      Play Has No Limits
                    </p>
                  </div>
                </button>

                {/* Samsung */}
                <button
                  onClick={() => setSelectedHomeBrand('Samsung')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-indigo-500/30 rounded-xl p-6 hover:border-indigo-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(75,0,255,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(75,0,255,0.5)] group-hover:shadow-[0_0_30px_rgba(75,0,255,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">SAMSUNG</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-indigo-400 transition-colors duration-300">
                      Do What You Can't
                    </p>
                  </div>
                </button>

                {/* SCUF */}
                <button
                  onClick={() => setSelectedHomeBrand('SCUF')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-pink-500/30 rounded-xl p-6 hover:border-pink-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,0,150,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-pink-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-pink-500 to-pink-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(255,0,150,0.5)] group-hover:shadow-[0_0_30px_rgba(255,0,150,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">SCUF</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-pink-400 transition-colors duration-300">
                      Innovation That Wins
                    </p>
                  </div>
                </button>

                {/* Microsoft */}
                <button
                  onClick={() => setSelectedHomeBrand('Microsoft')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-emerald-500/30 rounded-xl p-6 hover:border-emerald-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,150,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(0,255,150,0.5)] group-hover:shadow-[0_0_30px_rgba(0,255,150,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">MICROSOFT</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-emerald-400 transition-colors duration-300">
                      Power Your Dreams
                    </p>
                  </div>
                </button>

                {/* Meta */}
                <button
                  onClick={() => setSelectedHomeBrand('Meta')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-violet-500/30 rounded-xl p-6 hover:border-violet-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(150,50,255,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-violet-500 to-violet-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(150,50,255,0.5)] group-hover:shadow-[0_0_30px_rgba(150,50,255,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">META</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-violet-400 transition-colors duration-300">
                      Move Beyond Reality
                    </p>
                  </div>
                </button>

                {/* Secretlab */}
                <button
                  onClick={() => setSelectedHomeBrand('Secretlab')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-rose-500/30 rounded-xl p-6 hover:border-rose-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,50,100,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-rose-500 to-rose-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(255,50,100,0.5)] group-hover:shadow-[0_0_30px_rgba(255,50,100,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">SECRETLAB</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-rose-400 transition-colors duration-300">
                      Throne of Champions
                    </p>
                  </div>
                </button>

                {/* FlexiSpot */}
                <button
                  onClick={() => setSelectedHomeBrand('FlexiSpot')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-teal-500/30 rounded-xl p-6 hover:border-teal-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,200,150,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-teal-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(0,200,150,0.5)] group-hover:shadow-[0_0_30px_rgba(0,200,150,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">FLEXISPOT</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-teal-400 transition-colors duration-300">
                      Stand Up for Health
                    </p>
                  </div>
                </button>

                {/* Elgato */}
                <button
                  onClick={() => setSelectedHomeBrand('Elgato')}
                  className="group flex-shrink-0 w-80 relative overflow-hidden bg-gradient-to-br from-gray-900 to-black border-2 border-sky-500/30 rounded-xl p-6 hover:border-sky-500 transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,150,255,0.6)] snap-center"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-sky-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-3">
                      <div className="bg-gradient-to-r from-sky-500 to-sky-600 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(0,150,255,0.5)] group-hover:shadow-[0_0_30px_rgba(0,150,255,0.8)] transition-all duration-300">
                        <span className="text-white font-orbitron font-bold text-2xl">ELGATO</span>
                      </div>
                    </div>
                    <p className="text-gray-400 text-center font-inter text-sm group-hover:text-sky-400 transition-colors duration-300">
                      For Creators
                    </p>
                  </div>
                </button>
              </div>

              {/* Scroll Hint */}
              <div className="text-center mt-4">
                <p className="text-gray-500 font-rajdhani text-sm animate-pulse">
                  ← Scroll to explore all brands →
                </p>
              </div>
            </div>

          </div>

          {/* Auth Buttons - Only on Home Page */}
          {accessMode !== 'user' && (
            <div className="container mx-auto px-4 mt-8 pb-8">
              <div className="flex justify-center items-center gap-4 flex-wrap">
                <button
                  onClick={handleOpenLogin}
                  className="bg-blue-600 text-white px-6 py-3 border-none rounded cursor-pointer transition-all duration-300 hover:bg-blue-700 hover:scale-105 font-rajdhani font-semibold text-lg tracking-wide"
                >
                  Login
                </button>
                <button
                  onClick={handleOpenSignup}
                  className="bg-green-600 text-white px-6 py-3 border-none rounded cursor-pointer transition-all duration-300 hover:bg-green-700 hover:scale-105 font-rajdhani font-semibold text-lg tracking-wide"
                >
                  Sign Up
                </button>
              </div>
            </div>
          )}
        </>
      ) : currentPage === 'shop' ? (
        <Shop onAddToCart={handleAddToCart} initialCategory={shopCategory} initialBrand={shopBrand} />
      ) : currentPage === 'about' ? (
        <AboutUs />
      ) : currentPage === 'checkout' ? (
        <Checkout onComplete={handleCheckoutComplete} onBack={handleCheckoutBack} />
      ) : currentPage === 'payment' ? (
        <Payment onComplete={handlePaymentComplete} onBack={handlePaymentBack} />
      ) : currentPage === 'profile' ? (
        <Profile onBack={() => setCurrentPage('home')} />
      ) : currentPage === 'myOrders' ? (
        <MyOrders onBack={() => setCurrentPage('home')} />
      ) : (
        // Default: redirect to home
        <>
          {setCurrentPage('home')}
          {null}
        </>
      )}

      {/* User Footer */}
      <footer className="bg-[#111] text-white text-center py-4 mt-5">
        <p className="font-inter text-sm">&copy; 2025 Gaming Gear Store. All Rights Reserved.</p>
      </footer>

      {/* Admin Login Modal */}
      {showAdminLogin && (
        <AdminLoginSecure
          onClose={() => setShowAdminLogin(false)}
          onLoginSuccess={handleAdminLoginSuccess}
        />
      )}

      {/* Login Modal */}
      {showLogin && (
        <Login
          onClose={() => setShowLogin(false)}
          onLoginSuccess={handleLoginSuccess}
          onSwitchToSignup={handleSwitchToSignup}
        />
      )}

      {/* Signup Modal */}
      {showSignup && (
        <Signup
          onClose={() => setShowSignup(false)}
          onSignupSuccess={handleSignupSuccess}
          onSwitchToLogin={handleSwitchToLogin}
        />
      )}

      {/* Cart Modal */}
      {showCart && (
        <Cart
          onClose={handleCartClose}
          onCheckout={handleCheckout}
          onLoginRequired={() => setShowLogin(true)}
        />
      )}

      {/* Product Details Modal */}
      {showProductDetails && selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          onClose={handleCloseProductDetails}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Brand Products Modal */}
      {selectedHomeBrand && (
        <BrandProducts
          brand={selectedHomeBrand}
          onClose={() => setSelectedHomeBrand(null)}
          onProductClick={(brand) => {
            setShopBrand(brand);
            setShopCategory('');
            setCurrentPage('shop');
          }}
        />
      )}

      {/* Toast Notifications for Users */}
      <Toaster position="bottom-right" />
    </div>
    </AuthProvider>
  );
}