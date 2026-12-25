import { z } from 'zod';

const stringArrayPreprocess = z.preprocess((val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return [trimmed];
      }
    }
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}, z.array(z.string().min(1)).min(1, 'Provide at least one item.'));

export const submitVerificationSchema = z.object({
  bio: z.string().trim().max(600).optional(),
  experienceYears: z.coerce.number().int().min(0).max(50).optional(),
  nidNumber: z.string().trim().regex(/^\d{10,17}$/, 'NID number must be 10 to 17 digits.'),
  skills: stringArrayPreprocess,
  serviceAreas: stringArrayPreprocess,
  nidFrontUrl: z.string().url().optional(),
  nidBackUrl: z.string().url().optional(),
  selfieUrl: z.string().url().optional(),
});

export const createServiceSchema = z.object({
  categorySlug: z.string().trim().min(2).max(50),
  title: z.string().trim().min(4).max(120),
  baseVisitFee: z.coerce.number().int().min(50).max(10000),
  description: z.string().trim().min(8).max(800),
});

export const updateServiceSchema = z.object({
  title: z.string().trim().min(4).max(120).optional(),
  baseVisitFee: z.coerce.number().int().min(50).max(10000).optional(),
  description: z.string().trim().min(8).max(800).optional(),
  isActive: z.boolean().optional(),
});
