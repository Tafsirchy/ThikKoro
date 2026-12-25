import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { getStore } from '../../repositories/index.js';
import { asyncHandler, sendCreated } from '../../shared/http.js';

const createReviewSchema = z.object({
  jobId: z.string().trim().min(2),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Please write a short review comment.').max(600),
});

const router = Router();

router.post(
  '/',
  requireAuth,
  requireRole('CUSTOMER'),
  validate({ body: createReviewSchema }),
  asyncHandler(async (req, res) => {
    const review = await getStore().createReviewAtomic({
      jobId: req.body.jobId,
      customerId: req.user!.userId,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    sendCreated(res, review);
  }),
);

export default router;
