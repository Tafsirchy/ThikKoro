import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { getStore } from '../../repositories/index.js';
import { asyncHandler, getParam, parsePagination, sendOk } from '../../shared/http.js';

const verifyDecisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  rejectionReason: z.string().trim().max(300).optional(),
});

const updateCategorySchema = z.object({
  unlockCost: z.coerce.number().int().min(0).max(500).optional(),
  maxUnlocks: z.coerce.number().int().min(1).max(10).optional(),
  isActive: z.boolean().optional(),
});

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const stats = await getStore().getAdminStats();
    sendOk(res, stats);
  }),
);

router.get(
  '/technicians/pending',
  asyncHandler(async (_req, res) => {
    const items = await getStore().listPendingTechnicians();
    sendOk(res, items);
  }),
);

router.patch(
  '/technicians/:id/verify',
  validate({ body: verifyDecisionSchema }),
  asyncHandler(async (req, res) => {
    const updated = await getStore().reviewTechnicianVerification(
      getParam(req.params.id),
      req.body.status,
      req.body.rejectionReason,
    );
    sendOk(res, updated);
  }),
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await getStore().listCategories(true);
    sendOk(res, categories);
  }),
);

router.patch(
  '/categories/:id',
  validate({ body: updateCategorySchema }),
  asyncHandler(async (req, res) => {
    const updated = await getStore().updateCategory(getParam(req.params.id), req.body);
    sendOk(res, updated);
  }),
);

router.get(
  '/transactions',
  asyncHandler(async (req, res) => {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const result = await getStore().listAllTransactions(page, limit);
    sendOk(res, result.items, { total: result.total, page, limit });
  }),
);

export default router;
