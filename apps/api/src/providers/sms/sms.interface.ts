export interface ISmsProvider {
  readonly name: 'MOCK' | 'SSLWIRELESS';
  sendOtp(phone: string, otp: string): Promise<boolean>;
}
