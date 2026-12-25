'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Clock3,
  KeyRound,
  Phone,
  PhoneCall,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { apiRequest } from '@/lib/api';
import type { TechnicianProfile, User } from '@/lib/types';

export default function LoginPage() {
  const { appMode, areas, locale, setSession, demoSwitchRole, toast } = useApp();
  const router = useRouter();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'TECHNICIAN'>('CUSTOMER');
  const [area, setArea] = useState('Uttara');
  const [hint, setHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await apiRequest<{ demoOtpHint?: string }>('/api/auth/request-otp', {
        method: 'POST',
        token: null,
        body: JSON.stringify({ phone: phone.trim() }),
      });
      setHint(data.demoOtpHint ?? null);
      setStep('otp');
      toast(locale === 'bn' ? 'OTP পাঠানো হয়েছে!' : 'OTP sent successfully!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'OTP পাঠানো যায়নি', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await apiRequest<{
        token: string;
        user: User;
        technicianProfile: TechnicianProfile | null;
        walletBalance: number | null;
      }>('/api/auth/verify-otp', {
        method: 'POST',
        token: null,
        body: JSON.stringify({
          phone: phone.trim(),
          otp: otp.trim(),
          ...(name.trim() ? { name: name.trim() } : {}),
          role,
          area,
        }),
      });
      setSession(data.token, data.user, data.technicianProfile, data.walletBalance);
      toast(locale === 'bn' ? `স্বাগতম, ${data.user.name}!` : `Welcome, ${data.user.name}!`, 'success');
      if (data.user.role === 'ADMIN') router.push('/admin');
      else if (data.user.role === 'TECHNICIAN') router.push('/technician');
      else router.push('/customer');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'OTP যাচাই ব্যর্থ হয়েছে', 'error');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (nextRole: 'CUSTOMER' | 'TECHNICIAN' | 'ADMIN', userId: string, href: string) => {
    const ok = await demoSwitchRole(nextRole, userId);
    if (ok) router.push(href);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#E6F4F1] via-[#F2F8F6] to-[#F8FAFC] py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Friendly Mascot Welcome Column */}
        <div className="lg:col-span-5 text-center flex flex-col items-center">
          <div className="relative flex flex-col items-center">
            <span className="mb-2 inline-block rounded-2xl bg-white border-2 border-[#083333] px-4 py-1.5 text-xs sm:text-sm font-extrabold text-[#083333] shadow-[0_6px_14px_rgba(8,51,51,0.08)]">
              {step === 'phone'
                ? locale === 'bn'
                  ? 'হাই! চলো, একসাথে শুরু করি!'
                  : 'Hi! Ready to get started?'
                : locale === 'bn'
                  ? 'OTP কোডটা দাও, আমি অপেক্ষায় আছি!'
                  : 'Enter your OTP — almost in!'}
            </span>

            <img
              src="/images/thikkoro-mascot.png"
              alt="ThikKoro friendly mascot"
              width={210}
              height={271}
              className="w-40 sm:w-48 lg:w-52 h-auto object-contain select-none pointer-events-none animate-mascot-float drop-shadow-[0_14px_22px_rgba(8,51,51,0.14)]"
            />
            <div
              aria-hidden="true"
              className="animate-shadow-breath -mt-2.5 w-32 sm:w-36 h-3 rounded-full bg-[#083333]/20 blur-[5px]"
            />
          </div>

          <h2 className="mt-5 text-2xl sm:text-[1.7rem] font-extrabold text-[#083333] tracking-tight text-balance">
            {locale === 'bn' ? 'বিশ্বস্ত সার্ভিস এখন এক ক্লিকে' : 'Trusted repairs, one login away'}
          </h2>
          <p className="mt-2 text-sm text-[#475569] max-w-[34ch] leading-relaxed">
            {locale === 'bn'
              ? 'কোনো পাসওয়ার্ড মনে রাখার ঝামেলা নেই — শুধু মোবাইল নম্বর আর OTP!'
              : 'No passwords to remember — just your phone number and a quick OTP.'}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] font-bold text-[#0D4F4F]">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#0D4F4F]/15 px-3 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0D4F4F]" />
              {locale === 'bn' ? 'NID ভেরিফায়েড' : 'NID Verified'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#0D4F4F]/15 px-3 py-1.5">
              <Banknote className="w-3.5 h-3.5 text-[#10B981]" />
              {locale === 'bn' ? '১০০% ক্যাশ' : '100% Cash'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-[#0D4F4F]/15 px-3 py-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#D97706]" />
              {locale === 'bn' ? 'সর্বোচ্চ ৩ কল' : 'Max 3 Calls'}
            </span>
          </div>
        </div>

        {/* Right Clean Auth Card */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl bg-white border border-[#0D4F4F]/12 p-6 sm:p-8 shadow-[0_14px_34px_rgba(8,51,51,0.08)]">
            <div className="text-center sm:text-left">
              <h1 className="text-2xl font-extrabold text-[#083333] tracking-tight">
                {locale === 'bn' ? 'লগইন / সাইনআপ করুন' : 'Sign in or create account'}
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                {locale === 'bn'
                  ? 'নতুন মোবাইল নম্বর হলে সাথে সাথে অ্যাকাউন্ট তৈরি হয়ে যাবে।'
                  : 'New numbers are automatically registered in seconds.'}
              </p>
            </div>

            {step === 'phone' ? (
              <form onSubmit={(e) => void handleRequestOtp(e)} className="mt-6 space-y-5">
                {/* Clean Role Segmented Control */}
                <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-[#F1F8F6] border border-[#0D4F4F]/10">
                  <button
                    type="button"
                    onClick={() => setRole('CUSTOMER')}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
                      role === 'CUSTOMER'
                        ? 'bg-white text-[#083333] shadow-[0_4px_12px_rgba(8,51,51,0.08)] border border-[#0D4F4F]/15'
                        : 'text-[#64748B] hover:text-[#083333]'
                    }`}
                  >
                    <UserCheck className={`w-4 h-4 ${role === 'CUSTOMER' ? 'text-[#0D4F4F]' : ''}`} />
                    <span>{locale === 'bn' ? 'কাস্টমার' : 'Customer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('TECHNICIAN')}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
                      role === 'TECHNICIAN'
                        ? 'bg-white text-[#083333] shadow-[0_4px_12px_rgba(8,51,51,0.08)] border border-[#0D4F4F]/15'
                        : 'text-[#64748B] hover:text-[#083333]'
                    }`}
                  >
                    <Wrench className={`w-4 h-4 ${role === 'TECHNICIAN' ? 'text-[#D97706]' : ''}`} />
                    <span>{locale === 'bn' ? 'টেকনিশিয়ান' : 'Technician'}</span>
                  </button>
                </div>

                {/* Phone Input */}
                <div>
                  <label className="block text-sm font-bold text-[#083333] mb-1.5">
                    {locale === 'bn' ? 'মোবাইল নম্বর' : 'Mobile number'}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#0D4F4F] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white pl-11 pr-4 py-3 text-sm font-semibold text-[#0F172A] focus:border-[#0D4F4F] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Optional Name & Area */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#475569] mb-1.5">
                      {locale === 'bn' ? 'আপনার নাম (ঐচ্ছিক)' : 'Your name (optional)'}
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={locale === 'bn' ? 'যেমন: ফারহানা আক্তার' : 'e.g., Farhana Akter'}
                      className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-2.5 text-sm text-[#0F172A] focus:border-[#0D4F4F] focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#475569] mb-1.5">
                      {locale === 'bn' ? 'এলাকা (ঢাকা)' : 'Area (Dhaka)'}
                    </label>
                    <select
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#0D4F4F] focus:outline-none transition-colors"
                    >
                      {areas.map((a) => (
                        <option key={a.name} value={a.name}>
                          {locale === 'bn' ? `${a.nameBn} (${a.name})` : a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F59E0B] px-6 py-3.5 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white shadow-[0_8px_20px_rgba(245,158,11,0.28)] transition-all disabled:opacity-60 cursor-pointer"
                >
                  {loading
                    ? locale === 'bn'
                      ? 'পাঠানো হচ্ছে...'
                      : 'Sending...'
                    : locale === 'bn'
                      ? 'OTP কোড পাঠান'
                      : 'Send OTP code'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleVerifyOtp(e)} className="mt-6 space-y-5">
                {hint && (
                  <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/40 px-4 py-3 text-xs text-[#92400E] font-semibold flex items-center justify-between gap-2">
                    <span>{locale === 'bn' ? 'ডেমো OTP কোড:' : 'Demo OTP code:'}</span>
                    <span className="font-mono text-base font-extrabold tracking-widest text-[#083333]">
                      {hint}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold text-[#083333] mb-1.5">
                    {locale === 'bn' ? `OTP কোড লিখুন (${phone})` : `Enter OTP sent to ${phone}`}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#0D4F4F] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white pl-11 pr-4 py-3 text-base font-bold tracking-[0.25em] font-mono text-[#083333] focus:border-[#0D4F4F] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0D4F4F] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#083333] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading
                    ? locale === 'bn'
                      ? 'যাচাই হচ্ছে...'
                      : 'Verifying...'
                    : locale === 'bn'
                      ? 'ভেরিফাই ও লগইন করুন'
                      : 'Verify & sign in'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#475569] hover:text-[#0D4F4F] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {locale === 'bn' ? 'নম্বর পরিবর্তন করুন' : 'Change phone number'}
                </button>
              </form>
            )}

            {/* Clean Demo Quick-Login Grid */}
            {appMode === 'demo' && (
              <div className="mt-7 pt-6 border-t border-[#E2E8F0]">
                <p className="text-center text-xs font-bold text-[#64748B] mb-3.5">
                  {locale === 'bn' ? 'অথবা ১ ক্লিকে ডেমো অ্যাকাউন্ট টেস্ট করুন' : 'Or try a demo account in one click'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    {
                      role: 'CUSTOMER' as const,
                      userId: 'usr_cust_1',
                      href: '/customer',
                      icon: <UserCheck className="w-4 h-4 text-[#0D4F4F]" />,
                      bg: 'bg-[#E6F4F1]',
                      title: locale === 'bn' ? 'কাস্টমার' : 'Customer',
                      sub: 'Farhana Akter',
                    },
                    {
                      role: 'TECHNICIAN' as const,
                      userId: 'usr_tech_1',
                      href: '/technician',
                      icon: <Wrench className="w-4 h-4 text-[#D97706]" />,
                      bg: 'bg-[#FEF3C7]',
                      title: locale === 'bn' ? 'টেকনিশিয়ান (Verified)' : 'Verified Tech',
                      sub: 'Rakibul · ৳320',
                    },
                    {
                      role: 'TECHNICIAN' as const,
                      userId: 'usr_tech_5',
                      href: '/technician',
                      icon: <Clock3 className="w-4 h-4 text-[#475569]" />,
                      bg: 'bg-[#F1F5F9]',
                      title: locale === 'bn' ? 'টেকনিশিয়ান (Pending)' : 'Pending NID Tech',
                      sub: 'Ariful Islam',
                    },
                    {
                      role: 'ADMIN' as const,
                      userId: 'usr_admin_1',
                      href: '/admin',
                      icon: <ShieldCheck className="w-4 h-4 text-[#059669]" />,
                      bg: 'bg-[#DCFCE7]',
                      title: locale === 'bn' ? 'অ্যাডমিন' : 'Admin',
                      sub: 'Tahmidul Haque',
                    },
                  ].map((item) => (
                    <button
                      key={item.userId}
                      type="button"
                      onClick={() => void quickLogin(item.role, item.userId, item.href)}
                      className="flex items-center gap-3 rounded-2xl bg-[#F8FAFC] hover:bg-white border border-[#E2E8F0] hover:border-[#083333]/35 px-3.5 py-2.5 text-left transition-all hover:shadow-[0_6px_14px_rgba(8,51,51,0.06)] cursor-pointer"
                    >
                      <span className={`w-9 h-9 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-extrabold text-[#083333] truncate">
                          {item.title}
                        </span>
                        <span className="block text-[11px] font-medium text-[#64748B] truncate">
                          {item.sub}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
