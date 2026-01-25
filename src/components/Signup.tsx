import { useState, FormEvent } from 'react';
import { Eye, EyeOff, X, Gamepad2, Mail, Chrome, Apple, CheckCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface SignupProps {
  onClose: () => void;
  onSignupSuccess: (username: string) => void;
  onSwitchToLogin: () => void;
}

export function Signup({ onClose, onSignupSuccess, onSwitchToLogin }: SignupProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    
    // Reset errors
    const newErrors = { username: '', email: '', password: '', confirmPassword: '' };
    let isValid = true;

    // Get existing users
    const users = JSON.parse(localStorage.getItem('users') || '[]');

    // Check if username already exists
    if (users.some((u: any) => u.username.toLowerCase() === formData.username.toLowerCase())) {
      newErrors.username = 'Username already taken';
      isValid = false;
    }

    // Check if email already exists
    if (users.some((u: any) => u.email.toLowerCase() === formData.email.toLowerCase())) {
      newErrors.email = 'Email already registered';
      isValid = false;
    }

    // Validate username
    if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
      isValid = false;
    }

    // Validate email
    if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
      isValid = false;
    }

    // Validate password
    if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    // Validate password match
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }

    setErrors(newErrors);

    if (isValid) {
      // Create new user
      const newUser = {
        id: Date.now().toString(),
        username: formData.username,
        email: formData.email,
        password: formData.password,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        authMethod: 'password',
      };

      // Add to users array
      users.push(newUser);
      localStorage.setItem('users', JSON.stringify(users));

      // Log the activity
      const logs = JSON.parse(localStorage.getItem('adminLogs') || '[]');
      logs.push({
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        type: 'user_signup',
        description: `New user registered: ${newUser.username}`,
        user: newUser.username,
      });
      localStorage.setItem('adminLogs', JSON.stringify(logs));

      // Set login state
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('username', newUser.username);
      localStorage.setItem('currentUserId', newUser.id);

      toast.success('Account created successfully! Welcome to Gaming Gear!', {
        style: {
          background: '#00ff00',
          color: '#000',
          fontWeight: 'bold',
          border: 'none',
        },
        duration: 3000,
      });

      onSignupSuccess(newUser.username);
    }
  };

  const handleOAuthSignup = (provider: string) => {
    toast.info(`${provider} signup is coming soon!`, {
      style: {
        background: '#00ffff',
        color: '#000',
        fontWeight: 'bold',
        border: 'none',
      },
      duration: 3000,
    });
  };

  const passwordRequirements = [
    { text: 'At least 6 characters', met: formData.password.length >= 6 },
    { text: 'Passwords match', met: formData.password === formData.confirmPassword && formData.password.length > 0 },
  ];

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
          <h2 className="font-orbitron text-3xl text-white">Create Account</h2>
          <p className="text-gray-400 font-inter text-sm mt-2">Join the Gaming Gear community</p>
        </div>

        {/* OAuth Buttons */}
        <div className="px-6 mb-6 space-y-3">
          <button
            type="button"
            onClick={() => handleOAuthSignup('Google')}
            className="w-full bg-white text-gray-800 py-3 px-4 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-100 flex items-center justify-center gap-3 group"
          >
            <Chrome className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
            Sign up with Google
          </button>

          <button
            type="button"
            onClick={() => handleOAuthSignup('Microsoft')}
            className="w-full bg-[#2f2f2f] text-white py-3 px-4 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-[#3f3f3f] flex items-center justify-center gap-3 group border border-gray-600"
          >
            <Mail className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
            Sign up with Microsoft
          </button>

          <button
            type="button"
            onClick={() => handleOAuthSignup('Apple')}
            className="w-full bg-black text-white py-3 px-4 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-900 flex items-center justify-center gap-3 group border border-gray-700"
          >
            <Apple className="w-5 h-5 group-hover:scale-110 transition-transform" />
            Sign up with Apple
          </button>
        </div>

        {/* Divider */}
        <div className="px-6 mb-6">
          <div className="flex items-center">
            <div className="flex-1 border-t border-gray-600"></div>
            <span className="px-4 text-gray-400 font-inter text-sm">Or create with password</span>
            <div className="flex-1 border-t border-gray-600"></div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 pb-8">
          <div className="mb-4">
            <label className="text-gray-300 font-inter text-sm mb-2 block">
              Username
            </label>
            <input
              type="text"
              placeholder="Choose a username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="w-full bg-[#333] text-white border-none rounded px-4 py-3 font-inter placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              required
            />
            {errors.username && (
              <p className="text-red-400 text-sm mt-1 font-inter">{errors.username}</p>
            )}
          </div>

          <div className="mb-4">
            <label className="text-gray-300 font-inter text-sm mb-2 block">
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full bg-[#333] text-white border-none rounded px-4 py-3 font-inter placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              required
            />
            {errors.email && (
              <p className="text-red-400 text-sm mt-1 font-inter">{errors.email}</p>
            )}
          </div>

          <div className="mb-4 relative">
            <label className="text-gray-300 font-inter text-sm mb-2 block">
              Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a password"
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
            {errors.password && (
              <p className="text-red-400 text-sm mt-1 font-inter">{errors.password}</p>
            )}
          </div>

          <div className="mb-4 relative">
            <label className="text-gray-300 font-inter text-sm mb-2 block">
              Confirm Password
            </label>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              className="w-full bg-[#333] text-white border-none rounded px-4 py-3 pr-12 font-inter placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-10 text-gray-400 hover:text-white transition-colors"
            >
              {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
            {errors.confirmPassword && (
              <p className="text-red-400 text-sm mt-1 font-inter">{errors.confirmPassword}</p>
            )}
          </div>

          {/* Password Requirements */}
          <div className="mb-6 bg-[#2a2a2a] rounded-lg p-4">
            <p className="text-gray-300 font-inter text-sm mb-2">Password Requirements:</p>
            {passwordRequirements.map((req, index) => (
              <div key={index} className="flex items-center gap-2 mb-1">
                <CheckCircle 
                  className={`w-4 h-4 ${req.met ? 'text-green-400' : 'text-gray-600'}`} 
                />
                <span className={`font-inter text-sm ${req.met ? 'text-green-400' : 'text-gray-400'}`}>
                  {req.text}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 px-12 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(0,255,0,0.5)]"
            >
              Create Account
            </button>
          </div>
        </form>

        {/* Login Link */}
        <div className="text-center pb-6 border-t border-gray-700 pt-6 mx-6">
          <p className="text-white font-inter">
            Already have an account?{' '}
            <button
              onClick={onSwitchToLogin}
              className="text-cyan-400 hover:underline font-medium"
            >
              Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}