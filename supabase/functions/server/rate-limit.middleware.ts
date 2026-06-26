/**
 * Rate Limiting Middleware
 * Protects API endpoints from abuse
 */

import { Context } from "npm:hono";
import { logger } from "./logger.util.ts";

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  max: number; // Max requests per window
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

// In-memory store (for production, use Redis or Supabase)
const store: RateLimitStore = {};

/**
 * Clean up expired entries periodically
 */
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach(key => {
    if (store[key].resetTime < now) {
      delete store[key];
    }
  });
}, 60000); // Clean every minute

/**
 * Get client identifier from request
 */
function getClientId(c: Context): string {
  // Try to get user ID from auth context
  const auth = c.get('auth');
  if (auth?.userId) {
    return `user:${auth.userId}`;
  }

  // Fall back to IP address
  const ip = c.req.header('x-forwarded-for') ||
             c.req.header('x-real-ip') ||
             'unknown';
  return `ip:${ip}`;
}

/**
 * Rate limiting middleware factory
 */
export function rateLimit(config: RateLimitConfig) {
  const {
    windowMs,
    max,
    message = 'Too many requests, please try again later',
    skipSuccessfulRequests = false,
    skipFailedRequests = false,
  } = config;

  return async (c: Context, next: () => Promise<void>) => {
    const clientId = getClientId(c);
    const key = `${c.req.path}:${clientId}`;
    const now = Date.now();

    // Initialize or get current limit data
    if (!store[key] || store[key].resetTime < now) {
      store[key] = {
        count: 0,
        resetTime: now + windowMs,
      };
    }

    const limitData = store[key];

    // Check if limit exceeded
    if (limitData.count >= max) {
      const retryAfter = Math.ceil((limitData.resetTime - now) / 1000);

      logger.warn('Rate limit exceeded', {
        clientId,
        endpoint: c.req.path,
        limit: max,
        retryAfter,
      });

      c.header('X-RateLimit-Limit', max.toString());
      c.header('X-RateLimit-Remaining', '0');
      c.header('X-RateLimit-Reset', limitData.resetTime.toString());
      c.header('Retry-After', retryAfter.toString());

      return c.json({
        success: false,
        error: message,
        retryAfter,
      }, 429);
    }

    // Increment counter before request
    limitData.count++;

    // Set rate limit headers
    c.header('X-RateLimit-Limit', max.toString());
    c.header('X-RateLimit-Remaining', (max - limitData.count).toString());
    c.header('X-RateLimit-Reset', limitData.resetTime.toString());

    // Process request
    await next();

    // Optionally decrement on success/failure
    const status = c.res.status;
    if ((skipSuccessfulRequests && status < 400) ||
        (skipFailedRequests && status >= 400)) {
      limitData.count--;
    }
  };
}

/**
 * Predefined rate limit configurations
 */
export const rateLimitPresets = {
  // Strict limits for authentication endpoints
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 requests per 15 minutes
    message: 'Too many authentication attempts, please try again later',
  },

  // Moderate limits for API endpoints
  api: {
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
  },

  // Generous limits for read operations
  readOnly: {
    windowMs: 60 * 1000, // 1 minute
    max: 120, // 120 requests per minute
  },

  // Strict limits for write operations
  write: {
    windowMs: 60 * 1000, // 1 minute
    max: 20, // 20 requests per minute
  },

  // Very strict limits for admin operations
  admin: {
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 requests per minute
  },
};

/**
 * Create rate limiter with preset
 */
export function createRateLimiter(preset: keyof typeof rateLimitPresets) {
  return rateLimit(rateLimitPresets[preset]);
}

/**
 * Reset rate limit for a specific client and path
 * Useful for testing or manual override
 */
export function resetRateLimit(path: string, clientId: string): void {
  const key = `${path}:${clientId}`;
  delete store[key];
  logger.info('Rate limit reset', { path, clientId });
}

/**
 * Get current rate limit status for a client
 */
export function getRateLimitStatus(path: string, clientId: string): {
  count: number;
  remaining: number;
  resetTime: number;
} | null {
  const key = `${path}:${clientId}`;
  const limitData = store[key];

  if (!limitData || limitData.resetTime < Date.now()) {
    return null;
  }

  // Determine max from path pattern (simplified)
  const max = 60; // Default

  return {
    count: limitData.count,
    remaining: Math.max(0, max - limitData.count),
    resetTime: limitData.resetTime,
  };
}
