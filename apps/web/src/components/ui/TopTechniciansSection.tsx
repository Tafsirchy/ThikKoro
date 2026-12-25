'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Star, Users } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { TechAvatar } from '@/components/ui/TechAvatar';
import type { TechnicianPublic } from '@/lib/types';
import { formatBdt } from '@/lib/utils';

const SKILL_LABELS: Record<string, { bn: string; en: string }> = {
  'ac-repair': { bn: 'এসি', en: 'AC' },
  'fridge-repair': { bn: 'ফ্রিজ', en: 'Fridge' },
  'washing-machine': { bn: 'ওয়াশিং', en: 'Washer' },
  'ips-ups': { bn: 'আইপিএস', en: 'IPS' },
  'printer-copier': { bn: 'প্রিন্টার', en: 'Printer' },
  'cctv-security': { bn: 'CCTV', en: 'CCTV' },
  'water-purifier': { bn: 'পিউরিফায়ার', en: 'Purifier' },
  generator: { bn: 'জেনারেটর', en: 'Generator' },
};

const KNOWN_CARTOON_SLUGS = new Set(Object.keys(SKILL_LABELS));

export function TopTechniciansSection({ technicians }: { technicians: TechnicianPublic[] }) {
  const { locale } = useApp();

  if (technicians.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
      {/* Centered Friendly Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold text-[#083333] tracking-tight text-balance">
          {locale === 'bn' ? 'আমাদের সেরা ভেরিফায়েড টেকনিশিয়ানরা' : 'Meet our top verified technicians'}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-[#475569] leading-relaxed text-balance">
          {locale === 'bn'
            ? 'প্রতিটি টেকনিশিয়ান NID ও লাইভ সেলফি দিয়ে Admin-অনুমোদিত — সরাসরি প্রোফাইল দেখে ভরসা করে ডাকুন।'
            : 'Every technician is approved with NID and live selfie verification — hire with confidence.'}
        </p>
      </div>

      {/* 4-column Clean Centered Cute Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {technicians.slice(0, 4).map((tech, idx) => {
          const topService = tech.services[0];
          const primaryArea = tech.serviceAreas[0] ?? tech.area ?? 'Dhaka';

          return (
            <Link
              key={tech.id}
              href="/technicians"
              className="group h-full rounded-3xl bg-white border border-[#0D4F4F]/12 hover:border-[#083333]/35 px-5 py-6 flex flex-col items-center text-center justify-between shadow-[0_4px_14px_rgba(8,51,51,0.04)] hover:shadow-[0_14px_28px_rgba(8,51,51,0.10)] hover:-translate-y-1 motion-reduce:transform-none transition-all duration-300"
            >
              <div className="w-full flex flex-col items-center">
                {/* Centered Verified Selfie Photo Avatar + Cute Emerald Shield */}
                <TechAvatar
                  name={tech.name}
                  avatarUrl={tech.avatarUrl}
                  colorIndex={idx}
                  verifiedBadge
                />

                {/* Centered Name & Compact Rating + Area Pill Row */}
                <h3 className="mt-4 text-base font-extrabold text-[#083333] leading-snug line-clamp-1">
                  {tech.name}
                </h3>

                <div className="mt-1.5 flex items-center justify-center gap-2 text-xs font-semibold text-[#475569]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/30 px-2 py-0.5 font-extrabold text-[#92400E] tabular-nums">
                    <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                    {tech.ratingAvg > 0 ? tech.ratingAvg.toFixed(1) : 'New'}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">•</span>
                  <span className="tabular-nums">
                    {tech.completedJobsCount} {locale === 'bn' ? 'টি কাজ' : 'jobs'}
                  </span>
                </div>

                <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#64748B]">
                  <MapPin className="w-3.5 h-3.5 text-[#0D4F4F]" />
                  <span>{primaryArea}</span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {tech.experienceYears} {locale === 'bn' ? 'বছর অভিজ্ঞতা' : 'yrs exp'}
                  </span>
                </p>

                {/* Centered Proper-Case Cute Cartoon Skill Chips */}
                {tech.skills.length > 0 && (
                  <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                    {tech.skills.slice(0, 3).map((slug) => {
                      const label = SKILL_LABELS[slug];
                      const text = label ? (locale === 'bn' ? label.bn : label.en) : slug;
                      return (
                        <span
                          key={slug}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-bold text-[#083333]"
                        >
                          {KNOWN_CARTOON_SLUGS.has(slug) && (
                            <img
                              src={`/images/cartoons/${slug}.png`}
                              alt=""
                              aria-hidden="true"
                              width={16}
                              height={16}
                              className="w-4 h-4 object-contain"
                            />
                          )}
                          <span>{text}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Clean Centered Visit Fee Pill */}
              <div className="mt-5 pt-4 w-full border-t border-[#E2E8F0]/80 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F1] group-hover:bg-[#0D4F4F] px-4 py-1.5 text-xs font-extrabold text-[#0D4F4F] group-hover:text-white transition-colors tabular-nums">
                  <span>
                    {topService
                      ? locale === 'bn'
                        ? `ভিজিট ${formatBdt(topService.baseVisitFee)} থেকে`
                        : `From ${formatBdt(topService.baseVisitFee)}`
                      : locale === 'bn'
                        ? 'প্রোফাইল দেখুন'
                        : 'View profile'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Centered Action Pill */}
      <div className="mt-9 text-center">
        <Link
          href="/technicians"
          className="inline-flex items-center gap-2 rounded-full bg-white border-2 border-[#0D4F4F]/25 hover:border-[#0D4F4F] hover:bg-[#E6F4F1] px-6 py-3 text-sm font-extrabold text-[#083333] transition-colors"
        >
          <Users className="w-4 h-4 text-[#0D4F4F]" />
          <span>{locale === 'bn' ? 'সব ভেরিফায়েড টেকনিশিয়ান দেখুন' : 'View all verified technicians'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
