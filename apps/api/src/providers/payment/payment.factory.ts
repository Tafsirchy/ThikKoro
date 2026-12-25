import { env } from '../../config/env.js';
import { BkashPaymentProvider } from './bkash.provider.js';
import { MockPaymentProvider } from './mock-payment.provider.js';
import type { IPaymentProvider } from './payment.interface.js';

let cached: IPaymentProvider | null = null;

export function getPaymentProvider(): IPaymentProvider {
  if (!cached) {
    cached = env.PAYMENT_PROVIDER === 'bkash' ? new BkashPaymentProvider() : new MockPaymentProvider();
  }
  return cached;
}
