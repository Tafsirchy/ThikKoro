import { env } from '../../config/env.js';
import { ServiceUnavailableError } from '../../shared/errors.js';
import type { InitiateTopUpResult, IPaymentProvider, VerifyPaymentResult } from './payment.interface.js';

/**
 * Production bKash Tokenized Checkout adapter stub.
 * Activate by setting PAYMENT_PROVIDER="bkash" and BKASH_* keys in .env before handover.
 */
export class BkashPaymentProvider implements IPaymentProvider {
  readonly name = 'BKASH' as const;

  private ensureConfigured(): void {
    if (!env.BKASH_BASE_URL || !env.BKASH_APP_KEY || !env.BKASH_APP_SECRET || !env.BKASH_USERNAME || !env.BKASH_PASSWORD) {
      throw new ServiceUnavailableError(
        'bKash payment provider is not configured. Set BKASH_* environment variables or use PAYMENT_PROVIDER="mock".',
        'PAYMENT_NOT_CONFIGURED',
      );
    }
  }

  async initiateTopUp(_userId: string, _amount: number): Promise<InitiateTopUpResult> {
    this.ensureConfigured();
    // Wire bKash /tokenized/checkout/token/grant + /create here during handover
    throw new ServiceUnavailableError('bKash live checkout wiring pending merchant sandbox credentials.', 'BKASH_NOT_WIRED');
  }

  async verifyPayment(_trxId: string): Promise<VerifyPaymentResult> {
    this.ensureConfigured();
    throw new ServiceUnavailableError('bKash payment execute/query pending merchant sandbox credentials.', 'BKASH_NOT_WIRED');
  }
}
