import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { validate } from '../../middlewares/validate.js';
import { asyncHandler } from '../../shared/http.js';
import { authController } from './auth.controller.js';
import { demoLoginSchema, requestOtpSchema, verifyOtpSchema } from './auth.schemas.js';

const router = Router();
const otpLimiter = createRateLimiter({ windowMs: 60_000, max: 10, keyPrefix: 'otp' });

router.post('/request-otp', otpLimiter, validate({ body: requestOtpSchema }), asyncHandler(authController.requestOtp));
router.post('/verify-otp', otpLimiter, validate({ body: verifyOtpSchema }), asyncHandler(authController.verifyOtp));
router.post('/demo-login', validate({ body: demoLoginSchema }), asyncHandler(authController.demoLogin));
router.get('/me', requireAuth, asyncHandler(authController.me));

export default router;
