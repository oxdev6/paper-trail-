/**
 * Rate limiting middleware
 */

import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

class RateLimiter {
  private store: RateLimitStore = {};
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  private getKey(req: Request): string {
    // Use IP address or API key if available
    return req.ip || req.socket.remoteAddress || 'unknown';
  }

  private cleanup(): void {
    const now = Date.now();
    Object.keys(this.store).forEach(key => {
      if (this.store[key].resetTime < now) {
        delete this.store[key];
      }
    });
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      // Cleanup old entries periodically
      if (Math.random() < 0.1) {
        this.cleanup();
      }

      const key = this.getKey(req);
      const now = Date.now();

      if (!this.store[key] || this.store[key].resetTime < now) {
        this.store[key] = {
          count: 1,
          resetTime: now + this.windowMs,
        };
        return next();
      }

      if (this.store[key].count >= this.maxRequests) {
        logger.warn('Rate limit exceeded', { key, count: this.store[key].count });
        res.status(429).json({
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests. Please try again later.',
            retryAfter: Math.ceil((this.store[key].resetTime - now) / 1000),
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      this.store[key].count++;
      next();
    };
  }
}

// Create rate limiter instances
export const generalRateLimiter = new RateLimiter(60000, 100); // 100 requests per minute
export const paperTrailRateLimiter = new RateLimiter(60000, 10); // 10 requests per minute for paper trail

