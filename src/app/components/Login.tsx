import { useState, FormEvent } from 'react';
import { Eye, EyeOff, X, Gamepad2, Mail, Chrome, Apple } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { useAuth } from '../../hooks/useAuth';

interface LoginProps {
  onClose: () => void;
  onLoginSuccess: (username: string) => void;
  onSwitchToSignup: () => void;
}

export function Login({ onClose, onLoginSuccess, onSwitchToSignup }: LoginProps) {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login({
      email:    formData.identifier.trim(),
      password: formData.password,
    });

    setLoading(false);

    if (!result.success) {
      const msg = result.error ?? 'Login failed. Please check your credentials.';
      setError(msg);
      toast.error(msg, {
        style: { background: '#ff0000', color: '#fff', fontWeight: 'bold', border: 'none' },
      });
      return;
    }

    // Retrieve the Supabase user object to populate the compatibility bridges.
    // These keys are still read by App.tsx, Profile.tsx, Checkout.tsx and
    // UserMenu.tsx and will be removed when those components are migrated.
    const { supabase } = await import('../../lib/supabase');
    const { data: { user: sbUser } } = await supabase.auth.getUser();
    const displayName = sbUser?.email ?? formData.identifier.trim();
    const userId      = sbUser?.id    ?? '';

    localStorage.setItem('isLoggedIn',    'true');
    localStorage.setItem('username',      displayName);
    localStorage.setItem('currentUserId', userId);

    toast.success('Welcome back!', {
      style: { background: '#00ff00', color: '#000', fontWeight: 'bold', border: 'none' },
    });

    onLoginSuccess(displayName);
  };

  const handleOAuthLogin = (provider: string) => {
    toast.info(`${provider} login is coming soon!`, {
      style: {
        background: '#00ffff',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
      duration: 3000,
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a1a1a] rounded-xl shadow-[0_0_15px_rgba(255,0,0,0.6)] w-full max-w-md relative animate-slide-up max-h-[90vh] overflow-y-auto">
        {/* Close Button - More Prominent */}
        <button
          onClick={onClose}
          className="absolute -top-4 -right-4 text-white hover:text-red-600 transition-all z-50 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 rounded-full p-3 shadow-lg hover:shadow-[0_0_20px_rgba(255,0,0,0.8)] hover:scale-110 border-2 border-white"
          aria-label="Close"
        >
          <X size={24} />
        </button>

        {/* Header */}
        <div className="text-center pt-8 pb-6 px-6">
          <div className="flex justify-center mb-4">
            <Gamepad2 className="w-12 h-12 text-red-600 animate-pulse" />
          </div>
          <h2 className="font-orbitron text-3xl text-white">Login</h2>
          <p className="text-gray-400 font-inter text-sm mt-2">Welcome back to Gaming Gear</p>
        </div>

        {/* OAuth Buttons */}
        <div className="px-6 mb-6 space-y-3">
          <button
            type="button"
            onClick={() => handleOAuthLogin('Google')}
            className="w-full bg-white text-gray-800 py-3 px-4 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-100 flex items-center justify-center gap-3 group"
          >
            <Chrome className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
            Continue with Google
          </button>

          <button
            type="button"
            onClick={() => handleOAuthLogin('Microsoft')}
            className="w-full bg-[#2f2f2f] text-white py-3 px-4 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-[#3f3f3f] flex items-center justify-center gap-3 group border border-gray-600"
          >
            <Mail className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
            Continue with Microsoft
          </button>

          <button
            type="button"
            onClick={() => handleOAuthLogin('Apple')}
            className="w-full bg-black text-white py-3 px-4 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-900 flex items-center justify-center gap-3 group border border-gray-700"
          >
            <Apple className="w-5 h-5 group-hover:scale-110 transition-transform" />
            Continue with Apple
          </button>
        </div>

        {/* Divider */}
        <div className="px-6 mb-6">
          <div className="flex items-center">
            <div className="flex-1 border-t border-gray-600"></div>
            <span className="px-4 text-gray-400 font-inter text-sm">Or login with password</span>
            <div className="flex-1 border-t border-gray-600"></div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 pb-8">
          {error && (
            <div className="mb-4 bg-red-600/20 border border-red-600 rounded-lg p-3">
              <p className="text-red-400 font-inter text-sm">{error}</p>
            </div>
          )}

          <div className="mb-4">
            <label className="text-gray-300 font-inter text-sm mb-2 block">
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email address"
              value={formData.identifier}
              onChange={(e) => setFormData({ ...formData, identifier: e.target.value })}
              className="w-full bg-[#333] text-white border-none rounded px-4 py-3 font-inter placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              required
            />
          </div>

          <div className="mb-6 relative">
            <label className="text-gray-300 font-inter text-sm mb-2 block">
              Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full bg-[#333] text-white border-none rounded px-4 py-3 pr-12 font-inter placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-10 text-gray-400 hover:text-white transition-colors"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-red-600 to-pink-600 text-white py-3 px-12 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,0,0,0.5)] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {loading ? 'Signing in…' : 'Login'}
            </button>
          </div>
        </form>

        {/* Signup Link */}
        <div className="text-center pb-6 border-t border-gray-700 pt-6 mx-6">
          <p className="text-white font-inter">
            Don't have an account?{' '}
            <button
              onClick={onSwitchToSignup}
              className="text-cyan-400 hover:underline font-medium"
            >
              Create Account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}