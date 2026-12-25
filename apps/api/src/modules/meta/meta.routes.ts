import { Router } from 'express';
import { DHAKA_AREAS } from '../../config/constants.js';
import { env } from '../../config/env.js';
import { getStore } from '../../repositories/index.js';
import { asyncHandler, sendOk } from '../../shared/http.js';

const router = Router();

router.get(
  '/bootstrap',
  asyncHandler(async (_req, res) => {
    const store = getStore();
    const categories = await store.listCategories(false);
    sendOk(res, {
      appMode: env.APP_MODE,
      providers: {
        db: store.mode,
        payment: env.PAYMENT_PROVIDER,
        sms: env.SMS_PROVIDER,
        storage: env.STORAGE_PROVIDER,
      },
      categories,
      areas: DHAKA_AREAS,
    });
  }),
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await getStore().listCategories(false);
    sendOk(res, categories);
  }),
);

router.get('/areas', (_req, res) => {
  sendOk(res, DHAKA_AREAS);
});

export default router;
