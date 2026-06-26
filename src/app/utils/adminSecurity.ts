// Admin Security & Firewall System
// This module handles authentication, rate limiting, session management, and security logging

export interface SecurityLog {
  id: string;
  timestamp: string;
  type: 'login_success' | 'login_failed' | 'session_expired' | 'rate_limit' | 'unauthorized_access' | 'suspicious_activity';
  ip: string;
  userAgent: string;
  username?: string;
  details: string;
}

export interface AdminSession {
  token: string;
  username: string;
  loginTime: string;
  lastActivity: string;
  ip: string;
  expiresAt: string;
}

// Session timeout (1 hour)
const SESSION_TIMEOUT = 60 * 60 * 1000;

// Rate limiting (max 5 attempts per 15 minutes)
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000;

// Generate secure session token
export function generateSessionToken(): string {
  return `admin_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

// Check if IP is locked out due to too many failed attempts
export function isIPLockedOut(ip: string): boolean {
  const lockouts = JSON.parse(localStorage.getItem('adminLockouts') || '{}');
  const lockoutData = lockouts[ip];
  
  if (!lockoutData) return false;
  
  const now = Date.now();
  if (now - lockoutData.timestamp > LOCKOUT_DURATION) {
    // Lockout expired, remove it
    delete lockouts[ip];
    localStorage.setItem('adminLockouts', JSON.stringify(lockouts));
    return false;
  }
  
  return true;
}

// Record failed login attempt
export function recordFailedAttempt(ip: string, username: string): number {
  const attempts = JSON.parse(localStorage.getItem('adminAttempts') || '{}');
  
  if (!attempts[ip]) {
    attempts[ip] = { count: 0, firstAttempt: Date.now(), username };
  }
  
  attempts[ip].count++;
  attempts[ip].lastAttempt = Date.now();
  
  // Check if we need to lock out this IP
  if (attempts[ip].count >= MAX_LOGIN_ATTEMPTS) {
    const lockouts = JSON.parse(localStorage.getItem('adminLockouts') || '{}');
    lockouts[ip] = {
      timestamp: Date.now(),
      attempts: attempts[ip].count,
      username
    };
    localStorage.setItem('adminLockouts', JSON.stringify(lockouts));
    
    // Log suspicious activity
    logSecurityEvent({
      type: 'rate_limit',
      ip,
      username,
      details: `IP locked out after ${attempts[ip].count} failed login attempts`
    });
    
    // Clear attempts for this IP
    delete attempts[ip];
  }
  
  localStorage.setItem('adminAttempts', JSON.stringify(attempts));
  return MAX_LOGIN_ATTEMPTS - attempts[ip].count;
}

// Clear failed attempts for IP (after successful login)
export function clearFailedAttempts(ip: string): void {
  const attempts = JSON.parse(localStorage.getItem('adminAttempts') || '{}');
  delete attempts[ip];
  localStorage.setItem('adminAttempts', JSON.stringify(attempts));
}

// Create admin session
export function createAdminSession(username: string, ip: string): AdminSession {
  const token = generateSessionToken();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SESSION_TIMEOUT).toISOString();
  
  const session: AdminSession = {
    token,
    username,
    loginTime: now,
    lastActivity: now,
    ip,
    expiresAt
  };
  
  localStorage.setItem('adminSession', JSON.stringify(session));
  localStorage.setItem('isAdmin', 'true');
  
  // Log successful login
  logSecurityEvent({
    type: 'login_success',
    ip,
    username,
    details: `Admin logged in successfully`
  });
  
  return session;
}

// Validate admin session
export function validateAdminSession(): boolean {
  const sessionData = localStorage.getItem('adminSession');
  if (!sessionData) return false;
  
  try {
    const session: AdminSession = JSON.parse(sessionData);
    const now = Date.now();
    const lastActivity = new Date(session.lastActivity).getTime();
    const expiresAt = new Date(session.expiresAt).getTime();
    
    // Check if session has expired
    if (now > expiresAt || now - lastActivity > SESSION_TIMEOUT) {
      logSecurityEvent({
        type: 'session_expired',
        ip: session.ip,
        username: session.username,
        details: 'Session expired due to timeout'
      });
      destroyAdminSession();
      return false;
    }
    
    // Update last activity
    session.lastActivity = new Date().toISOString();
    localStorage.setItem('adminSession', JSON.stringify(session));
    
    return true;
  } catch (error) {
    return false;
  }
}

// Destroy admin session
export function destroyAdminSession(): void {
  const sessionData = localStorage.getItem('adminSession');
  if (sessionData) {
    try {
      const session: AdminSession = JSON.parse(sessionData);
      logSecurityEvent({
        type: 'login_success',
        ip: session.ip,
        username: session.username,
        details: 'Admin logged out'
      });
    } catch (error) {
      // Ignore error
    }
  }
  
  localStorage.removeItem('adminSession');
  localStorage.removeItem('isAdmin');
}

// Get current admin session
export function getCurrentAdminSession(): AdminSession | null {
  const sessionData = localStorage.getItem('adminSession');
  if (!sessionData) return null;
  
  try {
    return JSON.parse(sessionData);
  } catch (error) {
    return null;
  }
}

// Log security event
export function logSecurityEvent(event: Omit<SecurityLog, 'id' | 'timestamp' | 'userAgent'>): void {
  const logs: SecurityLog[] = JSON.parse(localStorage.getItem('securityLogs') || '[]');
  
  const securityLog: SecurityLog = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    ...event
  };
  
  logs.unshift(securityLog);
  
  // Keep only last 1000 logs
  if (logs.length > 1000) {
    logs.splice(1000);
  }
  
  localStorage.setItem('securityLogs', JSON.stringify(logs));
}

// Get security logs
export function getSecurityLogs(limit: number = 100): SecurityLog[] {
  const logs: SecurityLog[] = JSON.parse(localStorage.getItem('securityLogs') || '[]');
  return logs.slice(0, limit);
}

// Get simulated IP address (in production, this would come from server)
export function getClientIP(): string {
  // In a real app, this would be provided by the backend
  // For demo purposes, we'll generate a consistent IP based on browser fingerprint
  const stored = localStorage.getItem('clientIP');
  if (stored) return stored;
  
  // Generate pseudo-IP
  const ip = `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
  localStorage.setItem('clientIP', ip);
  return ip;
}

