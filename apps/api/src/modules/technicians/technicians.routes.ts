import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { kycUploadMiddleware } from '../../middlewares/upload.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../shared/http.js';
import { techniciansController } from './technicians.controller.js';
import { createServiceSchema, submitVerificationSchema, updateServiceSchema } from './technicians.schemas.js';

const router = Router();

// Protected technician self-management routes (declared before /:id!)
router.get('/me/services', requireAuth, requireRole('TECHNICIAN'), asyncHandler(techniciansController.myServices));
router.post(
  '/services',
  requireAuth,
  requireRole('TECHNICIAN'),
  validate({ body: createServiceSchema }),
  asyncHandler(techniciansController.createService),
);
router.patch(
  '/services/:serviceId',
  requireAuth,
  requireRole('TECHNICIAN'),
  validate({ body: updateServiceSchema }),
  asyncHandler(techniciansController.updateService),
);
router.delete(
  '/services/:serviceId',
  requireAuth,
  requireRole('TECHNICIAN'),
  asyncHandler(techniciansController.deleteService),
);
router.post(
  '/verify',
  requireAuth,
  requireRole('TECHNICIAN'),
  kycUploadMiddleware,
  validate({ body: submitVerificationSchema }),
  asyncHandler(techniciansController.submitVerification),
);

// Public directory routes
router.get('/', asyncHandler(techniciansController.list));
router.get('/:id', asyncHandler(techniciansController.detail));

export default router;
