import { env } from '../../config/env.js';
import { MockSmsProvider } from './mock-sms.provider.js';
import type { ISmsProvider } from './sms.interface.js';
import { SslSmsProvider } from './ssl-sms.provider.js';

let cached: ISmsProvider | null = null;

export function getSmsProvider(): ISmsProvider {
  if (!cached) {
    cached = env.SMS_PROVIDER === 'sslwireless' ? new SslSmsProvider() : new MockSmsProvider();
  }
  return cached;
}
