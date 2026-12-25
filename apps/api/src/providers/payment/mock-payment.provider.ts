import { logger } from '../../config/logger.js';
import { generateTrxId } from '../../shared/security.js';
import type { InitiateTopUpResult, IPaymentProvider, VerifyPaymentResult } from './payment.interface.js';

/**
 * Zero-cost demo payment provider mimicking bKash instant checkout.
 * Auto-approves top-ups and tracks pending mock amounts in-memory for verification.
 */
export class MockPaymentProvider implements IPaymentProvider {
  readonly name = 'MOCK' as const;
  private readonly ledger = new Map<string, number>();

  async initiateTopUp(userId: string, amount: number): Promise<InitiateTopUpResult> {
    const trxId = generateTrxId('MOCK-TRX');
    this.ledger.set(trxId, amount);
    logger.info('[MockPaymentProvider] Initiated demo top-up', { userId, amount, trxId });
    return {
      trxId,
      provider: this.name,
      autoApproved: true,
    };
  }

  async verifyPayment(trxId: string, expectedAmount?: number): Promise<VerifyPaymentResult> {
    const recorded = this.ledger.get(trxId) ?? expectedAmount ?? 0;
    this.ledger.delete(trxId);
    return {
      success: recorded > 0,
      amount: recorded,
      trxId,
      provider: this.name,
    };
  }
}
