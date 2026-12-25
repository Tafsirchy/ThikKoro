import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { getPaymentProvider } from '../../providers/payment/payment.factory.js';
import { getStore } from '../../repositories/index.js';
import { ForbiddenError } from '../../shared/errors.js';
import { asyncHandler, parsePagination, sendOk } from '../../shared/http.js';

const topUpSchema = z.object({
  amount: z.coerce.number().int().min(50, 'Minimum top-up is 50 BDT.').max(20000, 'Maximum top-up is 20,000 BDT.'),
  idempotencyKey: z.string().trim().min(4).max(100).optional(),
});

const router = Router();

router.get(
  '/',
  requireAuth,
  requireRole('TECHNICIAN'),
  asyncHandler(async (req, res) => {
    const techId = req.user!.technicianProfileId;
    if (!techId) throw new ForbiddenError('Technician profile required.');
    const store = getStore();
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const wallet = await store.getWalletByTechnicianId(techId);
    if (!wallet) {
      sendOk(res, { balance: 0, transactions: [] }, { total: 0, page, limit });
      return;
    }
    const txs = await store.listWalletTransactions(wallet.id, page, limit);
    sendOk(
      res,
      { walletId: wallet.id, balance: wallet.balance, updatedAt: wallet.updatedAt, transactions: txs.items },
      { total: txs.total, page, limit },
    );
  }),
);

router.post(
  '/topup',
  requireAuth,
  requireRole('TECHNICIAN'),
  validate({ body: topUpSchema }),
  asyncHandler(async (req, res) => {
    const techId = req.user!.technicianProfileId;
    if (!techId) throw new ForbiddenError('Technician profile required.');

    const { amount, idempotencyKey } = req.body as { amount: number; idempotencyKey?: string };
    const provider = getPaymentProvider();
    const initResult = await provider.initiateTopUp(req.user!.userId, amount, idempotencyKey);

    if (!initResult.autoApproved) {
      // Production bKash flow redirects user to checkoutUrl first
      sendOk(res, {
        status: 'PENDING',
        provider: initResult.provider,
        trxId: initResult.trxId,
        checkoutUrl: initResult.checkoutUrl,
      });
      return;
    }

    const verified = await provider.verifyPayment(initResult.trxId, amount);
    const result = await getStore().topUpWalletAtomic({
      technicianId: techId,
      amount: verified.amount,
      provider: verified.provider,
      trxId: verified.trxId,
      idempotencyKey: idempotencyKey ?? null,
      description: verified.provider === 'MOCK' ? 'Demo Lead-Credit Top-Up (Mock bKash)' : 'bKash Lead-Credit Top-Up',
    });

    sendOk(res, {
      status: 'SUCCESS',
      balance: result.wallet.balance,
      transaction: result.transaction,
      idempotentReplay: result.idempotentReplay,
    });
  }),
);

export default router;
