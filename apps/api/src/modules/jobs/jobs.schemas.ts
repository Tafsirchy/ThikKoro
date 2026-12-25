import { z } from 'zod';
import { BD_PHONE_REGEX } from '../../config/constants.js';

export const createJobSchema = z.object({
  categorySlug: z.string().trim().min(2).max(50),
  title: z.string().trim().min(5, 'Title must be at least 5 characters.').max(140),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(2000),
  area: z.string().trim().min(2).max(60),
  exactAddress: z.string().trim().min(5).max(300),
  contactPhone: z.string().trim().regex(BD_PHONE_REGEX, 'Enter a valid Bangladesh mobile number (e.g., 017XXXXXXXX).'),
  preferredTime: z.string().trim().max(100).optional(),
  voiceDurationSec: z.coerce.number().int().min(1).max(30).optional(),
});

export const listJobsQuerySchema = z.object({
  area: z.string().trim().optional(),
  category: z.string().trim().optional(),
  status: z.enum(['OPEN', 'ASSIGNED', 'COMPLETED', 'CANCELLED']).optional(),
  mine: z.enum(['true', 'false']).optional(),
  unlockedOnly: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const updateJobStatusSchema = z.object({
  status: z.enum(['ASSIGNED', 'COMPLETED', 'CANCELLED']),
  assignedTechnicianId: z.string().trim().optional(),
});
