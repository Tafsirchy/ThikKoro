'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

interface FaqItem {
  qBn: string;
  qEn: string;
  aBn: string;
  aEn: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    qBn: 'আগে কি কোনো টাকা বা অগ্রিম ফি দিতে হবে?',
    qEn: 'Do I need to pay anything upfront?',
    aBn: 'একদমই না। ThikKoro ১০০% Cash-on-Service — কাজ সম্পন্ন হওয়ার পর আপনি সরাসরি টেকনিশিয়ানকে নগদ টাকা দেবেন। প্ল্যাটফর্মে কাস্টমারদের কোনো চার্জ নেই।',
    aEn: 'Not at all. ThikKoro is 100% Cash-on-Service — you pay the technician directly in cash after the repair is done. Posting a job is free for customers.',
  },
  {
    qBn: 'একটা জব পোস্ট করলে কতজন আমাকে ফোন করবে?',
    qEn: 'How many technicians will call me?',
    aBn: 'স্প্যাম কল বন্ধ রাখতে প্রতি জবে সর্বোচ্চ ৩ জন ভেরিফায়েড টেকনিশিয়ান আপনার নম্বর আনলক করতে পারবেন। আপনার ফোন ও ঠিকানা পাবলিক ফিডে সবসময় মাস্ক করা থাকে।',
    aEn: 'To prevent spam, a maximum of 3 verified technicians can unlock your contact per job. Your phone number and exact address stay masked on the public feed.',
  },
  {
    qBn: 'টেকনিশিয়ানরা আসলেই ভেরিফায়েড কি না কীভাবে বুঝবো?',
    qEn: 'How are technicians verified for safety?',
    aBn: 'প্রতিটি টেকনিশিয়ানকে NID-এর সামনের ও পিছনের ছবি এবং লাইভ সেলফি জমা দিতে হয়। Admin যাচাই করে অনুমোদন না দেওয়া পর্যন্ত তারা কোনো কাস্টমারের নম্বর আনলক করতে পারেন না।',
    aEn: 'Every technician submits NID front/back photos plus a live selfie. Admins must review and approve their badge before they can unlock any customer lead.',
  },
  {
    qBn: 'সমস্যা লিখতে কষ্ট হলে কী করবো?',
    qEn: 'What if I cannot describe the technical fault?',
    aBn: 'কোনো চিন্তা নেই! সমস্যা পোস্ট করার সময় ১৫ সেকেন্ডের একটি বাংলা ভয়েস নোট রেকর্ড করে দিন এবং ১–২টি ছবি তুলে দিন — টেকনিশিয়ান শুনেই সঠিক পার্টস নিয়ে যাবে।',
    aEn: 'No worries! Record a 15-second Bangla voice note and attach 1–2 photos while posting — technicians hear the issue and bring the right spare parts on the first visit.',
  },
  {
    qBn: 'দামে না মিললে বা সার্ভিস বাতিল করতে চাইলে কী হবে?',
    qEn: 'Can I cancel if we do not agree on the price?',
    aBn: 'অবশ্যই। কোনো বাধ্যবাধকতা নেই — আপনি আপনার Customer Dashboard থেকে যেকোনো সময় জবটি বাতিল (Cancel) করতে পারবেন।',
    aEn: 'Yes. There is zero obligation — you can cancel your open job anytime from your Customer Dashboard before work begins.',
  },
];

export function FaqSection() {
  const { locale } = useApp();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="bg-[#F1F8F6] border-y border-[#0D4F4F]/10 py-14 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Centered Header with Peeking Mascot Buddy */}
        <div className="text-center mb-9">
          <div className="inline-flex items-end justify-center gap-2 mb-2">
            <img
              src="/images/thikkoro-mascot.png"
              alt="ThikKoro Buddy ready to answer questions"
              width={64}
              height={83}
              loading="lazy"
              className="w-14 h-auto object-contain select-none pointer-events-none drop-shadow-[0_6px_10px_rgba(8,51,51,0.14)]"
            />
            <span className="mb-3 rounded-2xl rounded-bl-sm bg-white border-2 border-[#083333] px-3 py-1 text-xs font-extrabold text-[#083333] shadow-[0_4px_10px_rgba(8,51,51,0.08)]">
              {locale === 'bn' ? 'কোনো প্রশ্ন আছে?' : 'Got a question?'}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold text-[#083333] tracking-tight text-balance">
            {locale === 'bn' ? 'সচরাচর জিজ্ঞাসা' : 'Frequently asked questions'}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#475569]">
            {locale === 'bn'
              ? 'কাজ পোস্ট করার আগে আপনার মনে যেসব প্রশ্ন আসতে পারে তার সহজ উত্তর।'
              : 'Quick, honest answers before you post your first repair issue.'}
          </p>
        </div>

        {/* Clean Accessible Accordion */}
        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.qEn}
                className={`rounded-2xl bg-white border transition-all ${
                  isOpen
                    ? 'border-[#083333]/30 shadow-[0_10px_22px_rgba(8,51,51,0.07)]'
                    : 'border-[#0D4F4F]/12 hover:border-[#0D4F4F]/30'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="text-sm sm:text-[15px] font-extrabold text-[#083333] leading-snug">
                    {locale === 'bn' ? item.qBn : item.qEn}
                  </span>
                  <span
                    className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                      isOpen ? 'bg-[#0D4F4F] text-white rotate-180' : 'bg-[#E6F4F1] text-[#0D4F4F]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-0 text-sm text-[#475569] leading-relaxed border-t border-[#E2E8F0]/70">
                    <p className="pt-3">{locale === 'bn' ? item.aBn : item.aEn}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
