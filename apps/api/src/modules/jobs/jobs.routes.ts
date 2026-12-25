import { Router } from 'express';
import { optionalAuth, requireAuth, requireRole } from '../../middlewares/auth.js';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { jobUploadMiddleware } from '../../middlewares/upload.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../shared/http.js';
import { jobsController } from './jobs.controller.js';
import { createJobSchema, listJobsQuerySchema, updateJobStatusSchema } from './jobs.schemas.js';

const router = Router();
const unlockLimiter = createRateLimiter({ windowMs: 60_000, max: 30, keyPrefix: 'unlock' });

router.get('/', optionalAuth, validate({ query: listJobsQuerySchema }), asyncHandler(jobsController.list));
router.get('/:id', optionalAuth, asyncHandler(jobsController.getById));
router.post(
  '/',
  requireAuth,
  requireRole('CUSTOMER', 'ADMIN'),
  jobUploadMiddleware,
  validate({ body: createJobSchema }),
  asyncHandler(jobsController.create),
);
router.post(
  '/:id/unlock',
  requireAuth,
  requireRole('TECHNICIAN'),
  unlockLimiter,
  asyncHandler(jobsController.unlock),
);
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('CUSTOMER', 'ADMIN'),
  validate({ body: updateJobStatusSchema }),
  asyncHandler(jobsController.updateStatus),
);

export default router;
