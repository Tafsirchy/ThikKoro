import { logger } from '../../config/logger.js';
import type { ISmsProvider } from './sms.interface.js';

export class MockSmsProvider implements ISmsProvider {
  readonly name = 'MOCK' as const;

  async sendOtp(phone: string, otp: string): Promise<boolean> {
    logger.info('[MockSmsProvider] Demo OTP dispatched', { phone, otp });
    return true;
  }
}
