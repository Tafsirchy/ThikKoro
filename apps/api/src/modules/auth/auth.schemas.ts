import { z } from 'zod';
import { BD_PHONE_REGEX } from '../../config/constants.js';

export const requestOtpSchema = z.object({
  phone: z.string().trim().regex(BD_PHONE_REGEX, 'Enter a valid 11-digit Bangladesh phone number (e.g., 017XXXXXXXX).'),
});

export const verifyOtpSchema = z.object({
  phone: z.string().trim().regex(BD_PHONE_REGEX, 'Enter a valid 11-digit Bangladesh phone number.'),
  otp: z.string().trim().regex(/^\d{4,8}$/, 'Enter a valid numeric OTP code.'),
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(['CUSTOMER', 'TECHNICIAN']).optional(),
  area: z.string().trim().min(2).max(60).optional(),
});

export const demoLoginSchema = z.object({
  role: z.enum(['CUSTOMER', 'TECHNICIAN', 'ADMIN']),
  userId: z.string().trim().optional(),
});
