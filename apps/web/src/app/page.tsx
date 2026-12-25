'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { DhakaCoverageSection } from '@/components/ui/DhakaCoverageSection';
import { FaqSection } from '@/components/ui/FaqSection';
import { LiveJobsSection } from '@/components/ui/LiveJobsSection';
import { MascotHero } from '@/components/ui/MascotHero';
import { TopTechniciansSection } from '@/components/ui/TopTechniciansSection';
import { apiRequest } from '@/lib/api';
import type { JobView, TechnicianPublic } from '@/lib/types';
import { formatBdt } from '@/lib/utils';

const CATEGORY_TINTS: Record<string, string> = {
  'ac-repair': 'bg-[#E6F4F1]',
  'fridge-repair': 'bg-[#E0F2FE]',
  'washing-machine': 'bg-[#EEF2FF]',
  'ips-ups': 'bg-[#FEF3C7]',
  'printer-copier': 'bg-[#E6F4F1]',
  'cctv-security': 'bg-[#F1F5F9]',
  'water-purifier': 'bg-[#E0F2FE]',
  generator: 'bg-[#FEF3C7]',
};

const KNOWN_CARTOON_SLUGS = new Set([
  'ac-repair',
  'fridge-repair',
  'washing-machine',
  'ips-ups',
  'printer-copier',
  'cctv-security',
  'water-purifier',
  'generator',
]);

