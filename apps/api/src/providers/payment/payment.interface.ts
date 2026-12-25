import type { PaymentProviderType } from '../../domain/types.js';

export interface InitiateTopUpResult {
  checkoutUrl?: string;
  trxId: string;
  provider: PaymentProviderType;
  autoApproved: boolean;
}

export interface VerifyPaymentResult {
  success: boolean;
  amount: number;
  trxId: string;
  provider: PaymentProviderType;
}

export interface IPaymentProvider {
  readonly name: PaymentProviderType;
  initiateTopUp(userId: string, amount: number, idempotencyKey?: string): Promise<InitiateTopUpResult>;
  verifyPayment(trxId: string, expectedAmount?: number): Promise<VerifyPaymentResult>;
}
