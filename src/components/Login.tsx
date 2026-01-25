import { useState, FormEvent } from 'react';
import { Eye, EyeOff, X, Gamepad2, Mail, Chrome, Apple } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface LoginProps {
  onClose: () => void;
  onLoginSuccess: (username: string) => void;
  onSwitchToSignup: () => void;
}

export function Login({ onClose, onLoginSuccess, onSwitchToSignup }: LoginProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    identifier: '', // Can be username or email
    password: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Get all registered users
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    // Find user by username or email
    const user = users.find((u: any) => 
      u.username.toLowerCase() === formData.identifier.toLowerCase() || 
      u.email.toLowerCase() === formData.identifier.toLowerCase()
    );

    if (!user) {
      setError('No account found with this username or email.');
      toast.error('Account not found. Please create an account first.', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
      });
      return;
    }

    // Verify password
    if (user.password !== formData.password) {
      setError('Incorrect password. Please try again.');
      toast.error('Incorrect password', {
        style: {
          background: '#ff0000',
          color: '#fff',
          fontWeight: 'bold',
          border: 'none',
        },
      });
      return;
    }

    // Update last login
    user.lastLogin = new Date().toISOString();
    const updatedUsers = users.map((u: any) => u.id === user.id ? user : u);
    localStorage.setItem('users', JSON.stringify(updatedUsers));

    // Log the activity
    const logs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
    logs.push({
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      type: 'user_login',
      description: `User ${user.username} logged in`,
      user: user.username,
    });
    localStorage.setItem('adminLogs', JSON.stringify(logs));

    // Set login state
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('username', user.username);
    localStorage.setItem('currentUserId', user.id);
    
    toast.success(`Welcome back, ${user.username}!`, {
      style: {
        background: '#00ff00',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
    });

    onLoginSuccess(user.username);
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
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white hover:text-red-600 transition-colors z-10"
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
              Username or Email
            </label>
            <input
              type="text"
              placeholder="Enter your username or email"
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
              className="w-full bg-gradient-to-r from-red-600 to-pink-600 text-white py-3 px-12 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,0,0,0.5)]"
            >
              Login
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
