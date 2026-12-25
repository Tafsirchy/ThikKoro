'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  ImageIcon,
  Lock,
  MapPin,
  Mic,
  Wrench,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { JobPhotoStrip } from '@/components/ui/JobPhotoStrip';
import type { JobView } from '@/lib/types';
import { formatBdt, formatTimeAgoBn } from '@/lib/utils';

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

function isPlaceholderUrl(url: string): boolean {
  return url.includes('placehold.co');
}

export function LiveJobsSection({ jobs }: { jobs: JobView[] }) {
  const { locale } = useApp();
  const [selectedSlug, setSelectedSlug] = useState<string>('all');

  const filterChips = useMemo(() => {
    const seen = new Map<string, { slug: string; nameBn: string; nameEn: string }>();
    for (const j of jobs) {
      if (!seen.has(j.categorySlug)) {
        seen.set(j.categorySlug, {
          slug: j.categorySlug,
          nameBn: j.categoryNameBn,
          nameEn: j.categoryNameEn,
        });
      }
    }
    return Array.from(seen.values());
  }, [jobs]);

  const visibleJobs =
    selectedSlug === 'all' ? jobs : jobs.filter((j) => j.categorySlug === selectedSlug);

  return (
    <section className="bg-[#F1F8F6] border-y border-[#0D4F4F]/10 py-14 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Centered Friendly Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-7">
          <h2 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold text-[#083333] tracking-tight text-balance">
            {locale === 'bn' ? 'সাম্প্রতিক খোলা কাজের তালিকা' : 'Latest open repair jobs'}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed text-balance">
            {locale === 'bn'
              ? 'কাস্টমারের ফোন ও ঠিকানা নিরাপদ রাখতে মাস্ক করা আছে। টেকনিশিয়ানরা ক্রেডিট খরচ করে আনলক করতে পারবেন।'
              : 'Customer phone and address stay masked until unlocked by a verified technician.'}
          </p>
        </div>

        {/* Centered Playful Category Filter Pills */}
        {filterChips.length > 1 && (
          <div className="flex flex-wrap justify-center gap-2 mb-9" role="tablist" aria-label="Filter open jobs">
            <button
              type="button"
              role="tab"
              aria-selected={selectedSlug === 'all'}
              onClick={() => setSelectedSlug('all')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                selectedSlug === 'all'
                  ? 'bg-[#0D4F4F] text-white border-[#083333] shadow-[0_4px_12px_rgba(13,79,79,0.20)]'
                  : 'bg-white text-[#083333] border-[#0D4F4F]/15 hover:border-[#0D4F4F]'
              }`}
            >
              {locale === 'bn' ? `সব (${jobs.length})` : `All (${jobs.length})`}
            </button>
            {filterChips.map((chip) => {
              const active = selectedSlug === chip.slug;
              return (
                <button
                  key={chip.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSlug(chip.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0D4F4F] text-white border-[#083333] shadow-[0_4px_12px_rgba(13,79,79,0.20)]'
                      : 'bg-white text-[#083333] border-[#0D4F4F]/15 hover:border-[#0D4F4F]'
                  }`}
                >
                  {KNOWN_CARTOON_SLUGS.has(chip.slug) && (
                    <img
                      src={`/images/cartoons/${chip.slug}.png`}
                      alt=""
                      aria-hidden="true"
                      width={18}
                      height={18}
                      className="w-[18px] h-[18px] object-contain"
                    />
                  )}
                  <span>{locale === 'bn' ? chip.nameBn : chip.nameEn}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Balanced Uniform Illustrated Job Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleJobs.map((job) => {
            const tint = CATEGORY_TINTS[job.categorySlug] ?? 'bg-[#E6F4F1]';
            const iconSrc = KNOWN_CARTOON_SLUGS.has(job.categorySlug)
              ? `/images/cartoons/${job.categorySlug}.png`
              : '/images/cartoons/tech-toolbox.png';
            const realPhotos = job.mediaUrls.filter((u) => !isPlaceholderUrl(u));
            const hasPlaceholderOnly = job.mediaUrls.length > 0 && realPhotos.length === 0;
            const claimedCount = Math.min(job.maxUnlocks, Math.max(0, job.unlockCount));

            return (
              <article
                key={job.id}
                className="group h-full rounded-3xl bg-white border border-[#0D4F4F]/12 hover:border-[#083333]/35 p-5 sm:p-6 flex flex-col justify-between shadow-[0_4px_14px_rgba(8,51,51,0.04)] hover:shadow-[0_14px_28px_rgba(8,51,51,0.10)] hover:-translate-y-1 motion-reduce:transform-none transition-all duration-300"
              >
                <div>
                  {/* Cartoon Avatar + Category + Time */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl ${tint} border border-[#083333]/10 flex items-center justify-center p-1.5 shrink-0`}
                      >
                        <img
                          src={iconSrc}
                          alt=""
                          aria-hidden="true"
                          width={40}
                          height={40}
                          loading="lazy"
                          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 motion-reduce:transform-none"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#0D4F4F] truncate">
                          {locale === 'bn' ? job.categoryNameBn : job.categoryNameEn}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] mt-0.5">
                          <Clock className="w-3 h-3" /> {formatTimeAgoBn(job.createdAt)}
                        </p>
                      </div>
                    </div>

                    {(hasPlaceholderOnly || job.voiceNoteUrl) && (
                      <div className="flex items-center gap-1 shrink-0">
                        {hasPlaceholderOnly && (
                          <span
                            title={locale === 'bn' ? 'ছবি সংযুক্ত' : 'Photo attached'}
                            className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F1] px-2 py-1 text-[10px] font-bold text-[#0D4F4F]"
                          >
                            <ImageIcon className="w-3 h-3" /> {job.mediaUrls.length}
                          </span>
                        )}
                        {job.voiceNoteUrl && (
                          <span
                            title={locale === 'bn' ? 'ভয়েস নোট' : 'Voice note'}
                            className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2 py-1 text-[10px] font-bold text-[#92400E]"
                          >
                            <Mic className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Title & Clean 2-Line Description */}
                  <h3 className="mt-4 text-[1.02rem] font-extrabold text-[#083333] leading-snug line-clamp-2">
                    {job.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#475569] leading-relaxed line-clamp-2">
                    {job.description}
                  </p>

                  {/* Show real uploaded photos only (keeps demo feed crisp & symmetrical) */}
                  {realPhotos.length > 0 && <JobPhotoStrip urls={realPhotos} title={job.title} />}

                  {/* Soft Masked Privacy Bar */}
                  <div className="mt-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#083333] truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#0D4F4F] shrink-0" />
                      {job.area}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#64748B] shrink-0">
                      <Lock className="w-3 h-3 text-[#D97706]" />
                      {job.contactPhone}
                    </span>
                  </div>
                </div>

                {/* Footer: Visual Slot Scarcity Dots + Tactile Rounded-Full CTA */}
                <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {Array.from({ length: job.maxUnlocks }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-2.5 w-2.5 rounded-full border ${
                            i < claimedCount
                              ? 'bg-[#F59E0B] border-[#D97706]'
                              : 'bg-[#E6F4F1] border-[#0D4F4F]/30'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-[#475569] tabular-nums">
                      {job.slotsRemaining}/{job.maxUnlocks} {locale === 'bn' ? 'বাকি' : 'left'}
                    </span>
                  </div>

                  <Link
                    href="/technician"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors tabular-nums shrink-0"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Unlock · {formatBdt(job.unlockCost)}</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Centered Footer Action Pill */}
        <div className="mt-10 text-center">
          <Link
            href="/technician"
            className="inline-flex items-center gap-2 rounded-full bg-[#0D4F4F] px-7 py-3 text-sm font-bold text-white hover:bg-[#083333] shadow-[0_8px_20px_rgba(13,79,79,0.20)] transition-all"
          >
            <Wrench className="w-4 h-4 text-[#F59E0B]" />
            <span>{locale === 'bn' ? 'সব খোলা জব দেখুন' : 'Browse all open jobs'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
