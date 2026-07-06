import { useState, useEffect, useRef } from 'react';
import { User, ShoppingBag, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface UserMenuProps {
  onLogout: () => void;
  onProfile: () => void;
  onMyOrders: () => void;
}

export function UserMenu({ onLogout, onProfile, onMyOrders }: UserMenuProps) {
  const { user, profile } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const [profilePicture, setProfilePicture] = useState('');
  const [userName, setUserName] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  // Function to load profile data — tries Supabase profile first, then localStorage
  const loadProfileData = () => {
    // 1. Display name: Supabase full_name → localStorage username → email prefix
    const sbName    = profile?.full_name ?? null;
    const lsName    = localStorage.getItem('username') ?? null;
    const emailName = user?.email ? user.email.split('@')[0] : null;
    setUserName(sbName || lsName || emailName || 'User');

    // 2. Avatar: Supabase avatar_url → localStorage userProfile.profilePicture → ''
    const sbAvatar = (profile as any)?.avatar_url ?? null;
    const savedProfile = localStorage.getItem('userProfile');
    let lsAvatar: string | null = null;
    if (savedProfile) {
      try {
        const parsed = JSON.parse(savedProfile);
        lsAvatar = parsed.profilePicture ?? null;
      } catch { /* ignore */ }
    }
    setProfilePicture(sbAvatar || lsAvatar || '');
  };

  useEffect(() => {
    loadProfileData();
  // Re-run when Supabase auth state changes
  }, [user, profile]);

  useEffect(() => {
    // Also re-run when the legacy profileUpdated event fires
    const handleProfileUpdate = () => loadProfileData();
    window.addEventListener('profileUpdated', handleProfileUpdate);

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener('click', handleClickOutside);

    return () => {
      window.removeEventListener('profileUpdated', handleProfileUpdate);
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(!showMenu);
  };

  const handleLogoutClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onLogout();
    setShowMenu(false);
  };

  const handleProfileClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onProfile();
    setShowMenu(false);
  };

  const handleMyOrdersClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onMyOrders();
    setShowMenu(false);
  };

  return (
    <div ref={menuRef} className="relative flex items-center">
      <button
        onClick={handleToggle}
        className="flex items-center gap-2 group cursor-pointer hover:bg-white/10 rounded-full pr-3 transition-all"
      >
        <div className="relative">
          {profilePicture ? (
            <img
              src={profilePicture}
              alt="User Icon"
              className="w-10 h-10 rounded-full border-2 border-white group-hover:border-cyan-400 transition-all object-cover shadow-lg"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          ) : (
            <div className="w-10 h-10 rounded-full border-2 border-white group-hover:border-cyan-400 transition-all bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center shadow-lg">
              <span className="font-rajdhani font-bold text-white text-sm uppercase">
                {userName ? userName.charAt(0) : <User className="w-4 h-4" />}
              </span>
            </div>
          )}
          <div className="absolute inset-0 rounded-full ring-2 ring-cyan-400 ring-offset-2 ring-offset-black opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <ChevronDown
          className={`w-4 h-4 text-white transition-transform duration-300 ${showMenu ? 'rotate-180' : ''}`}
        />
      </button>
      
      {showMenu && (
        <div className="absolute top-14 right-0 bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] text-white rounded-xl shadow-[0_0_20px_rgba(0,255,255,0.5)] overflow-hidden min-w-[240px] z-50 border border-cyan-400/30 backdrop-blur-sm">
          {/* User Info Header */}
          <div className="px-4 py-4 bg-gradient-to-r from-cyan-500/20 to-red-500/20 border-b border-cyan-400/30">
            <div className="flex items-center gap-3">
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt="User"
                  className="w-12 h-12 rounded-full border-2 border-cyan-400 object-cover"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="w-12 h-12 rounded-full border-2 border-cyan-400 bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center flex-shrink-0">
                  <span className="font-rajdhani font-bold text-white text-lg uppercase">
                    {userName ? userName.charAt(0) : '?'}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-rajdhani font-bold text-white truncate">{userName || 'User'}</p>
                <p className="font-inter text-xs text-cyan-400">Gaming Member</p>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            <button
              onClick={handleProfileClick}
              className="w-full px-4 py-3 cursor-pointer hover:bg-gradient-to-r hover:from-cyan-500/20 hover:to-transparent transition-all font-rajdhani font-semibold text-base flex items-center gap-3 group"
            >
              <User className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="text-white group-hover:text-cyan-400 transition-colors">Profile</span>
            </button>
            
            <button
              onClick={handleMyOrdersClick}
              className="w-full px-4 py-3 cursor-pointer hover:bg-gradient-to-r hover:from-cyan-500/20 hover:to-transparent transition-all font-rajdhani font-semibold text-base flex items-center gap-3 group border-t border-gray-800/50"
            >
              <ShoppingBag className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="text-white group-hover:text-cyan-400 transition-colors">My Orders</span>
            </button>
            
            <button
              onClick={handleLogoutClick}
              className="w-full px-4 py-3 cursor-pointer hover:bg-gradient-to-r hover:from-red-500/20 hover:to-transparent transition-all font-rajdhani font-semibold text-base flex items-center gap-3 group border-t border-gray-800/50"
            >
              <LogOut className="w-5 h-5 text-red-400 group-hover:scale-110 transition-transform" />
              <span className="text-white group-hover:text-red-400 transition-colors">Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}