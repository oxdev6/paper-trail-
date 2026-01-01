/**
 * Express server for Paper Trail API
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { ethers } from 'ethers';
import { PaperTrailEngine } from '../core/paperTrail.js';
import { logger } from '../utils/logger.js';
import { requestLogger } from '../middleware/requestLogger.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { generalRateLimiter, paperTrailRateLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../utils/errors.js';
import { validatePaperTrailParams, ValidationError } from '../utils/validation.js';
import { NotFoundError, BadRequestError, ServiceUnavailableError } from '../utils/errors.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Security and CORS - allow all origins in development
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use(requestLogger);

// Rate limiting
app.use(generalRateLimiter.middleware());

// Initialize provider and engine
const rpcUrl = process.env.RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/demo';
if (!process.env.RPC_URL) {
  logger.warn('Using default RPC URL. Set RPC_URL environment variable for production.');
}

const provider = new ethers.providers.JsonRpcProvider(rpcUrl);
const engine = new PaperTrailEngine(provider);

// In-memory cache for paper trails (in production, use a database)
const cache = new Map<string, { trail: any; timestamp: number }>();
const CACHE_TTL = parseInt(process.env.CACHE_TTL || '300000', 10); // 5 minutes default

/**
 * GET /api/paper-trail/:address
 * Get paper trail for a wallet address
 */
app.get(
  '/api/paper-trail/:address',
  paperTrailRateLimiter.middleware(),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { address, fromBlock } = validatePaperTrailParams(
      req.params.address,
      req.query.fromBlock as string | undefined
    );

    // Check cache
    const cached = cache.get(address);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      logger.debug('Returning cached paper trail', { address });
      return res.json({
        ...cached.trail,
        cached: true,
        cacheAge: Date.now() - cached.timestamp,
      });
    }

    logger.info('Generating paper trail', { address, fromBlock });

    // Generate paper trail with timeout
    const timeout = setTimeout(() => {
      throw new ServiceUnavailableError('Paper trail generation timed out. The wallet may have too much history. Try again or use a smaller block range.');
    }, 180000); // 3 minute timeout for large wallets

    try {
      const trail = await engine.generatePaperTrail(address, fromBlock);
      clearTimeout(timeout);

      // Cache result
      cache.set(address, { trail, timestamp: Date.now() });

      logger.info('Paper trail generated successfully', {
        address,
        totalPermissions: trail.permissions.length,
        active: trail.totalActive,
      });

      res.json({
        ...trail,
        cached: false,
      });
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  })
);

/**
 * GET /api/paper-trail/:address/changes
 * Get changes in permissions over time
 */
app.get(
  '/api/paper-trail/:address/changes',
  paperTrailRateLimiter.middleware(),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { address } = validatePaperTrailParams(req.params.address);

    // Get previous trail from cache
    const cached = cache.get(address);
    if (!cached) {
      throw new NotFoundError(
        'No previous paper trail found. Generate a paper trail first.'
      );
    }

    const previousTrail = cached.trail;

    logger.info('Checking for changes', { address });

    // Generate current trail
    const currentTrail = await engine.generatePaperTrail(address);

    // Get changes
    const changes = await engine.getChanges(address, previousTrail, currentTrail);

    logger.info('Changes detected', {
      address,
      changeCount: changes.length,
      previousTotal: previousTrail.totalActive,
      currentTotal: currentTrail.totalActive,
    });

    res.json({
      address,
      changes,
      previousTotal: previousTrail.totalActive,
      currentTotal: currentTrail.totalActive,
      timestamp: new Date().toISOString(),
    });
  })
);

/**
 * GET /api/health
 * Health check endpoint
 */
app.get('/api/health', (req: express.Request, res: express.Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: NODE_ENV,
    version: process.env.npm_package_version || '1.0.0',
  });
});

/**
 * GET /api/permission/:address/:permissionId
 * Get details for a specific permission
 */
app.get(
  '/api/permission/:address/:permissionId',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { address } = validatePaperTrailParams(req.params.address);
    const permissionId = req.params.permissionId;

    if (!permissionId) {
      throw new BadRequestError('Permission ID is required', 'MISSING_PERMISSION_ID');
    }

    logger.debug('Fetching permission', { address, permissionId });

    // Get paper trail
    const trail = await engine.generatePaperTrail(address);

    // Find permission by ID
    const permission = trail.permissions.find(
      (p, idx) => idx.toString() === permissionId || getPermissionId(p) === permissionId
    );

    if (!permission) {
      throw new NotFoundError('Permission not found');
    }

    res.json(permission);
  })
);

function getPermissionId(permission: any): string {
  const p = permission.permission;
  if (p.type.includes('APPROVAL')) {
    return `${p.type}-${p.tokenAddress}-${p.spender}-${p.tokenId || ''}`;
  } else if (p.type.includes('OPERATOR')) {
    return `${p.type}-${p.contractAddress}-${p.operator}`;
  } else {
    return `${p.type}-${p.tokenAddress}-${p.spender}`;
  }
}

// Global error handler (must be last)
app.use(errorHandler);

// 404 handler
app.use((req: express.Request, res: express.Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
      timestamp: new Date().toISOString(),
    },
  });
});

// Start server
const server = app.listen(PORT, () => {
  logger.info('Paper Trail API server started', {
    port: PORT,
    environment: NODE_ENV,
    rpcUrl: rpcUrl.replace(/\/v2\/[^/]+/, '/v2/***'), // Mask API key in logs
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

