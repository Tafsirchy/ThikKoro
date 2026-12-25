'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  BatteryCharging,
  MapPin,
  Mic,
  PhoneCall,
  Printer,
  Refrigerator,
  ShieldCheck,
  Snowflake,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

type MascotMoodKey = 'ac-repair' | 'fridge-repair' | 'ips-ups' | 'printer-copier';

interface MascotMood {
  slug: MascotMoodKey;
  labelBn: string;
  labelEn: string;
  quoteBn: string;
  quoteEn: string;
  fallbackCost: number;
  icon: React.ComponentType<{ className?: string }>;
}

const MOODS: MascotMood[] = [
  {
    slug: 'ac-repair',
    labelBn: 'এসি',
    labelEn: 'AC',
    quoteBn: 'এসি কি গরম বাতাস দিচ্ছে? আমি রেডি, ডাকো!',
    quoteEn: 'AC blowing warm air? Say the word, I am ready!',
    fallbackCost: 40,
    icon: Snowflake,
  },
  {
    slug: 'fridge-repair',
    labelBn: 'ফ্রিজ',
    labelEn: 'Fridge',
    quoteBn: 'ফ্রিজ কি বরফ জমানো বন্ধ করেছে? দেখে আসছি!',
    quoteEn: 'Fridge on strike? Let me wake it back up!',
    fallbackCost: 35,
    icon: Refrigerator,
  },
  {
    slug: 'ips-ups',
    labelBn: 'আইপিএস',
    labelEn: 'IPS',
    quoteBn: 'কারেন্ট গেলেই অন্ধকার? আইপিএস-কে চার্জ দিয়ে দেই!',
    quoteEn: 'Power out, IPS asleep? Let me fix the backup!',
    fallbackCost: 30,
    icon: BatteryCharging,
  },
  {
    slug: 'printer-copier',
    labelBn: 'প্রিন্টার',
    labelEn: 'Printer',
    quoteBn: 'প্রিন্টার কি কাগজ খাচ্ছে? এখনই ছুটিয়ে দিচ্ছি!',
    quoteEn: 'Printer eating your pages? Consider it unjammed!',
    fallbackCost: 30,
    icon: Printer,
  },
];

// Cute conversational pop-up quips (matched 1-to-1 by index for instant BN <-> EN switching)
const CONVO_QUIPS: ReadonlyArray<{ bn: string; en: string }> = [
  { bn: 'আমাকে খুঁজছো? এই যে, আমি এখানে!', en: 'Looking for me? Right here!' },
  { bn: 'কী নষ্ট হয়েছে তোমার? আমাকে বলো!', en: 'What broke today? Tell me!' },
  { bn: 'টেনশন নেই, ঠিক হয়ে যাবে!', en: 'No worries, it will be fixed!' },
  { bn: 'আমি রেডি, শুধু তুমি একবার ডাকো!', en: 'All set on my end — just call!' },
  { bn: 'একটা ছোট্ট ভয়েস নোট দাও, বাকিটা আমার!', en: 'Drop a quick voice note, I got the rest!' },
  { bn: 'যন্ত্রপাতির মুড খারাপ? আমি ঠিক করে দেবো!', en: 'Appliance acting grumpy? I will cheer it up!' },
  { bn: 'রেঞ্জ হাতে তৈরি, বলো কোথায় আসতে হবে?', en: 'Wrench in hand — where do I show up?' },
  { bn: 'কাজ শেষে খুশি হয়ে তারপর ক্যাশ দিও!', en: 'Pay cash only after the smile returns!' },
  { bn: 'আমাকে ট্যাপ করলে আরও কথা বলবো!', en: 'Tap me again — I love chatting!' },
  { bn: 'বাসা হোক বা অফিস, সব সমস্যার বন্ধু আমি!', en: 'Home or office, I am your fix-it buddy!' },
];

