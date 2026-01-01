/**
 * Input validation utilities
 */

import { utils } from 'ethers';
import { logger } from './logger.js';

export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Validate Ethereum address
 */
export function validateAddress(address: string): void {
  if (!address || typeof address !== 'string') {
    throw new ValidationError('Address is required', 'address');
  }

  const normalized = address.trim().toLowerCase();

  if (!utils.isAddress(normalized)) {
    throw new ValidationError('Invalid Ethereum address format', 'address');
  }
}

/**
 * Validate block number
 */
export function validateBlockNumber(blockNumber: string | number | undefined): number | undefined {
  if (blockNumber === undefined || blockNumber === null) {
    return undefined;
  }

  const num = typeof blockNumber === 'string' ? parseInt(blockNumber, 10) : blockNumber;

  if (isNaN(num) || num < 0) {
    throw new ValidationError('Invalid block number', 'fromBlock');
  }

  return num;
}

/**
 * Sanitize address (normalize and validate)
 */
export function sanitizeAddress(address: string): string {
  validateAddress(address);
  return address.trim().toLowerCase();
}

/**
 * Validate and sanitize request parameters
 */
export function validatePaperTrailParams(address: string, fromBlock?: string | number) {
  const sanitizedAddress = sanitizeAddress(address);
  const validatedBlock = validateBlockNumber(fromBlock);

  return {
    address: sanitizedAddress,
    fromBlock: validatedBlock,
  };
}

