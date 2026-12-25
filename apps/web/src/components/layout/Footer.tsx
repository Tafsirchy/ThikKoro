'use client';

import React from 'react';
import Link from 'next/link';
import { Banknote, Mail, MapPin, PhoneCall, ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { ThikKoroLogo } from '@/components/ui/Logo';

const POPULAR_AREAS = [
  { name: 'Uttara', bn: 'উত্তরা' },
  { name: 'Mirpur', bn: 'মিরপুর' },
  { name: 'Dhanmondi', bn: 'ধানমন্ডি' },
  { name: 'Gulshan', bn: 'গুলশান' },
  { name: 'Banani', bn: 'বনানী' },
  { name: 'Bashundhara', bn: 'বসুন্ধরা' },
  { name: 'Mohammadpur', bn: 'মোহাম্মদপুর' },
  { name: 'Badda', bn: 'বাড্ডা' },
];

export function Footer() {
  const { locale, categories } = useApp();

  return (
    <footer className="relative mt-20 bg-[#083333] text-white rounded-t-[2.5rem] pb-16 md:pb-0 overflow-hidden">
      {/* Subtle Amber top hairline accent */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#0D4F4F] via-[#F59E0B] to-[#0D4F4F] opacity-80"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="lg:col-span-4 text-center sm:text-left flex flex-col items-center sm:items-start">
          <Link href="/">
            <ThikKoroLogo inverted />
          </Link>
          <p className="mt-4 text-sm text-white/80 max-w-xs leading-relaxed">
            {locale === 'bn'
              ? 'বাংলাদেশের বাসা ও অফিসের যেকোনো অ্যাপ্লায়েন্স মেরামতের জন্য সরাসরি NID-ভেরিফায়েড টেকনিশিয়ানদের বিশ্বস্ত মার্কেটপ্লেস।'
              : 'Bangladesh’s trusted Cash-on-Service marketplace connecting homes and offices directly with NID-verified technicians.'}
          </p>

          <div className="mt-5 flex flex-wrap justify-center sm:justify-start gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/10 px-3 py-1.5 text-white/90">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F59E0B]" />
              {locale === 'bn' ? 'NID ভেরিফায়েড' : 'NID Verified'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/10 px-3 py-1.5 text-white/90">
              <Banknote className="w-3.5 h-3.5 text-[#10B981]" />
              {locale === 'bn' ? '১০০% ক্যাশ' : '100% Cash'}
            </span>
          </div>
        </div>

        {/* Platform Links */}
        <div className="lg:col-span-2 text-center sm:text-left">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FCD34D]">
            {locale === 'bn' ? 'প্ল্যাটফর্ম' : 'Platform'}
          </h4>
          <ul className="mt-3.5 space-y-2.5 text-sm text-white/80">
            <li>
              <Link href="/customer" className="hover:text-[#FCD34D] transition-colors">
                {locale === 'bn' ? 'সমস্যা পোস্ট করুন' : 'Post an Issue'}
              </Link>
            </li>
            <li>
              <Link href="/technicians" className="hover:text-[#FCD34D] transition-colors">
                {locale === 'bn' ? 'টেকনিশিয়ান খুঁজুন' : 'Find Technicians'}
              </Link>
            </li>
            <li>
              <Link href="/technician" className="hover:text-[#FCD34D] transition-colors">
                {locale === 'bn' ? 'কাজ খুঁজুন (Tech)' : 'Technician Panel'}
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[#FCD34D] transition-colors">
                {locale === 'bn' ? 'লগইন / সাইনআপ' : 'Login / Sign up'}
              </Link>
            </li>
          </ul>
        </div>

        {/* Popular Services */}
        <div className="lg:col-span-3 text-center sm:text-left">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FCD34D]">
            {locale === 'bn' ? 'জনপ্রিয় সার্ভিস' : 'Popular Services'}
          </h4>
          <ul className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm text-white/80">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/technician?category=${cat.slug}`}
                  className="hover:text-[#FCD34D] transition-colors truncate block"
                >
                  {locale === 'bn' ? cat.nameBn.split(' ')[0] : cat.nameEn.split(' ')[0]}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col items-center sm:items-start gap-1.5 text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-[#F59E0B]" />
              {locale === 'bn' ? 'সর্বোচ্চ ৩টি কল / জব' : 'Max 3 calls per job'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#F59E0B]" />
              hello@thikkoro.com.bd
            </span>
          </div>
        </div>

        {/* Dhaka Areas + Cute Mascot Sign-off */}
        <div className="lg:col-span-3 text-center sm:text-left flex flex-col items-center sm:items-start">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FCD34D]">
            {locale === 'bn' ? 'সেবা এলাকা (ঢাকা)' : 'Service Areas (Dhaka)'}
          </h4>
          <div className="mt-3.5 flex flex-wrap justify-center sm:justify-start gap-1.5">
            {POPULAR_AREAS.map((a) => (
              <Link
                key={a.name}
                href={`/technicians`}
                className="inline-flex items-center gap-1 rounded-full bg-white/8 hover:bg-[#F59E0B] hover:text-[#0F172A] px-2.5 py-1 text-xs font-medium text-white/85 transition-colors"
              >
                <MapPin className="w-3 h-3 shrink-0" />
                {locale === 'bn' ? a.bn : a.name}
              </Link>
            ))}
          </div>

          {/* Cute Mascot Sign-off Badge */}
          <div className="mt-5 inline-flex items-center gap-2.5 rounded-2xl bg-white/10 border border-white/15 px-3 py-2">
            <img
              src="/images/thikkoro-mascot.png"
              alt="ThikKoro Buddy"
              width={40}
              height={52}
              loading="lazy"
              className="w-9 h-auto object-contain shrink-0"
            />
            <span className="text-xs font-bold text-[#FCD34D] leading-snug text-left">
              {locale === 'bn' ? 'নষ্ট হলেই ডেকো — আমি আছি!' : 'Something broke? Just call!'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/65 text-center sm:text-left">
          <span>
            © {new Date().getFullYear()} ThikKoro (ঠিককরো).{' '}
            {locale === 'bn' ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}
          </span>
          <span>
            {locale === 'bn'
              ? 'ঢাকার ঘর ও অফিসের বিশ্বস্ত সার্ভিস পার্টনার'
              : 'Trusted repair marketplace for Dhaka homes & offices'}
          </span>
        </div>
      </div>
    </footer>
  );
}
