import { useState, useEffect } from "react";
import {
  Shield,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { toast } from "sonner@2.0.3";
import {
  isIPLockedOut,
  recordFailedAttempt,
  clearFailedAttempts,
  createAdminSession,
  getClientIP,
  logSecurityEvent,
} from "../utils/adminSecurity";

interface AdminLoginProps {
  onLoginSuccess: () => void;
  onClose: () => void;
}

// Default admin credentials (in production, this should be in a secure backend)
const ADMIN_CREDENTIALS = {
  username: "Sai",
  password: "Sai@7673#",
};

export function AdminLoginSecure({
  onLoginSuccess,
  onClose,
}: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState(0);
  const [clientIP, setClientIP] = useState("");

  useEffect(() => {
    const ip = getClientIP();
    setClientIP(ip);

    // Check if IP is locked out
    if (isIPLockedOut(ip)) {
      setIsLocked(true);
      setLockoutTime(15); // 15 minutes

      // Start countdown
      const interval = setInterval(() => {
        setLockoutTime((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setIsLocked(false);
            return 0;
          }
          return prev - 1;
        });
      }, 60000); // Update every minute

      return () => clearInterval(interval);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Check if locked out
    if (isLocked || isIPLockedOut(clientIP)) {
      logSecurityEvent({
        type: "unauthorized_access",
        ip: clientIP,
        username,
        details: "Attempted login while IP is locked out",
      });

      toast.error(
        `🔒 Account locked. Try again in ${lockoutTime} minutes.`,
        {
          style: {
            background: "#ff0000",
            color: "#fff",
            fontWeight: "bold",
            border: "none",
          },
          duration: 5000,
        },
      );
      return;
    }

    // Validate credentials
    if (
      username === ADMIN_CREDENTIALS.username &&
      password === ADMIN_CREDENTIALS.password
    ) {
      // Clear any previous failed attempts
      clearFailedAttempts(clientIP);

      // Create secure session
      createAdminSession(username, clientIP);

      toast.success("✅ Admin Access Granted!", {
        style: {
          background: "#00ff00",
          color: "#000",
          fontWeight: "bold",
          border: "none",
        },
        duration: 3000,
      });

      onLoginSuccess();
    } else {
      // Record failed attempt
      const remaining = recordFailedAttempt(clientIP, username);

      logSecurityEvent({
        type: "login_failed",
        ip: clientIP,
        username,
        details: `Invalid credentials. ${remaining} attempts remaining`,
      });

      if (remaining <= 0) {
        setIsLocked(true);
        setLockoutTime(15);

        toast.error(
          "🚨 Too many failed attempts! IP locked for 15 minutes.",
          {
            style: {
              background: "#ff0000",
              color: "#fff",
              fontWeight: "bold",
              border: "none",
            },
            duration: 5000,
          },
        );
      } else {
        toast.error(
          `❌ Invalid credentials. ${remaining} attempts remaining.`,
          {
            style: {
              background: "#ff0000",
              color: "#fff",
              fontWeight: "bold",
              border: "none",
            },
            duration: 3000,
          },
        );
      }

      setPassword("");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] rounded-2xl p-6 sm:p-8 w-full max-w-md border-2 border-red-600 shadow-[0_0_30px_rgba(255,0,0,0.5)] animate-fade-in">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="flex justify-center mb-4">
            <Shield className="w-16 h-16 text-red-600 animate-pulse" />
          </div>
          <h2 className="font-orbitron text-3xl text-red-600 mb-2">
            ADMIN ACCESS
          </h2>
          <p className="text-gray-400 font-inter">
            Authorized Personnel Only
          </p>
        </div>

        {/* Security Status */}
        <div className="bg-cyan-900/30 border border-cyan-400 rounded-lg p-3 mb-4">
          <div className="flex items-center gap-2 text-cyan-400 font-inter text-sm">
            <Activity className="w-4 h-4" />
            <span>Firewall Active • IP: {clientIP}</span>
          </div>
        </div>

        {/* Warning Banner */}
        {isLocked ? (
          <div className="bg-red-900/50 border-2 border-red-600 rounded-lg p-4 mb-6 animate-pulse">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
              <div>
                <p className="text-red-400 font-rajdhani text-lg font-semibold mb-1">
                  🔒 ACCOUNT LOCKED
                </p>
                <p className="text-red-300 font-inter text-sm">
                  Too many failed attempts. Please wait{" "}
                  {lockoutTime} minutes before trying again.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-red-900/30 border border-red-600 rounded-lg p-3 mb-6">
            <p className="text-red-400 font-inter text-sm text-center">
              ⚠️ Unauthorized access is prohibited and monitored
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username */}
          <div>
            <label className="block mb-2 font-rajdhani text-lg text-white flex items-center gap-2">
              <User className="w-5 h-5" />
              Admin Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter disabled:opacity-50 disabled:cursor-not-allowed"
              placeholder="Enter admin username"
              required
              disabled={isLocked}
            />
          </div>

          {/* Password */}
          <div>
            <label className="block mb-2 font-rajdhani text-lg text-white flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Admin Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 bg-[#333] text-white border border-red-600 rounded-lg focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,255,255,0.7)] focus:outline-none transition-all font-inter pr-12 disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Enter admin password"
                required
                disabled={isLocked}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                disabled={isLocked}
              >
                {showPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </button>
            </div>
          </div>

          {/* Security Info */}
          <div className="bg-[#222] rounded-lg p-3">
            <p className="text-gray-400 font-inter text-xs">
              🔐{" "}
              <span className="text-cyan-400">
                Enhanced Security:
              </span>{" "}
              Max 5 login attempts per 15 minutes
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-600 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:bg-gray-700 active:scale-95"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLocked}
              className="flex-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-6 py-3 rounded-lg font-rajdhani font-semibold text-lg tracking-wide transition-all duration-300 hover:from-cyan-400 hover:to-blue-500 hover:text-black active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-red-600 disabled:hover:to-orange-500 disabled:hover:text-white"
            >
              {isLocked ? "🔒 Locked" : "Login"}
            </button>
          </div>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center space-y-1">
          <p className="text-gray-500 font-inter text-xs">
            🕐 Session expires after 1 hour of inactivity
          </p>
          <p className="text-gray-500 font-inter text-xs">
            🛡️ All login attempts are logged and monitored
          </p>
        </div>
      </div>
    </div>
  );
}