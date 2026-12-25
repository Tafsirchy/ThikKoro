'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, MapPin, RotateCcw, Search, Star } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { Modal } from '@/components/ui/Modal';
import { TechAvatar } from '@/components/ui/TechAvatar';
import { apiRequest } from '@/lib/api';
import type { TechnicianPublic } from '@/lib/types';
import { formatBdt, formatTimeAgoBn } from '@/lib/utils';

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

export default function TechniciansDirectoryPage() {
  const { categories, areas, locale } = useApp();
  const [techs, setTechs] = useState<TechnicianPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [areaFilter, setAreaFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'jobs' | 'fee' | 'exp'>('rating');
  const [selected, setSelected] = useState<TechnicianPublic | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (areaFilter) params.set('area', areaFilter);
    if (categoryFilter) params.set('category', categoryFilter);
    void apiRequest<TechnicianPublic[]>(`/api/technicians?${params.toString()}`, { token: null })
      .then((res) => setTechs(res.data))
      .catch(() => setTechs([]))
      .finally(() => setLoading(false));
  }, [areaFilter, categoryFilter]);

  const openDetail = async (id: string) => {
    try {
      const { data } = await apiRequest<TechnicianPublic>(`/api/technicians/${id}`, { token: null });
      setSelected(data);
    } catch {
      // ignore
    }
  };

  const resetFilters = () => {
    setAreaFilter('');
    setCategoryFilter('');
    setSearchQuery('');
  };

  const hasFilters = Boolean(areaFilter || categoryFilter || searchQuery.trim());

  const displayedTechs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? techs.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            (t.bio ?? '').toLowerCase().includes(q) ||
            t.serviceAreas.some((a) => a.toLowerCase().includes(q)) ||
            t.skills.some((s) => s.toLowerCase().includes(q)) ||
            t.services.some((s) => s.title.toLowerCase().includes(q)),
        )
      : techs;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'jobs') return b.completedJobsCount - a.completedJobsCount;
      if (sortBy === 'exp') return b.experienceYears - a.experienceYears;
      if (sortBy === 'fee') {
        const fa = a.services[0]?.baseVisitFee ?? 999999;
        const fb = b.services[0]?.baseVisitFee ?? 999999;
        return fa - fb;
      }
      return b.ratingAvg - a.ratingAvg || b.completedJobsCount - a.completedJobsCount;
    });
  }, [techs, searchQuery, sortBy]);

  return (
    <div>
      {/* Compact Airbnb-style Directory Toolbar (keeps technician cards above the fold) */}
      <section className="bg-gradient-to-b from-[#E6F4F1] to-[#F8FAFC] border-b border-[#0D4F4F]/10 py-4 sm:py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-3.5">
          {/* Row 1: Compact Identity + Search/Area Pill */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex items-center gap-2.5 shrink-0">
              <img
                src="/images/cartoons/step-done.png"
                alt="NID Verified Shield"
                width={38}
                height={38}
                className="w-9 h-9 object-contain drop-shadow-[0_4px_8px_rgba(8,51,51,0.12)] shrink-0"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#083333] tracking-tight leading-none">
                    {locale === 'bn' ? 'ভেরিফায়েড টেকনিশিয়ান' : 'Verified technicians'}
                  </h1>
                  {!loading && (
                    <span className="rounded-full bg-white border border-[#0D4F4F]/15 px-2 py-0.5 text-[11px] font-extrabold text-[#0D4F4F] tabular-nums">
                      {displayedTechs.length}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#475569] mt-0.5">
                  {locale === 'bn'
                    ? 'NID ও সেলফি যাচাইকৃত · স্বচ্ছ ভিজিট ফি'
                    : 'NID & selfie verified · transparent visit fees'}
                </p>
              </div>
            </div>

            {/* Sleek Search + Area Pill */}
            <div className="w-full lg:max-w-lg rounded-2xl sm:rounded-full bg-white border border-[#0D4F4F]/15 shadow-[0_6px_18px_rgba(13,79,79,0.07)] p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
              <div className="flex items-center gap-2 px-3 py-1.5 flex-[1.3] min-w-0">
                <Search className="w-4 h-4 text-[#0D4F4F] shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    locale === 'bn'
                      ? 'নাম বা সার্ভিস খুঁজুন...'
                      : 'Search name, skill, service...'
                  }
                  aria-label={locale === 'bn' ? 'টেকনিশিয়ান খুঁজুন' : 'Search technicians'}
                  className="w-full bg-transparent text-sm font-medium text-[#083333] placeholder:text-[#94A3B8] focus:outline-none"
                />
              </div>

              <div className="hidden sm:block w-px h-5 bg-[#E2E8F0]" aria-hidden="true" />

              <div className="flex items-center gap-1.5 px-3 py-1.5 flex-1 min-w-0">
                <MapPin className="w-4 h-4 text-[#D97706] shrink-0" />
                <select
                  aria-label={locale === 'bn' ? 'এলাকা ফিল্টার' : 'Filter by area'}
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                  className="w-full bg-transparent text-sm font-bold text-[#083333] focus:outline-none cursor-pointer"
                >
                  <option value="">{locale === 'bn' ? 'সব এলাকা' : 'All Dhaka areas'}</option>
                  {areas.map((a) => (
                    <option key={a.name} value={a.name}>
                      {locale === 'bn' ? `${a.nameBn} (${a.name})` : a.name}
                    </option>
                  ))}
                </select>
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  aria-label={locale === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
                  title={locale === 'bn' ? 'ফিল্টার রিসেট' : 'Reset filters'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] shrink-0 self-center cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Cute Cartoon Category Chips + Inline Sort Control */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            {categories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('')}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                    categoryFilter === ''
                      ? 'bg-[#0D4F4F] text-white border-[#083333]'
                      : 'bg-white text-[#083333] border-[#0D4F4F]/15 hover:border-[#0D4F4F]'
                  }`}
                >
                  {locale === 'bn' ? 'সবাই' : 'All'}
                </button>
                {categories.map((cat) => {
                  const active = categoryFilter === cat.slug;
                  const label = SKILL_LABELS[cat.slug];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(active ? '' : cat.slug)}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0D4F4F] text-white border-[#083333]'
                          : 'bg-white text-[#083333] border-[#0D4F4F]/15 hover:border-[#0D4F4F]'
                      }`}
                    >
                      {KNOWN_CARTOON_SLUGS.has(cat.slug) && (
                        <img
                          src={`/images/cartoons/${cat.slug}.png`}
                          alt=""
                          aria-hidden="true"
                          width={16}
                          height={16}
                          className="w-4 h-4 object-contain"
                        />
                      )}
                      <span>{label ? (locale === 'bn' ? label.bn : label.en) : cat.nameEn}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <label className="shrink-0 inline-flex items-center gap-2 text-xs font-bold text-[#64748B] self-end md:self-auto">
              <span>{locale === 'bn' ? 'সাজান:' : 'Sort:'}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'rating' | 'jobs' | 'fee' | 'exp')}
                className="rounded-full border border-[#0D4F4F]/15 bg-white px-3 py-1.5 text-xs font-bold text-[#083333] focus:outline-none focus:border-[#0D4F4F] cursor-pointer"
              >
                <option value="rating">{locale === 'bn' ? 'সেরা রেটিং' : 'Top rated'}</option>
                <option value="jobs">{locale === 'bn' ? 'বেশি সম্পন্ন কাজ' : 'Most jobs'}</option>
                <option value="fee">{locale === 'bn' ? 'কম ভিজিট ফি' : 'Lowest visit fee'}</option>
                <option value="exp">{locale === 'bn' ? 'বেশি অভিজ্ঞতা' : 'Most experience'}</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Cards Grid — immediately visible above the fold */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-7">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-72 rounded-3xl bg-white border border-[#E2E8F0] animate-pulse" />
            ))}
          </div>
        ) : displayedTechs.length === 0 ? (
          <div className="max-w-md mx-auto rounded-3xl bg-white border border-[#0D4F4F]/12 p-10 text-center shadow-sm">
            <img
              src="/images/thikkoro-mascot.png"
              alt="ThikKoro Buddy"
              width={96}
              height={124}
              className="w-24 h-auto mx-auto object-contain mb-3"
            />
            <p className="text-base font-extrabold text-[#083333]">
              {locale === 'bn'
                ? 'এই ফিল্টারে এখনো কাউকে পাইনি!'
                : 'No verified pros match these filters yet.'}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              {locale === 'bn'
                ? 'অন্য এলাকা বা ক্যাটাগরি বেছে নিয়ে দেখুন।'
                : 'Try clearing filters or posting an issue directly.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full bg-[#0D4F4F] px-5 py-2 text-xs font-bold text-white hover:bg-[#083333] cursor-pointer"
              >
                {locale === 'bn' ? 'ফিল্টার রিসেট করুন' : 'Reset filters'}
              </button>
              <Link
                href="/customer"
                className="rounded-full bg-[#F59E0B] px-5 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white"
              >
                {locale === 'bn' ? 'সমস্যা পোস্ট করুন' : 'Post an issue'}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {displayedTechs.map((tech, idx) => {
              const topService = tech.services[0];
              const primaryArea = tech.serviceAreas[0] ?? tech.area ?? 'Dhaka';

              return (
                <article
                  key={tech.id}
                  className="group h-full rounded-3xl bg-white border border-[#0D4F4F]/12 hover:border-[#083333]/35 px-5 py-6 flex flex-col items-center text-center justify-between shadow-[0_4px_14px_rgba(8,51,51,0.04)] hover:shadow-[0_14px_28px_rgba(8,51,51,0.10)] hover:-translate-y-1 motion-reduce:transform-none transition-all duration-300"
                >
                  <div className="w-full flex flex-col items-center">
                    {/* Centered Verified Selfie Photo Avatar + Shield */}
                    <TechAvatar
                      name={tech.name}
                      avatarUrl={tech.avatarUrl}
                      colorIndex={idx}
                      verifiedBadge
                    />

                    <h2 className="mt-4 text-base font-extrabold text-[#083333] leading-snug line-clamp-1">
                      {tech.name}
                    </h2>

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

                    {/* Proper-case Cute Cartoon Skill Chips */}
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

                    {topService && (
                      <p className="mt-3 text-[11px] font-semibold text-[#475569] tabular-nums">
                        {locale === 'bn'
                          ? `ভিজিট ফি ${formatBdt(topService.baseVisitFee)} থেকে`
                          : `Visit fee from ${formatBdt(topService.baseVisitFee)}`}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void openDetail(tech.id)}
                    className="mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#E6F4F1] group-hover:bg-[#0D4F4F] py-2.5 px-4 text-xs font-extrabold text-[#0D4F4F] group-hover:text-white transition-colors cursor-pointer"
                  >
                    <span>{locale === 'bn' ? 'প্রোফাইল ও সার্ভিস দেখুন' : 'View profile & services'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Clean Centered Profile Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ''}
        subtitle={
          selected
            ? locale === 'bn'
              ? `${selected.experienceYears} বছর অভিজ্ঞতা · ${selected.completedJobsCount}টি কাজ সম্পন্ন`
              : `${selected.experienceYears} yrs experience · ${selected.completedJobsCount} jobs completed`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-[#F1F8F6] border border-[#0D4F4F]/10 p-4 flex items-center gap-3.5">
              <TechAvatar
                name={selected.name}
                avatarUrl={selected.avatarUrl}
                size="md"
                verifiedBadge
              />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#059669]">
                  {locale === 'bn' ? 'NID ও Live Selfie ভেরিফায়েড' : 'NID & Live Selfie Verified'}
                </p>
                <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">{selected.bio}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.serviceAreas.map((a) => (
                    <span
                      key={a}
                      className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#083333]"
                    >
                      <MapPin className="w-2.5 h-2.5 text-[#0D4F4F]" /> {a}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-extrabold text-[#083333] mb-2.5 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#D97706]" />
                {locale === 'bn' ? 'সার্ভিস ক্যাটালগ ও ভিজিট ফি' : 'Service Catalog & Visit Fees'}
              </h4>
              {selected.services.length === 0 ? (
                <p className="text-xs text-[#475569]">
                  {locale === 'bn' ? 'এখনো কোনো সার্ভিস লিস্ট করা হয়নি।' : 'No services listed yet.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {selected.services.map((s) => (
                    <div key={s.id} className="rounded-2xl border border-[#E2E8F0] p-3.5 bg-[#F8FAFC]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#083333]">{s.title}</span>
                        <span className="text-xs font-extrabold text-[#0D4F4F] bg-[#E6F4F1] px-2.5 py-1 rounded-full tabular-nums shrink-0">
                          {formatBdt(s.baseVisitFee)}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] mt-1">{s.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-sm font-extrabold text-[#083333] mb-2.5 flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                {locale === 'bn' ? 'কাস্টমার রিভিউ' : 'Customer Reviews'}
              </h4>
              {!selected.recentReviews || selected.recentReviews.length === 0 ? (
                <p className="text-xs text-[#475569]">
                  {locale === 'bn' ? 'এখনো কোনো রিভিউ নেই।' : 'No reviews yet.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {selected.recentReviews.map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-[#E2E8F0] p-3.5 bg-white">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-[#083333]">{rev.customerName}</span>
                        <span className="inline-flex items-center gap-1 text-[#92400E] font-bold tabular-nums">
                          <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" /> {rev.rating}/5 ·{' '}
                          {formatTimeAgoBn(rev.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#E2E8F0]">
              <Link
                href={`/customer?area=${encodeURIComponent(selected.serviceAreas[0] ?? selected.area ?? 'Uttara')}&category=${encodeURIComponent(selected.skills[0] ?? 'ac-repair')}`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F59E0B] py-3 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors"
              >
                <span>{locale === 'bn' ? 'সমস্যা পোস্ট করে কল নিন' : 'Post issue to get a call'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
