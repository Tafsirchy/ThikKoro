'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, RotateCcw } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { DhakaAreaMap } from '@/components/ui/DhakaAreaMap';
import type { DhakaArea, JobView, TechnicianPublic } from '@/lib/types';

interface DhakaCoverageSectionProps {
  areas: DhakaArea[];
  technicians: TechnicianPublic[];
  jobs: JobView[];
}

export function DhakaCoverageSection({ areas, technicians, jobs }: DhakaCoverageSectionProps) {
  const { locale } = useApp();
  const [selectedArea, setSelectedArea] = useState<string | null>(null);

  const techCountByArea = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of areas) {
      counts[a.name] = technicians.filter(
        (t) =>
          t.serviceAreas.some((sa) => sa.toLowerCase() === a.name.toLowerCase()) ||
          t.area?.toLowerCase() === a.name.toLowerCase(),
      ).length;
    }
    return counts;
  }, [areas, technicians]);

  const jobCountByArea = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of areas) {
      counts[a.name] = jobs.filter((j) => j.area.toLowerCase() === a.name.toLowerCase()).length;
    }
    return counts;
  }, [areas, jobs]);

  const activeAreaObj = selectedArea ? areas.find((a) => a.name === selectedArea) ?? null : null;
  const activeTechCount = selectedArea ? techCountByArea[selectedArea] ?? 0 : technicians.length;
  const activeJobCount = selectedArea ? jobCountByArea[selectedArea] ?? 0 : jobs.length;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-6">
      <div className="rounded-[2rem] bg-white border border-[#0D4F4F]/12 p-6 sm:p-8 lg:p-10 shadow-[0_10px_30px_rgba(8,51,51,0.05)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Interactive Explorer */}
        <div className="lg:col-span-5 text-center lg:text-left">
          <div className="inline-flex items-center gap-2.5 mb-2 justify-center lg:justify-start">
            <img
              src="/images/cartoons/step-call.png"
              alt=""
              aria-hidden="true"
              width={40}
              height={40}
              className="w-10 h-10 object-contain drop-shadow-[0_4px_8px_rgba(8,51,51,0.12)]"
            />
            <span className="rounded-full bg-[#E6F4F1] px-3 py-1 text-[11px] font-extrabold text-[#0D4F4F]">
              {locale === 'bn' ? `${areas.length}টি সক্রিয় এলাকা` : `${areas.length} active zones`}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#083333] tracking-tight text-balance">
            {locale === 'bn' ? 'আপনার এলাকার টেকনিশিয়ান খুঁজুন' : 'Active across key Dhaka areas'}
          </h2>
          <p className="mt-2 text-sm text-[#475569] leading-relaxed max-w-[44ch] mx-auto lg:mx-0">
            {locale === 'bn'
              ? 'যেকোনো এলাকায় ট্যাপ করুন — ম্যাপে সরাসরি জুম হবে এবং ওই এলাকার সক্রিয় টেকনিশিয়ান ও কাজের সংখ্যা দেখা যাবে।'
              : 'Tap any neighborhood to zoom in and see verified pros and open repair jobs nearby.'}
          </p>

          {/* Interactive Clickable Area Pills */}
          <div className="mt-5 flex flex-wrap justify-center lg:justify-start gap-2">
            {areas.map((a) => {
              const active = selectedArea === a.name;
              const hasActivity = (techCountByArea[a.name] ?? 0) > 0 || (jobCountByArea[a.name] ?? 0) > 0;
              return (
                <button
                  key={a.name}
                  type="button"
                  onClick={() => setSelectedArea(active ? null : a.name)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0D4F4F] text-white border-[#083333] shadow-[0_6px_14px_rgba(13,79,79,0.22)] -translate-y-0.5'
                      : 'bg-[#F8FAFC] text-[#083333] border-[#0D4F4F]/15 hover:border-[#0D4F4F] hover:bg-[#E6F4F1]'
                  }`}
                >
                  <MapPin className={`w-3 h-3 ${active ? 'text-[#F59E0B]' : 'text-[#0D4F4F]'}`} />
                  <span>{locale === 'bn' ? a.nameBn : a.name}</span>
                  {hasActivity && !active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Area Insight Card */}
          <div className="mt-5 rounded-2xl bg-[#F1F8F6] border border-[#0D4F4F]/12 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/images/cartoons/step-done.png"
                  alt=""
                  aria-hidden="true"
                  width={34}
                  height={34}
                  className="w-8 h-8 object-contain shrink-0"
                />
                <div className="text-left min-w-0">
                  <p className="text-sm font-extrabold text-[#083333] truncate">
                    {activeAreaObj
                      ? locale === 'bn'
                        ? `${activeAreaObj.nameBn} (${activeAreaObj.name})`
                        : activeAreaObj.name
                      : locale === 'bn'
                        ? 'সমগ্র ঢাকা কভারেজ'
                        : 'All Dhaka coverage'}
                  </p>
                  <p className="text-xs font-semibold text-[#0D4F4F] tabular-nums">
                    {locale === 'bn'
                      ? `${activeTechCount} জন ভেরিফায়েড · ${activeJobCount} টি খোলা কাজ`
                      : `${activeTechCount} verified pros · ${activeJobCount} open jobs`}
                  </p>
                </div>
              </div>

              {selectedArea && (
                <button
                  type="button"
                  onClick={() => setSelectedArea(null)}
                  title={locale === 'bn' ? 'সব এলাকা দেখুন' : 'Reset map'}
                  aria-label={locale === 'bn' ? 'সব এলাকা দেখুন' : 'Reset map'}
                  className="w-8 h-8 rounded-full bg-white border border-[#0D4F4F]/15 hover:bg-[#E6F4F1] text-[#0D4F4F] inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={
                  selectedArea
                    ? `/customer?area=${encodeURIComponent(selectedArea)}`
                    : '/customer'
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors whitespace-nowrap"
              >
                {locale === 'bn' ? 'এই এলাকায় পোস্ট করুন' : 'Post issue here'}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/technicians"
                className="inline-flex items-center justify-center gap-1 rounded-full bg-white border border-[#0D4F4F]/20 hover:border-[#0D4F4F] px-4 py-2 text-xs font-bold text-[#083333] transition-colors whitespace-nowrap"
              >
                {locale === 'bn' ? 'টেকনিশিয়ান' : 'View pros'}
              </Link>
            </div>
          </div>
        </div>

        {/* Right Interactive Pastel Map */}
        <div className="lg:col-span-7">
          <DhakaAreaMap
            areas={areas}
            selectedArea={selectedArea}
            onSelectArea={setSelectedArea}
            techCountByArea={techCountByArea}
            jobCountByArea={jobCountByArea}
            locale={locale}
          />
        </div>
      </div>
    </section>
  );
}
