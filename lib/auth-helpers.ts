/**
 * Authentication helper functions
 */

import { NextResponse } from 'next/server';

export interface ApiResponse<T = any> {
  message: string;
  data?: T;
  error?: string;
}

/**
 * Create a success response
 */
export function successResponse<T>(
  message: string,
  data?: T,
  status: number = 200
) {
  return NextResponse.json(
    {
      message,
      ...(data && { data }),
    },
    { status }
  );
}

/**
 * Create an error response
 */
export function errorResponse(
  message: string,
  status: number = 400,
  error?: string
) {
  return NextResponse.json(
    {
      message,
      ...(error && { error }),
    },
    { status }
  );
}

/**
 * Validate required fields
 */
export function validateRequired(
  data: Record<string, any>,
  fields: string[]
): string | null {
  for (const field of fields) {
    if (!data[field]) {
      return `${field} is required`;
    }
  }
  return null;
}

/**
 * Check if phone number looks valid (basic check)
 */
export function isValidPhoneFormat(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length >= 10 && cleaned.length <= 15;
}

/**
 * Validate OTP format
 */
export function isValidOtpFormat(otp: string): boolean {
  return /^\d{6}$/.test(otp);
}

/**
 * Generate random OTP
 */
export function generateOTP(length: number = 6): string {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return Math.floor(Math.random() * (max - min + 1) + min).toString();
}

/**
 * Check if time has expired
 */
export function hasExpired(expiryTime: string | Date): boolean {
  const expiry = typeof expiryTime === 'string' ? new Date(expiryTime) : expiryTime;
  return Date.now() > expiry.getTime();
}

/**
 * Calculate time remaining until expiry
 */
export function getTimeRemaining(expiryTime: string | Date): number {
  const expiry = typeof expiryTime === 'string' ? new Date(expiryTime) : expiryTime;
  const remaining = expiry.getTime() - Date.now();
  return Math.max(0, Math.ceil(remaining / 1000)); // Return seconds
}

/**
 * Validate JWT token structure (basic check)
 */
export function isValidTokenStructure(token: string): boolean {
  const parts = token.split('.');
  return parts.length === 3;
}

/**
 * Rate limit check helper
 */
export async function checkRateLimit(
  requests: Array<{ created_at: string }>,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  if (requests.length < maxRequests) {
    return false; // Not rate limited
  }

  const oldestRequest = new Date(requests[0].created_at);
  const timeSinceOldest = Date.now() - oldestRequest.getTime();

  return timeSinceOldest < windowMs; // Rate limited if oldest is within window
}

/**
 * Get retry after time (in seconds)
 */
export function getRetryAfter(oldestRequestTime: string): number {
  const oldestTime = new Date(oldestRequestTime).getTime();
  const retryAfter = oldestTime + 15 * 60 * 1000 - Date.now();
  return Math.ceil(retryAfter / 1000);
}

/**
 * Log authentication events (for security auditing)
 */
export function logAuthEvent(
  event: 'send_otp' | 'verify_otp' | 'signup' | 'login' | 'failed_otp',
  phoneNumber: string,
  details?: Record<string, any>
) {
  const timestamp = new Date().toISOString();
  const message = `[AUTH] ${event.toUpperCase()} - ${phoneNumber}`;

  if (process.env.NODE_ENV === 'development') {
    console.log(
      `[v0] ${message}`,
      details ? JSON.stringify(details, null, 2) : ''
    );
  }

  // TODO: Send to logging service (e.g., Sentry, LogRocket)
  // logToService({ timestamp, event, phoneNumber, details });
}

/**
 * Create auth cookie options
 */
export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 7 * 24 * 60 * 60, // 7 days
  };
}

/**
 * Create temp token cookie options (shorter expiry)
 */
export function getTempTokenCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 10 * 60, // 10 minutes
  };
}

/**
 * Format phone number for logging (mask sensitive info)
 */
export function maskPhoneForLogging(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `****${digits.slice(-4)}`;
}
