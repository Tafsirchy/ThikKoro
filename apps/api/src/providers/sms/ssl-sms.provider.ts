import { env } from '../../config/env.js';
import { ServiceUnavailableError } from '../../shared/errors.js';
import type { ISmsProvider } from './sms.interface.js';

/**
 * Production SSL Wireless SMS Gateway adapter stub.
 * Activate by setting SMS_PROVIDER="sslwireless" and SSL_SMS_API_TOKEN in .env before handover.
 */
export class SslSmsProvider implements ISmsProvider {
  readonly name = 'SSLWIRELESS' as const;

  async sendOtp(phone: string, otp: string): Promise<boolean> {
    if (!env.SSL_SMS_API_TOKEN || !env.SSL_SMS_SID) {
      throw new ServiceUnavailableError(
        'SSL Wireless SMS provider is not configured. Set SSL_SMS_API_TOKEN and SSL_SMS_SID.',
        'SMS_NOT_CONFIGURED',
      );
    }

    const res = await fetch('https://smsplus.sslwireless.com/api/v3/send-sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_token: env.SSL_SMS_API_TOKEN,
        sid: env.SSL_SMS_SID,
        msisdn: `88${phone}`,
        sms: `আপনার ThikKoro লগইন OTP কোড: ${otp}। ৫ মিনিটের মধ্যে ব্যবহার করুন।`,
        csms_id: `TK-${Date.now()}`,
      }),
    });

    return res.ok;
  }
}