export default function HomePage() {
  const { categories, areas, locale } = useApp();
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianPublic[]>([]);

  useEffect(() => {
    void apiRequest<JobView[]>('/api/jobs?limit=6', { token: null })
      .then((res) => setJobs(res.data))
      .catch(() => setJobs([]));
    void apiRequest<TechnicianPublic[]>('/api/technicians', { token: null })
      .then((res) => setTechnicians(res.data))
      .catch(() => setTechnicians([]));
  }, []);

  return (
    <div>
      {/* Interactive Cute Cartoon Mascot Hero */}
      <MascotHero />

      {/* Appliance Categories — Cute Chibi Cartoon Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold text-[#083333] tracking-tight text-balance">
            {locale === 'bn' ? 'কোন অ্যাপ্লায়েন্স ঠিক করতে চান?' : 'Which appliance needs fixing?'}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#475569] leading-relaxed text-balance">
            {locale === 'bn'
              ? 'ক্যাটাগরি বাছাই করুন — নিকটস্থ ভেরিফায়েড টেকনিশিয়ানরা প্রস্তুত।'
              : 'Pick a category and connect directly with verified local pros.'}
          </p>
          <Link
            href="/customer"
            className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#0D4F4F] hover:text-[#083333] underline decoration-[#0D4F4F]/30 underline-offset-4 hover:decoration-[#0D4F4F]"
          >
            {locale === 'bn' ? 'অথবা সরাসরি নতুন জব পোস্ট করুন' : 'Or post a new job directly'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {categories.map((cat) => {
            const tint = CATEGORY_TINTS[cat.slug] ?? 'bg-[#E6F4F1]';
            const imgSrc = KNOWN_CARTOON_SLUGS.has(cat.slug)
              ? `/images/cartoons/${cat.slug}.png`
              : '/images/cartoons/tech-toolbox.png';

            return (
              <Link
                key={cat.id}
                href={`/technician?category=${cat.slug}`}
                className="group rounded-3xl bg-white border border-[#E2E8F0] hover:border-[#083333]/35 p-5 sm:p-6 flex flex-col items-center text-center shadow-[0_2px_10px_rgba(8,51,51,0.03)] hover:shadow-[0_14px_28px_rgba(8,51,51,0.10)] hover:-translate-y-1 motion-reduce:transform-none transition-all duration-300"
              >
                <div
                  className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full ${tint} flex items-center justify-center p-2 transition-transform duration-300 group-hover:scale-105`}
                >
                  <img
                    src={imgSrc}
                    alt={`${cat.nameEn} cute cartoon illustration`}
                    width={96}
                    height={96}
                    loading="lazy"
                    className="w-full h-full object-contain select-none pointer-events-none transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 motion-reduce:transform-none drop-shadow-[0_6px_10px_rgba(8,51,51,0.10)]"
                  />
                </div>

                <h3 className="mt-4 text-base font-extrabold text-[#083333] leading-snug">
                  {locale === 'bn' ? cat.nameBn : cat.nameEn}
                </h3>
                <p className="text-xs font-medium text-[#64748B] mt-0.5">
                  {locale === 'bn' ? cat.nameEn : cat.nameBn}
                </p>

                <span className="mt-3.5 inline-flex items-center rounded-full bg-[#FEF3C7] border border-[#F59E0B]/30 px-3 py-1 text-[11px] font-bold text-[#92400E] tabular-nums">
                  {locale === 'bn' ? 'লিড আনলক' : 'Lead Unlock'}: {formatBdt(cat.unlockCost)}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Live Open Jobs Preview (Cartoon-cohesive Masked Feed) */}
      <LiveJobsSection jobs={jobs} />

      {/* Top Verified Technicians Spotlight (Real API Data) */}
      <TopTechniciansSection technicians={technicians} />

      {/* How It Works — Cute Cartoon Trio */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#083333] tracking-tight">
            {locale === 'bn' ? 'মাত্র ৩ ধাপে সমাধান' : 'Fixed in 3 easy steps'}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#475569]">
            {locale === 'bn'
              ? 'কোনো জটিল ফর্ম নেই — বলো, কল পাও, আর ঠিক করে ফেলো!'
              : 'No complicated forms — post, get called, and pay cash on completion.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              img: '/images/cartoons/step-post.png',
              tint: 'bg-[#FEF3C7]',
              title: locale === 'bn' ? 'সমস্যা পোস্ট করুন' : 'Post your issue',
              desc:
                locale === 'bn'
                  ? 'Category, এলাকা, ছবি অথবা ১৫ সেকেন্ডের বাংলা ভয়েস নোট দিয়ে সহজেই পোস্ট করুন।'
                  : 'Share your category, area, photos, or a quick 15-second voice note.',
            },
            {
              img: '/images/cartoons/step-call.png',
              tint: 'bg-[#E6F4F1]',
              title: locale === 'bn' ? 'সর্বোচ্চ ৩টি কল পান' : 'Get up to 3 calls',
              desc:
                locale === 'bn'
                  ? 'NID-ভেরিফায়েড টেকনিশিয়ানরা সরাসরি যোগাযোগ করবে। আপনি পছন্দের জনকে নির্বাচন করুন।'
                  : 'Nearby NID-verified pros reach out directly so you pick the best fit.',
            },
            {
              img: '/images/cartoons/step-done.png',
              tint: 'bg-[#DCFCE7]',
              title: locale === 'bn' ? 'কাজ শেষে নগদ পরিশোধ' : 'Pay cash after repair',
              desc:
                locale === 'bn'
                  ? 'মেরামত সম্পন্ন হলে সরাসরি ক্যাশ দিন এবং কাজটি Completed করে রিভিউ দিন।'
                  : 'Pay directly in cash once solved, then mark completed and leave a review.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="group rounded-3xl bg-white border border-[#E2E8F0] hover:border-[#083333]/30 p-7 text-center flex flex-col items-center shadow-[0_2px_10px_rgba(8,51,51,0.03)] hover:shadow-[0_14px_28px_rgba(8,51,51,0.09)] transition-all duration-300"
            >
              <div className={`w-28 h-28 rounded-full ${item.tint} flex items-center justify-center p-2.5`}>
                <img
                  src={item.img}
                  alt={item.title}
                  width={104}
                  height={104}
                  loading="lazy"
                  className="w-full h-full object-contain select-none pointer-events-none transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 motion-reduce:transform-none drop-shadow-[0_8px_12px_rgba(8,51,51,0.12)]"
                />
              </div>
              <h3 className="mt-5 text-lg font-extrabold text-[#083333]">{item.title}</h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed max-w-[34ch]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Dhaka Coverage Explorer */}
      <DhakaCoverageSection areas={areas} technicians={technicians} jobs={jobs} />

      {/* Cute FAQ Accordion with Peeking Mascot Buddy */}
      <div className="mt-10">
        <FaqSection />
      </div>

      {/* Bottom Technician CTA Banner with Cute Toolbox Cartoon */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="group rounded-3xl bg-[#E6F4F1] border border-[#0D4F4F]/15 p-7 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5 text-center sm:text-left">
            <img
              src="/images/cartoons/tech-toolbox.png"
              alt="Cute smiling amber repair toolbox cartoon"
              width={96}
              height={96}
              loading="lazy"
              className="w-24 h-24 object-contain shrink-0 select-none pointer-events-none transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3 motion-reduce:transform-none drop-shadow-[0_10px_14px_rgba(8,51,51,0.14)]"
            />
            <div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#083333]">
                {locale === 'bn' ? 'আপনি কি একজন দক্ষ টেকনিশিয়ান?' : 'Are you a skilled technician?'}
              </h3>
              <p className="text-sm text-[#334155] mt-1 max-w-xl">
                {locale === 'bn'
                  ? 'কোনো মাসিক চার্জ বা বড় কমিশন ছাড়াই নিজ এলাকায় সরাসরি কাস্টমার পান। ১০০% কাজের বিল নিজের পকেটে রাখুন।'
                  : 'Find high-intent local customers with zero monthly fees or heavy agency cuts. Keep 100% of every cash job.'}
              </p>
            </div>
          </div>
          <Link
            href="/technician"
            className="shrink-0 inline-flex items-center gap-2 rounded-full bg-[#0D4F4F] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#083333] transition-colors shadow-[0_8px_20px_rgba(13,79,79,0.20)]"
          >
            {locale === 'bn' ? 'টেকনিশিয়ান প্যানেল খুলুন' : 'Open Technician Panel'} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