export function MascotHero() {
  const { areas, locale } = useApp();
  const [selectedArea, setSelectedArea] = useState('Uttara');
  const [moodIndex, setMoodIndex] = useState(0);
  const [bubbleKey, setBubbleKey] = useState(0);
  const [hop, setHop] = useState(false);
  const [quipIndex, setQuipIndex] = useState<number | null>(0);
  const [paused, setPaused] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Gentle conversational auto-popup cycle (pauses on hover/focus or reduced motion)
  useEffect(() => {
    if (reducedMotion || paused) return;
    const id = window.setInterval(() => {
      setQuipIndex((prev) => ((prev ?? -1) + 1) % CONVO_QUIPS.length);
      setBubbleKey((k) => k + 1);
    }, 4500);
    return () => window.clearInterval(id);
  }, [reducedMotion, paused]);

  const mood = MOODS[moodIndex] ?? MOODS[0]!;

  const triggerHop = () => {
    if (reducedMotion) return;
    setHop(false);
    requestAnimationFrame(() => setHop(true));
  };

  const handleSelectMood = (idx: number) => {
    setMoodIndex(idx);
    setQuipIndex(null);
    setBubbleKey((k) => k + 1);
    triggerHop();
  };

  const handleTapMascot = () => {
    setQuipIndex((prev) => ((prev ?? -1) + 1) % CONVO_QUIPS.length);
    setBubbleKey((k) => k + 1);
    triggerHop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({ x: nx * 10, y: ny * 7 });
  };

  const postHref = `/customer?area=${encodeURIComponent(selectedArea)}&category=${encodeURIComponent(mood.slug)}`;
  const activeQuote =
    quipIndex !== null
      ? (locale === 'bn' ? CONVO_QUIPS[quipIndex]?.bn : CONVO_QUIPS[quipIndex]?.en) ??
        (locale === 'bn' ? mood.quoteBn : mood.quoteEn)
      : locale === 'bn'
        ? mood.quoteBn
        : mood.quoteEn;

  return (
    <section
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      className="relative overflow-hidden bg-gradient-to-b from-[#E6F4F1] via-[#EEF7F5] to-[#F8FAFC] border-b border-[#0D4F4F]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14 lg:py-16 lg:min-h-[560px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left Column — Balanced Centered Marketplace Value Prop & Action Pill */}
        <div className="lg:col-span-6 text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-[3.3rem] font-extrabold leading-[1.16] tracking-[-0.02em] text-[#083333] text-balance">
            {locale === 'bn' ? (
              <>
                বাসা বা অফিসের নষ্ট যন্ত্র,<br />
                <span className="relative inline-block whitespace-nowrap text-[#0D4F4F]">
                  এক নিমিষে ঠিক!
                  <svg
                    viewBox="0 0 220 14"
                    className="absolute left-0 -bottom-1.5 w-full h-3 pointer-events-none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 10.5C52 3.5 148 2.5 217 9"
                      stroke="#F59E0B"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </>
            ) : (
              <>
                Broken home or office appliance?{' '}
                <span className="relative inline-block whitespace-nowrap text-[#0D4F4F]">
                  Get it fixed.
                  <svg
                    viewBox="0 0 220 14"
                    className="absolute left-0 -bottom-1.5 w-full h-3 pointer-events-none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 10.5C52 3.5 148 2.5 217 9"
                      stroke="#F59E0B"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </>
            )}
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#334155] leading-relaxed max-w-[46ch] mx-auto">
            {locale === 'bn'
              ? 'ছবি অথবা ১৫ সেকেন্ডের বাংলা ভয়েস নোটে সমস্যা জানান। নিকটস্থ সর্বোচ্চ ৩ জন NID-ভেরিফায়েড টেকনিশিয়ান সরাসরি কল করবে — কাজ শেষে ১০০% নগদ পরিশোধ।'
              : 'Post your issue with photos or a 15-second voice note. Up to 3 nearby NID-verified technicians call directly — pay 100% cash after service.'}
          </p>

          {/* Airbnb-style Clean Action Pill */}
          <div className="mt-7 max-w-[490px] mx-auto rounded-2xl sm:rounded-full bg-white border border-[#0D4F4F]/15 shadow-[0_10px_28px_rgba(13,79,79,0.09)] p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-2.5 px-3.5 py-2 flex-1 min-w-0">
              <MapPin className="w-4 h-4 text-[#0D4F4F] shrink-0" />
              <select
                aria-label={locale === 'bn' ? 'এলাকা নির্বাচন করুন' : 'Select area'}
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-[#0F172A] focus:outline-none cursor-pointer"
              >
                {areas.length > 0 ? (
                  areas.map((a) => (
                    <option key={a.name} value={a.name}>
                      {locale === 'bn' ? `${a.nameBn} (${a.name})` : a.name}
                    </option>
                  ))
                ) : (
                  <option value="Uttara">উত্তরা (Uttara)</option>
                )}
              </select>
            </div>

            <Link
              href={postHref}
              className="inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full bg-[#F59E0B] px-6 py-3 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors shrink-0 whitespace-nowrap"
            >
              {locale === 'bn' ? 'সমস্যা পোস্ট করুন' : 'Post an Issue'}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
            <Link
              href="/technicians"
              className="inline-flex items-center gap-1.5 font-bold text-[#0D4F4F] hover:text-[#083333] underline decoration-[#0D4F4F]/30 underline-offset-4 hover:decoration-[#0D4F4F]"
            >
              {locale === 'bn' ? 'টেকনিশিয়ান ডিরেক্টরি দেখুন' : 'Browse verified technicians'}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
              <Mic className="w-3.5 h-3.5 text-[#D97706]" />
              {locale === 'bn' ? 'বাংলা ভয়েস নোট সাপোর্ট' : 'Voice-note posting'}
            </span>
          </div>

          {/* Trust Strip */}
          <div className="mt-8 pt-6 border-t border-[#0D4F4F]/12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs sm:text-sm font-semibold text-[#0D4F4F]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0D4F4F] shrink-0" />
              <span>{locale === 'bn' ? 'NID + Selfie ভেরিফায়েড' : 'NID + Selfie Verified'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Banknote className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>{locale === 'bn' ? '১০০% Cash-on-Service' : '100% Cash-on-Service'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>{locale === 'bn' ? 'সর্বোচ্চ ৩টি কল (No Spam)' : 'Max 3 Calls / Job'}</span>
            </span>
          </div>
        </div>

        {/* Right Column — Larger Transparent Mascot + Elevated Thought Cloud */}
        <div
          ref={stageRef}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="lg:col-span-6 flex flex-col items-center justify-center"
        >
          <div className="relative w-full max-w-[560px] flex flex-col items-center">
            {/* Stage: on sm+ the cloud floats HIGH top-left of the mascot's cap */}
            <div className="relative w-full flex flex-col sm:flex-row items-center sm:items-start justify-center sm:pt-4">
              {/* Elevated Hand-drawn Illustrated Thought Cloud */}
              <div
                key={bubbleKey}
                aria-live="polite"
                className="animate-bubble-pop relative z-20 w-[250px] sm:w-[235px] lg:w-[260px] sm:-mr-12 sm:-mt-6 shrink-0 flex flex-col items-center sm:items-end"
              >
                <div className="relative w-full">
                  <svg
                    viewBox="0 0 320 128"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-auto overflow-visible drop-shadow-[0_8px_16px_rgba(8,51,51,0.11)]"
                    aria-hidden="true"
                  >
                    <defs>
                      <clipPath id="tk-cloud-clip-sm">
                        <path d="M56 96 C26 96 12 78 18 60 C8 44 20 24 46 24 C56 8 88 2 114 14 C138 -1 182 0 204 16 C232 4 268 14 274 36 C300 36 312 56 300 76 C304 94 284 108 258 104 C242 118 206 122 182 110 C158 124 116 122 98 110 C78 118 52 110 56 96 Z" />
                      </clipPath>
                    </defs>

                    <path
                      d="M56 96 C26 96 12 78 18 60 C8 44 20 24 46 24 C56 8 88 2 114 14 C138 -1 182 0 204 16 C232 4 268 14 274 36 C300 36 312 56 300 76 C304 94 284 108 258 104 C242 118 206 122 182 110 C158 124 116 122 98 110 C78 118 52 110 56 96 Z"
                      fill="#FFFFFF"
                    />

                    {/* Subtle Soft Mint bottom cel-shade & warm left highlight */}
                    <g clipPath="url(#tk-cloud-clip-sm)">
                      <path
                        d="M0 84 C64 98 130 104 200 96 C252 90 292 82 324 72 L324 134 L0 134 Z"
                        fill="#E6F4F1"
                      />
                      <path
                        d="M48 34 C60 18 82 14 100 18"
                        stroke="#FEF3C7"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    </g>

                    {/* Bold Deep Teal rounded outline */}
                    <path
                      d="M56 96 C26 96 12 78 18 60 C8 44 20 24 46 24 C56 8 88 2 114 14 C138 -1 182 0 204 16 C232 4 268 14 274 36 C300 36 312 56 300 76 C304 94 284 108 258 104 C242 118 206 122 182 110 C158 124 116 122 98 110 C78 118 52 110 56 96 Z"
                      stroke="#083333"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Amber sparkle star */}
                    <path
                      d="M28 14 L30.8 20.8 L37.5 23.5 L30.8 26.2 L28 33 L25.2 26.2 L18.5 23.5 L25.2 20.8 Z"
                      fill="#F59E0B"
                      stroke="#083333"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                  </svg>

                  {/* Fixed-box centered quote -> zero height jump between BN & EN */}
                  <div className="absolute inset-0 flex items-center justify-center px-8 sm:px-7 pb-2 pt-1 text-center pointer-events-none">
                    <p className="text-[12.5px] sm:text-[13px] font-extrabold text-[#083333] leading-[1.3] line-clamp-2">
                      {activeQuote}
                    </p>
                  </div>
                </div>

                {/* Trailing thought circles: point downward on mobile, curve diagonally right toward mascot cap on sm+ */}
                <svg
                  viewBox="0 0 80 30"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="-mt-1.5 w-16 h-6 overflow-visible sm:hidden"
                  aria-hidden="true"
                >
                  <circle cx="38" cy="10" r="7.5" fill="#FFFFFF" stroke="#083333" strokeWidth="3.2" />
                  <circle cx="46" cy="23" r="4.5" fill="#FEF3C7" stroke="#083333" strokeWidth="2.8" />
                </svg>
                <svg
                  viewBox="0 0 72 42"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="hidden sm:block -mt-1.5 mr-0 w-16 h-9 overflow-visible"
                  aria-hidden="true"
                >
                  <circle cx="24" cy="11" r="8.5" fill="#FFFFFF" stroke="#083333" strokeWidth="3.5" />
                  <circle cx="48" cy="27" r="5.5" fill="#FEF3C7" stroke="#083333" strokeWidth="3" />
                </svg>
              </div>

              {/* Larger Transparent Cutout Portrait with Soft Ground Shadow & Parallax */}
              <div
                className="relative flex flex-col items-center sm:mt-6 transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${offset.x * 0.14}deg)`,
                }}
              >
                <button
                  type="button"
                  onClick={handleTapMascot}
                  onAnimationEnd={() => setHop(false)}
                  aria-label={locale === 'bn' ? 'ঠিককরো বাডিকে ট্যাপ করুন' : 'Tap ThikKoro Buddy to say hi'}
                  className={`relative z-10 flex items-center justify-center bg-transparent focus:outline-none cursor-pointer ${
                    hop ? 'animate-mascot-hop' : 'animate-mascot-float'
                  }`}
                >
                  <img
                    src="/images/thikkoro-mascot.png"
                    alt="ThikKoro friendly cartoon technician mascot"
                    width={350}
                    height={452}
                    className="w-[240px] sm:w-[295px] lg:w-[345px] h-auto object-contain select-none pointer-events-none drop-shadow-[0_14px_24px_rgba(8,51,51,0.16)]"
                  />
                </button>

                {/* Soft shadow ellipse synced to mascot floating */}
                <div
                  aria-hidden="true"
                  className="animate-shadow-breath -mt-3 w-48 sm:w-56 lg:w-64 h-4 rounded-full bg-[#083333]/20 blur-[6px]"
                />
              </div>
            </div>

            {/* Interactive Appliance Quick-Switch Pills */}
            <div className="mt-5 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Choose appliance">
              {MOODS.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === moodIndex;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectMood(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#0D4F4F] text-white border-[#083333] shadow-[0_6px_14px_rgba(13,79,79,0.20)] -translate-y-0.5'
                        : 'bg-white text-[#083333] border-[#0D4F4F]/20 hover:border-[#0D4F4F] hover:bg-[#E6F4F1]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#F59E0B]' : 'text-[#0D4F4F]'}`} />
                    <span>{locale === 'bn' ? item.labelBn : item.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
