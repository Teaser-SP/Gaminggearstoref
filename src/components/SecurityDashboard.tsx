import { useState, useEffect } from 'react';
import { Shield, Activity, AlertTriangle, Lock, Eye, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import {
  getSecurityLogs,
  getSecurityStats,
  detectSuspiciousActivity,
  clearSecurityData,
  getCurrentAdminSession,
  SecurityLog
} from '../utils/adminSecurity';

interface SecurityDashboardProps {
  onBack: () => void;
}

export function SecurityDashboard({ onBack }: SecurityDashboardProps) {
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [session, setSession] = useState<any>(null);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadSecurityData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadSecurityData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadSecurityData = () => {
    const securityLogs = getSecurityLogs(100);
    const securityStats = getSecurityStats();
    const suspiciousWarnings = detectSuspiciousActivity();
    const currentSession = getCurrentAdminSession();
    
    setLogs(securityLogs);
    setStats(securityStats);
    setWarnings(suspiciousWarnings);
    setSession(currentSession);
  };

  const handleClearLogs = () => {
    if (window.confirm('⚠️ Are you sure you want to clear all security logs? This action cannot be undone.')) {
      clearSecurityData();
      loadSecurityData();
      toast.success('Security logs cleared', {
        style: {
          background: '#00ffff',
          color: '#000',
          fontWeight: 'bold',
        },
      });
    }
  };

  const getLogIcon = (type: string) => {
    switch (type) {
      case 'login_success':
        return <Shield className="w-4 h-4 text-green-400" />;
      case 'login_failed':
        return <Lock className="w-4 h-4 text-red-400" />;
      case 'session_expired':
        return <Activity className="w-4 h-4 text-yellow-400" />;
      case 'rate_limit':
        return <AlertTriangle className="w-4 h-4 text-orange-400" />;
      case 'unauthorized_access':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      default:
        return <Eye className="w-4 h-4 text-gray-400" />;
    }
  };

  const getLogColor = (type: string) => {
    switch (type) {
      case 'login_success':
        return 'border-green-500 bg-green-900/20';
      case 'login_failed':
        return 'border-red-500 bg-red-900/20';
      case 'session_expired':
        return 'border-yellow-500 bg-yellow-900/20';
      case 'rate_limit':
        return 'border-orange-500 bg-orange-900/20';
      case 'unauthorized_access':
        return 'border-red-600 bg-red-900/30';
      default:
        return 'border-gray-500 bg-gray-900/20';
    }
  };

  const filteredLogs = filter === 'all' 
    ? logs 
    : logs.filter(log => log.type === filter);

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4 sm:py-8 px-3 sm:px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-orbitron text-3xl sm:text-4xl text-white mb-2 flex items-center gap-3">
              <Shield className="w-10 h-10 text-red-600" />
              Security Dashboard
            </h1>
            <p className="text-gray-400 font-inter">Monitor security events and firewall activity</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadSecurityData}
              className="bg-cyan-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-cyan-700 active:scale-95 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              onClick={onBack}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-gray-700 active:scale-95"
            >
              Back
            </button>
          </div>
        </div>

        {/* Warnings */}
        {warnings.length > 0 && (
          <div className="bg-red-900/30 border-2 border-red-600 rounded-xl p-4 mb-6 animate-pulse">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h3 className="font-rajdhani text-lg text-red-400 mb-2">⚠️ Security Warnings</h3>
                <ul className="space-y-1">
                  {warnings.map((warning, idx) => (
                    <li key={idx} className="text-red-300 font-inter text-sm">• {warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Current Session */}
        {session && (
          <div className="bg-cyan-900/30 border border-cyan-400 rounded-xl p-4 mb-6">
            <h3 className="font-rajdhani text-lg text-cyan-400 mb-3">🔐 Current Session</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <p className="text-gray-400 font-inter text-sm">Username</p>
                <p className="text-white font-rajdhani">{session.username}</p>
              </div>
              <div>
                <p className="text-gray-400 font-inter text-sm">IP Address</p>
                <p className="text-white font-rajdhani">{session.ip}</p>
              </div>
              <div>
                <p className="text-gray-400 font-inter text-sm">Login Time</p>
                <p className="text-white font-rajdhani">
                  {new Date(session.loginTime).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Total Events</p>
              <p className="font-rajdhani text-2xl text-blue-400">{stats.totalEvents}</p>
            </div>
            <div className="bg-green-900/30 border border-green-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Successful</p>
              <p className="font-rajdhani text-2xl text-green-400">{stats.successfulLogins}</p>
            </div>
            <div className="bg-red-900/30 border border-red-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Failed</p>
              <p className="font-rajdhani text-2xl text-red-400">{stats.failedAttempts}</p>
            </div>
            <div className="bg-yellow-900/30 border border-yellow-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Active Attempts</p>
              <p className="font-rajdhani text-2xl text-yellow-400">{stats.activeAttempts}</p>
            </div>
            <div className="bg-orange-900/30 border border-orange-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Locked IPs</p>
              <p className="font-rajdhani text-2xl text-orange-400">{stats.lockedIPs}</p>
            </div>
            <div className="bg-purple-900/30 border border-purple-500 rounded-lg p-4">
              <p className="text-gray-400 font-inter text-sm mb-1">Suspicious</p>
              <p className="font-rajdhani text-2xl text-purple-400">{stats.suspiciousActivity}</p>
            </div>
          </div>
        )}

        {/* Filter and Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center mb-6">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="p-2 bg-[#333] text-white border border-cyan-400 rounded-lg focus:outline-none font-inter"
          >
            <option value="all">All Events</option>
            <option value="login_success">Successful Logins</option>
            <option value="login_failed">Failed Attempts</option>
            <option value="rate_limit">Rate Limits</option>
            <option value="unauthorized_access">Unauthorized Access</option>
            <option value="session_expired">Session Expired</option>
          </select>

          <button
            onClick={handleClearLogs}
            className="bg-red-600 text-white px-4 py-2 rounded-lg font-rajdhani font-semibold transition-all duration-300 hover:bg-red-700 active:scale-95 flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Logs
          </button>
        </div>

        {/* Security Logs */}
        <div className="bg-[#1a1a1a] rounded-xl p-4 sm:p-6 border border-red-600">
          <h2 className="font-rajdhani text-2xl text-red-400 mb-4">
            Security Logs ({filteredLogs.length})
          </h2>

          {filteredLogs.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="w-16 h-16 mx-auto mb-4 text-gray-600" />
              <p className="text-gray-400 font-inter text-lg">No security events found</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className={`border rounded-lg p-3 ${getLogColor(log.type)} transition-all hover:shadow-[0_0_10px_rgba(0,255,255,0.2)]`}
                >
                  <div className="flex items-start gap-3">
                    {getLogIcon(log.type)}
                    <div className="flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1">
                        <span className="font-rajdhani text-white capitalize">
                          {log.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-gray-400 font-inter text-xs">
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-gray-300 font-inter text-sm mb-1">{log.details}</p>
                      <div className="flex flex-wrap gap-3 text-xs">
                        <span className="text-cyan-400 font-inter">IP: {log.ip}</span>
                        {log.username && (
                          <span className="text-yellow-400 font-inter">User: {log.username}</span>
                        )}
                      </div>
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
