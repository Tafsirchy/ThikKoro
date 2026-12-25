import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { AuthPayload } from '../domain/types.js';

export function signAccessToken(payload: AuthPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    issuer: 'thikkoro-api',
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAccessToken(token: string): AuthPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: 'thikkoro-api',
  }) as AuthPayload;
  return {
    userId: decoded.userId,
    role: decoded.role,
    phone: decoded.phone,
    technicianProfileId: decoded.technicianProfileId,
  };
}

export function generateOtp(length = 6): string {
  const digits = [];
  for (let i = 0; i < length; i++) {
    digits.push(crypto.randomInt(0, 10).toString());
  }
  return digits.join('');
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Masks Bangladesh phone number: "01712345678" -> "017XX-XXXXXX"
 */
export function maskPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length < 4) return '01XXX-XXXXXX';
  return `${cleaned.slice(0, 3)}XX-XXXXXX`;
}

/**
 * Masks exact street address leaving only area visibility
 */
export function maskAddress(area: string): string {
  return `${area} (Contact unlock করে সম্পূর্ণ ঠিকানা দেখুন)`;
}

export function generateTrxId(prefix = 'MOCK-TRX'): string {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase().slice(-4);
  return `${prefix}-${stamp}${rand}`;
}

export function generateId(prefix = 'tk'): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}
