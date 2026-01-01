/**
 * Frontend error handling utilities
 */

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    path?: string;
  };
}

export function parseApiError(error: any): string {
  if (error?.error?.message) {
    return error.error.message;
  }
  if (error?.message) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred';
}

export function getErrorCode(error: any): string | undefined {
  return error?.error?.code;
}

export function isRateLimitError(error: any): boolean {
  return getErrorCode(error) === 'RATE_LIMIT_EXCEEDED';
}

export function isValidationError(error: any): boolean {
  return getErrorCode(error) === 'VALIDATION_ERROR';
}

export function isNotFoundError(error: any): boolean {
  return getErrorCode(error) === 'NOT_FOUND';
}

