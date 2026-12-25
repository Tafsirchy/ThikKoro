import { OTP_CONFIG } from '../../config/constants.js';
import { env } from '../../config/env.js';
import type { UserRole } from '../../domain/types.js';
import { getSmsProvider } from '../../providers/sms/sms.factory.js';
import { getStore } from '../../repositories/index.js';
import { ForbiddenError, TooManyRequestsError, UnauthorizedError } from '../../shared/errors.js';
import { generateOtp, signAccessToken, timingSafeEqualStr } from '../../shared/security.js';

interface OtpRecord {
  code: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const otpStore = new Map<string, OtpRecord>();

export const authService = {
  async requestOtp(phone: string) {
    const now = Date.now();
    const existing = otpStore.get(phone);
    if (existing && !env.isDemo && now - existing.lastSentAt < OTP_CONFIG.cooldownMs) {
      throw new TooManyRequestsError('Please wait 30 seconds before requesting another OTP.');
    }

    const code = env.isDemo ? env.DEMO_FIXED_OTP : generateOtp(6);
    otpStore.set(phone, {
      code,
      expiresAt: now + OTP_CONFIG.ttlMs,
      attempts: 0,
      lastSentAt: now,
    });

    await getSmsProvider().sendOtp(phone, code);

    return {
      phone,
      expiresInSec: OTP_CONFIG.ttlMs / 1000,
      provider: getSmsProvider().name,
      ...(env.isDemo ? { demoOtpHint: env.DEMO_FIXED_OTP } : {}),
    };
  },

  async verifyOtp(input: { phone: string; otp: string; name?: string; role?: 'CUSTOMER' | 'TECHNICIAN'; area?: string }) {
    const record = otpStore.get(input.phone);
    const isDemoFixedMatch = env.isDemo && timingSafeEqualStr(input.otp, env.DEMO_FIXED_OTP);

    if (!isDemoFixedMatch) {
      if (!record) {
        throw new UnauthorizedError('No active OTP found for this phone number. Please request a new OTP.', 'OTP_MISSING');
      }
      if (Date.now() > record.expiresAt) {
        otpStore.delete(input.phone);
        throw new UnauthorizedError('OTP has expired. Please request a new one.', 'OTP_EXPIRED');
      }
      if (record.attempts >= OTP_CONFIG.maxAttempts) {
        otpStore.delete(input.phone);
        throw new TooManyRequestsError('Too many invalid OTP attempts. Please request a new OTP.');
      }
      if (!timingSafeEqualStr(record.code, input.otp)) {
        record.attempts += 1;
        throw new UnauthorizedError('Invalid OTP code.', 'OTP_INVALID');
      }
    }

    otpStore.delete(input.phone);

    const store = getStore();
    let user = await store.findUserByPhone(input.phone);
    let technicianProfile = user ? await store.findTechnicianByUserId(user.id) : null;

    if (!user) {
      const created = await store.createUser({
        phone: input.phone,
        name: input.name ?? `User ${input.phone.slice(-4)}`,
        role: input.role ?? 'CUSTOMER',
        area: input.area ?? 'Uttara',
        isVerified: true,
      });
      user = created.user;
      technicianProfile = created.technicianProfile;
    }

    const wallet = technicianProfile ? await store.getWalletByTechnicianId(technicianProfile.id) : null;
    const token = signAccessToken({
      userId: user.id,
      role: user.role,
      phone: user.phone,
      technicianProfileId: technicianProfile?.id,
    });

    return {
      token,
      user,
      technicianProfile,
      walletBalance: wallet?.balance ?? null,
    };
  },

  async demoLogin(role: UserRole, userId?: string) {
    if (!env.isDemo) {
      throw new ForbiddenError('Demo login is strictly disabled in production mode.', 'DEMO_MODE_DISABLED');
    }

    const store = getStore();
    const user = userId ? await store.findUserById(userId) : await store.findFirstUserByRole(role);
    if (!user) {
      throw new UnauthorizedError(`No seeded demo user found for role ${role}.`);
    }

    const technicianProfile = user.role === 'TECHNICIAN' ? await store.findTechnicianByUserId(user.id) : null;
    const wallet = technicianProfile ? await store.getWalletByTechnicianId(technicianProfile.id) : null;

    const token = signAccessToken({
      userId: user.id,
      role: user.role,
      phone: user.phone,
      technicianProfileId: technicianProfile?.id,
    });

    return {
      token,
      user,
      technicianProfile,
      walletBalance: wallet?.balance ?? null,
    };
  },

  async getMe(userId: string) {
    const store = getStore();
    const user = await store.findUserById(userId);
    if (!user) throw new UnauthorizedError('Account not found.');
    const technicianProfile = user.role === 'TECHNICIAN' ? await store.findTechnicianByUserId(user.id) : null;
    const wallet = technicianProfile ? await store.getWalletByTechnicianId(technicianProfile.id) : null;
    return {
      user,
      technicianProfile,
      walletBalance: wallet?.balance ?? null,
      appMode: env.APP_MODE,
    };
  },
};