// Detect suspicious activity patterns
export function detectSuspiciousActivity(): string[] {
  const warnings: string[] = [];
  
  // Check for unusual login patterns
  const attempts = JSON.parse(localStorage.getItem('adminAttempts') || '{}');
  const lockouts = JSON.parse(localStorage.getItem('adminLockouts') || '{}');
  
  if (Object.keys(lockouts).length > 0) {
    warnings.push(`${Object.keys(lockouts).length} IP(s) currently locked out`);
  }
  
  const activeAttempts = Object.keys(attempts).length;
  if (activeAttempts > 3) {
    warnings.push(`${activeAttempts} IP(s) with failed login attempts`);
  }
  
  // Check for rapid fire requests
  const logs = getSecurityLogs(50);
  const recentLogs = logs.filter(log => 
    Date.now() - new Date(log.timestamp).getTime() < 60000 // Last minute
  );
  
  if (recentLogs.length > 20) {
    warnings.push('High volume of security events detected');
  }
  
  return warnings;
}

// Clear all security data (admin only)
export function clearSecurityData(): void {
  localStorage.removeItem('adminAttempts');
  localStorage.removeItem('adminLockouts');
  localStorage.removeItem('securityLogs');
}

// Export security statistics
export function getSecurityStats() {
  const logs = getSecurityLogs(1000);
  const attempts = JSON.parse(localStorage.getItem('adminAttempts') || '{}');
  const lockouts = JSON.parse(localStorage.getItem('adminLockouts') || '{}');
  
  return {
    totalEvents: logs.length,
    successfulLogins: logs.filter(l => l.type === 'login_success').length,
    failedAttempts: logs.filter(l => l.type === 'login_failed').length,
    activeAttempts: Object.keys(attempts).length,
    lockedIPs: Object.keys(lockouts).length,
    suspiciousActivity: logs.filter(l => l.type === 'suspicious_activity').length,
    lastLogin: logs.find(l => l.type === 'login_success')?.timestamp,
  };
}
