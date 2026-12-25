'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  ImagePlus,
  MapPin,
  Phone,
  PlusCircle,
  ShieldCheck,
  Star,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { JobPhotoStrip } from '@/components/ui/JobPhotoStrip';
import { Modal } from '@/components/ui/Modal';
import { TechAvatar } from '@/components/ui/TechAvatar';
import { VoiceRecorder } from '@/components/ui/VoiceRecorder';
import { apiRequest } from '@/lib/api';
import type { JobStatus, JobView } from '@/lib/types';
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

const KNOWN_CARTOON_SLUGS = new Set(Object.keys(CATEGORY_TINTS));

function JobProgressBar({ status, locale }: { status: JobStatus; locale: 'bn' | 'en' }) {
  if (status === 'CANCELLED') {
    return (
      <div className="mt-3 rounded-xl bg-[#EF4444]/8 border border-[#EF4444]/20 px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#DC2626]">
        <XCircle className="w-3.5 h-3.5" />
        {locale === 'bn' ? 'এই জবটি বাতিল করা হয়েছে' : 'This job was cancelled'}
      </div>
    );
  }

  const stage = status === 'COMPLETED' ? 3 : status === 'ASSIGNED' ? 2 : 1;
  const steps = [
    { id: 1, label: locale === 'bn' ? 'পোস্ট হয়েছে' : 'Posted' },
    { id: 2, label: locale === 'bn' ? 'টেকনিশিয়ান ফিক্সড' : 'Assigned' },
    { id: 3, label: locale === 'bn' ? 'সম্পন্ন' : 'Completed' },
  ];

  return (
    <div className="mt-4 flex items-center gap-2 max-w-md" aria-label="Job progress">
      {steps.map((s, i) => {
        const done = stage >= s.id;
        return (
          <React.Fragment key={s.id}>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold border transition-colors ${
                  done
                    ? s.id === 3
                      ? 'bg-[#10B981] border-[#059669] text-white'
                      : 'bg-[#0D4F4F] border-[#083333] text-white'
                    : 'bg-white border-[#CBD5E1] text-[#94A3B8]'
                }`}
              >
                {done ? '✓' : s.id}
              </span>
              <span className={`text-[11px] font-bold ${done ? 'text-[#083333]' : 'text-[#94A3B8]'}`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span className={`h-0.5 flex-1 rounded-full ${stage > s.id ? 'bg-[#0D4F4F]' : 'bg-[#E2E8F0]'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function CustomerDashboardPage() {
  const { user, categories, areas, locale, demoSwitchRole, appMode, toast } = useApp();
  const [tab, setTab] = useState<'post' | 'jobs'>('jobs');
  const [statusFilter, setStatusFilter] = useState<'ALL' | JobStatus>('ALL');
  const [myJobs, setMyJobs] = useState<JobView[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);

  // Post form state
  const [categorySlug, setCategorySlug] = useState('ac-repair');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState('Uttara');
  const [exactAddress, setExactAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [preferredTime, setPreferredTime] = useState('আজ বিকাল ৪টা - ৭টা');
  const [photos, setPhotos] = useState<File[]>([]);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voiceDuration, setVoiceDuration] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modals
  const [reviewJob, setReviewJob] = useState<JobView | null>(null);
  const [cancelJob, setCancelJob] = useState<JobView | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const photoPreviews = useMemo(
    () => photos.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [photos],
  );

  useEffect(() => {
    return () => {
      photoPreviews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [photoPreviews]);

  useEffect(() => {
    if (user?.phone && !contactPhone) setContactPhone(user.phone);
    if (user?.area) setArea(user.area);
  }, [user, contactPhone]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const qArea = sp.get('area');
    const qCat = sp.get('category');
    if (qArea || qCat) {
      if (qArea) setArea(qArea);
      if (qCat) setCategorySlug(qCat);
      setTab('post');
    }
  }, []);

  const loadMyJobs = useCallback(async () => {
    if (!user || (user.role !== 'CUSTOMER' && user.role !== 'ADMIN')) return;
    setLoadingJobs(true);
    try {
      const { data } = await apiRequest<JobView[]>('/api/jobs?mine=true&limit=50');
      setMyJobs(data);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'জব লোড করা যায়নি', 'error');
    } finally {
      setLoadingJobs(false);
    }
  }, [user, toast]);

  useEffect(() => {
    void loadMyJobs();
  }, [loadMyJobs]);

  const counts = useMemo(
    () => ({
      ALL: myJobs.length,
      OPEN: myJobs.filter((j) => j.status === 'OPEN').length,
      ASSIGNED: myJobs.filter((j) => j.status === 'ASSIGNED').length,
      COMPLETED: myJobs.filter((j) => j.status === 'COMPLETED').length,
      CANCELLED: myJobs.filter((j) => j.status === 'CANCELLED').length,
    }),
    [myJobs],
  );

  const filteredJobs =
    statusFilter === 'ALL' ? myJobs : myJobs.filter((j) => j.status === statusFilter);

  if (!user || (user.role !== 'CUSTOMER' && user.role !== 'ADMIN')) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#E6F4F1] via-[#F2F8F6] to-[#F8FAFC] flex items-center justify-center px-4 py-14">
        <div className="max-w-md w-full rounded-3xl bg-white border border-[#0D4F4F]/12 p-8 text-center shadow-[0_14px_34px_rgba(8,51,51,0.08)]">
          <img
            src="/images/thikkoro-mascot.png"
            alt="ThikKoro Buddy"
            width={112}
            height={145}
            className="w-28 h-auto mx-auto object-contain animate-mascot-float drop-shadow-[0_10px_18px_rgba(8,51,51,0.14)]"
          />
          <h1 className="text-2xl font-extrabold text-[#083333] mt-4">
            {locale === 'bn' ? 'সমস্যা পোস্ট করতে লগইন করুন' : 'Sign in to post your issue'}
          </h1>
          <p className="text-sm text-[#475569] mt-2 leading-relaxed">
            {locale === 'bn'
              ? 'ছবি বা বাংলা ভয়েস নোট দিয়ে ফ্রি জব পোস্ট করুন — সর্বোচ্চ ৩ জন NID-ভেরিফায়েড টেকনিশিয়ান কল করবে।'
              : 'Post free with photos or a 15s voice note. Up to 3 verified pros call directly.'}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2.5">
            {appMode === 'demo' && (
              <button
                type="button"
                onClick={() => void demoSwitchRole('CUSTOMER', 'usr_cust_1')}
                className="rounded-full bg-[#F59E0B] px-5 py-3 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors cursor-pointer"
              >
                {locale === 'bn' ? 'Demo Customer হিসেবে ঢুকুন' : 'Enter as Demo Customer'}
              </button>
            )}
            <Link
              href="/login"
              className="rounded-full bg-[#0D4F4F] px-5 py-3 text-sm font-bold text-white hover:bg-[#083333] transition-colors"
            >
              {locale === 'bn' ? 'OTP লগইন' : 'OTP Login'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('categorySlug', categorySlug);
      fd.append('title', title.trim());
      fd.append('description', description.trim());
      fd.append('area', area);
      fd.append('exactAddress', exactAddress.trim());
      fd.append('contactPhone', contactPhone.trim());
      if (preferredTime.trim()) fd.append('preferredTime', preferredTime.trim());
      photos.forEach((f) => fd.append('photos', f));
      if (voiceFile) {
        fd.append('voiceNote', voiceFile);
        if (voiceDuration) fd.append('voiceDurationSec', String(voiceDuration));
      }

      await apiRequest<JobView>('/api/jobs', { method: 'POST', body: fd });
      toast(
        locale === 'bn'
          ? 'আপনার সমস্যা সফলভাবে পোস্ট হয়েছে! নিকটস্থ টেকনিশিয়ানরা শীঘ্রই কল করবে।'
          : 'Issue posted! Nearby verified technicians will reach out soon.',
        'success',
      );
      setTitle('');
      setDescription('');
      setExactAddress('');
      setPhotos([]);
      setVoiceFile(null);
      setVoiceDuration(null);
      setTab('jobs');
      setStatusFilter('ALL');
      await loadMyJobs();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'জব পোস্ট করা যায়নি', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignTech = async (jobId: string, technicianId: string) => {
    try {
      await apiRequest(`/api/jobs/${jobId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'ASSIGNED', assignedTechnicianId: technicianId }),
      });
      toast(locale === 'bn' ? 'টেকনিশিয়ান নির্বাচন সফল হয়েছে।' : 'Technician assigned!', 'success');
      await loadMyJobs();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Assign করা যায়নি', 'error');
    }
  };

  const handleCompleteJob = async (jobId: string) => {
    try {
      await apiRequest(`/api/jobs/${jobId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'COMPLETED' }),
      });
      toast(
        locale === 'bn'
          ? 'কাজটি COMPLETED হিসেবে মার্ক হয়েছে! এখন রিভিউ দিন।'
          : 'Job marked completed! Please leave a review.',
        'success',
      );
      await loadMyJobs();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update করা যায়নি', 'error');
    }
  };

  const handleCancelJob = async () => {
    if (!cancelJob) return;
    setCancelling(true);
    try {
      await apiRequest(`/api/jobs/${cancelJob.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      toast(locale === 'bn' ? 'জবটি বাতিল করা হয়েছে।' : 'Job cancelled.', 'info');
      setCancelJob(null);
      await loadMyJobs();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'বাতিল করা যায়নি', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewJob) return;
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ jobId: reviewJob.id, rating, comment: comment.trim() }),
      });
      toast(locale === 'bn' ? 'আপনার রিভিউয়ের জন্য ধন্যবাদ!' : 'Thank you for your review!', 'success');
      setReviewJob(null);
      setComment('');
      setRating(5);
      await loadMyJobs();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'রিভিউ দেওয়া যায়নি', 'error');
    }
  };

  return (
    <div>
      {/* Clean Soft Mint Dashboard Header */}
      <section className="bg-gradient-to-b from-[#E6F4F1] via-[#F2F8F6] to-[#F8FAFC] border-b border-[#0D4F4F]/10 py-8 sm:py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src="/images/cartoons/step-post.png"
              alt=""
              aria-hidden="true"
              width={60}
              height={60}
              className="w-14 h-14 object-contain shrink-0 drop-shadow-[0_6px_10px_rgba(8,51,51,0.12)]"
            />
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#083333] tracking-tight">
                {locale === 'bn' ? `স্বাগতম, ${user.name}` : `Welcome, ${user.name}`}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-full bg-white border border-[#0D4F4F]/15 px-2.5 py-0.5 text-[#0D4F4F] tabular-nums">
                  {counts.OPEN} {locale === 'bn' ? 'টি খোলা' : 'Open'}
                </span>
                <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B]/30 px-2.5 py-0.5 text-[#92400E] tabular-nums">
                  {counts.ASSIGNED} {locale === 'bn' ? 'টি চলমান' : 'Assigned'}
                </span>
                <span className="rounded-full bg-[#DCFCE7] border border-[#10B981]/30 px-2.5 py-0.5 text-[#059669] tabular-nums">
                  {counts.COMPLETED} {locale === 'bn' ? 'টি সম্পন্ন' : 'Completed'}
                </span>
              </div>
            </div>
          </div>

          {/* Sleek Segmented Switch */}
          <div className="inline-flex rounded-full bg-white border border-[#0D4F4F]/15 p-1.5 shadow-[0_6px_16px_rgba(8,51,51,0.06)] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setTab('jobs')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                tab === 'jobs'
                  ? 'bg-[#0D4F4F] text-white shadow-sm'
                  : 'text-[#475569] hover:text-[#083333]'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>{locale === 'bn' ? `আমার জব (${myJobs.length})` : `My Jobs (${myJobs.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('post')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                tab === 'post'
                  ? 'bg-[#F59E0B] text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#083333]'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>{locale === 'bn' ? 'নতুন পোস্ট' : 'Post Issue'}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {tab === 'post' ? (
          <form
            onSubmit={(e) => void handleCreateJob(e)}
            className="max-w-3xl mx-auto rounded-3xl bg-white border border-[#0D4F4F]/12 p-6 sm:p-8 shadow-[0_12px_32px_rgba(8,51,51,0.06)] space-y-7"
          >
            <div className="text-center">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#083333]">
                {locale === 'bn' ? 'অ্যাপ্লায়েন্স সমস্যার বিবরণ দিন' : 'Tell us what needs fixing'}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] mt-1">
                {locale === 'bn'
                  ? 'আপনার ফোন ও ঠিকানা পাবলিক ফিডে নিরাপদভাবে মাস্ক করা থাকবে।'
                  : 'Your phone and exact address stay privately masked on the public feed.'}
              </p>
            </div>

            {/* Step 1: Visual Cute Cartoon Category Picker */}
            <div>
              <p className="text-sm font-extrabold text-[#083333] mb-3">
                {locale === 'bn' ? '১. কোন যন্ত্রে সমস্যা?' : '1. Choose appliance'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {categories.map((cat) => {
                  const selected = categorySlug === cat.slug;
                  const tint = CATEGORY_TINTS[cat.slug] ?? 'bg-[#E6F4F1]';
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategorySlug(cat.slug)}
                      className={`group rounded-2xl border p-3 flex flex-col items-center text-center gap-1.5 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#083333] bg-[#E6F4F1] shadow-[0_6px_14px_rgba(8,51,51,0.10)] -translate-y-0.5'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#0D4F4F]/35'
                      }`}
                    >
                      <span className={`w-12 h-12 rounded-full ${selected ? 'bg-white' : tint} p-1.5 flex items-center justify-center`}>
                        {KNOWN_CARTOON_SLUGS.has(cat.slug) ? (
                          <img
                            src={`/images/cartoons/${cat.slug}.png`}
                            alt=""
                            aria-hidden="true"
                            width={40}
                            height={40}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <UserCheck className="w-5 h-5 text-[#0D4F4F]" />
                        )}
                      </span>
                      <span className="text-xs font-extrabold text-[#083333] leading-tight">
                        {locale === 'bn' ? cat.nameBn.split(' ')[0] : cat.nameEn.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Details + Voice + Photos */}
            <div className="space-y-4">
              <p className="text-sm font-extrabold text-[#083333]">
                {locale === 'bn' ? '২. সমস্যা কী হচ্ছে?' : '2. Describe the problem'}
              </p>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5">
                  {locale === 'bn' ? 'শিরোনাম *' : 'Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    locale === 'bn'
                      ? 'যেমন: 1.5 Ton Split AC ঠান্ডা হচ্ছে না ও পানি পড়ছে'
                      : 'e.g., 1.5 Ton Split AC not cooling and dripping water'
                  }
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-3 text-sm focus:border-[#0D4F4F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5">
                  {locale === 'bn' ? 'বিস্তারিত বিবরণ *' : 'Details *'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    locale === 'bn'
                      ? 'ব্র্যান্ড, মডেল, কখন থেকে সমস্যা এবং কোনো শব্দ বা এরর কোড থাকলে লিখুন...'
                      : 'Brand, model, when it started, any noise or error codes...'
                  }
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-3 text-sm focus:border-[#0D4F4F] focus:outline-none"
                />
              </div>

              <VoiceRecorder
                value={voiceFile}
                durationSec={voiceDuration}
                onChange={(file, dur) => {
                  setVoiceFile(file);
                  setVoiceDuration(dur);
                }}
              />

              <div>
                <label className="block text-xs font-bold text-[#475569] mb-2">
                  {locale === 'bn' ? 'সমস্যার ছবি (সর্বোচ্চ ৪টি, ঐচ্ছিক)' : 'Photos (up to 4, optional)'}
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-[#0D4F4F]/35 bg-[#F1F8F6] px-4 py-3 text-xs font-bold text-[#0D4F4F] hover:border-[#0D4F4F] cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    {locale === 'bn' ? 'ছবি যোগ করুন' : 'Add photos'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, 4))}
                    />
                  </label>

                  {photoPreviews.map((p, idx) => (
                    <div key={p.url} className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E2E8F0]">
                      <img src={p.url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-[#0F172A]/75 text-white flex items-center justify-center cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Location & Contact */}
            <div className="space-y-4">
              <p className="text-sm font-extrabold text-[#083333]">
                {locale === 'bn' ? '৩. কোথায় ও কখন আসতে হবে?' : '3. Where & when?'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5">
                    {locale === 'bn' ? 'এলাকা (ঢাকা) *' : 'Area (Dhaka) *'}
                  </label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 text-sm font-semibold focus:border-[#0D4F4F] focus:outline-none"
                  >
                    {areas.map((a) => (
                      <option key={a.name} value={a.name}>
                        {locale === 'bn' ? `${a.nameBn} (${a.name})` : a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5">
                    {locale === 'bn' ? 'মোবাইল নম্বর *' : 'Contact phone *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-2.5 text-sm font-semibold focus:border-[#0D4F4F] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5">
                    {locale === 'bn' ? 'সম্পূর্ণ ঠিকানা *' : 'Exact address *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={exactAddress}
                    onChange={(e) => setExactAddress(e.target.value)}
                    placeholder="House 14, Road 7, Sector 4, Uttara"
                    className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-2.5 text-sm focus:border-[#0D4F4F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5">
                    {locale === 'bn' ? 'পছন্দের সময়' : 'Preferred time'}
                  </label>
                  <input
                    type="text"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    placeholder="আজ বিকাল ৪টা - ৭টা"
                    className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-2.5 text-sm focus:border-[#0D4F4F] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#E2E8F0]">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4F4F]">
                <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                {locale === 'bn'
                  ? 'সর্বোচ্চ ৩ জন ভেরিফায়েড টেকনিশিয়ান কল করতে পারবেন'
                  : 'Max 3 verified technicians can unlock your contact'}
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#F59E0B] px-8 py-3.5 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white shadow-[0_8px_20px_rgba(245,158,11,0.28)] transition-all disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? locale === 'bn'
                    ? 'পোস্ট হচ্ছে...'
                    : 'Posting...'
                  : locale === 'bn'
                    ? 'সমস্যা পোস্ট করুন (ফ্রি)'
                    : 'Post Issue (Free)'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Clean Status Filter Pills */}
            {myJobs.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(['ALL', 'OPEN', 'ASSIGNED', 'COMPLETED', 'CANCELLED'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer tabular-nums ${
                      statusFilter === st
                        ? 'bg-[#0D4F4F] text-white border-[#083333]'
                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#0D4F4F]/40'
                    }`}
                  >
                    {st === 'ALL' ? (locale === 'bn' ? 'সব' : 'All') : st} ({counts[st]})
                  </button>
                ))}
              </div>
            )}

            {loadingJobs ? (
              <div className="h-44 rounded-3xl bg-white border border-[#E2E8F0] animate-pulse" />
            ) : filteredJobs.length === 0 ? (
              <div className="max-w-md mx-auto rounded-3xl bg-white border border-[#0D4F4F]/12 p-10 text-center shadow-sm">
                <img
                  src="/images/cartoons/step-post.png"
                  alt=""
                  aria-hidden="true"
                  width={84}
                  height={84}
                  className="w-20 h-20 mx-auto object-contain mb-3"
                />
                <p className="text-base font-extrabold text-[#083333]">
                  {locale === 'bn' ? 'এখানে এখনো কোনো জব নেই।' : 'No jobs in this view yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('post')}
                  className="mt-4 rounded-full bg-[#F59E0B] px-6 py-2.5 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white cursor-pointer"
                >
                  {locale === 'bn' ? 'প্রথম সমস্যা পোস্ট করুন' : 'Post your first issue'}
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredJobs.map((job) => {
                  const tint = CATEGORY_TINTS[job.categorySlug] ?? 'bg-[#E6F4F1]';
                  const claimedCount = Math.min(job.maxUnlocks, Math.max(0, job.unlockCount));

                  return (
                    <article
                      key={job.id}
                      className="rounded-3xl bg-white border border-[#0D4F4F]/12 p-5 sm:p-6 shadow-[0_4px_18px_rgba(8,51,51,0.04)]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <div className={`w-12 h-12 rounded-2xl ${tint} p-1.5 flex items-center justify-center shrink-0`}>
                            {KNOWN_CARTOON_SLUGS.has(job.categorySlug) && (
                              <img
                                src={`/images/cartoons/${job.categorySlug}.png`}
                                alt=""
                                aria-hidden="true"
                                width={40}
                                height={40}
                                className="w-full h-full object-contain"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-[#0D4F4F] bg-[#E6F4F1] px-2.5 py-0.5 rounded-full">
                                {locale === 'bn' ? job.categoryNameBn : job.categoryNameEn}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#64748B]">
                                <Clock className="w-3 h-3" /> {formatTimeAgoBn(job.createdAt)}
                              </span>
                            </div>
                            <h3 className="mt-2 text-lg font-extrabold text-[#083333] leading-snug">{job.title}</h3>
                            <p className="mt-1 text-sm text-[#475569] leading-relaxed">{job.description}</p>
                            <p className="mt-2 text-xs text-[#64748B] flex flex-wrap items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#0D4F4F]" />
                              <span>{job.exactAddress}</span>
                              <span>·</span>
                              <span className="font-mono font-semibold text-[#083333]">{job.contactPhone}</span>
                            </p>

                            <JobProgressBar status={job.status} locale={locale} />
                          </div>
                        </div>

                        {/* Visual Slot Dots Pill */}
                        <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 text-center shrink-0">
                          <p className="text-[10px] font-bold uppercase text-[#64748B]">
                            {locale === 'bn' ? 'লিড আনলক' : 'Unlocks'}
                          </p>
                          <div className="mt-1 flex items-center justify-center gap-1" aria-hidden="true">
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
                          <p className="text-xs font-extrabold text-[#083333] mt-1 tabular-nums">
                            {job.unlockCount}/{job.maxUnlocks} · {formatBdt(job.unlockCost)}
                          </p>
                        </div>
                      </div>

                      <JobPhotoStrip urls={job.mediaUrls} title={job.title} />

                      {job.voiceNoteUrl && (
                        <div className="mt-3 p-3 rounded-2xl bg-[#F1F8F6] border border-[#0D4F4F]/10">
                          <p className="text-[11px] font-bold text-[#0D4F4F] mb-1.5">
                            {locale === 'bn' ? 'সংযুক্ত ভয়েস নোট' : 'Attached voice note'}
                          </p>
                          <audio controls src={job.voiceNoteUrl} className="w-full h-9" />
                        </div>
                      )}

                      {/* Unlocked Verified Technicians */}
                      <div className="mt-5 pt-4 border-t border-[#E2E8F0]">
                        <p className="text-xs font-extrabold text-[#083333] mb-3">
                          {locale === 'bn'
                            ? `যোগাযোগকারী ভেরিফায়েড টেকনিশিয়ান (${job.unlockedTechnicians?.length ?? 0})`
                            : `Unlocked verified technicians (${job.unlockedTechnicians?.length ?? 0})`}
                        </p>
                        {!job.unlockedTechnicians || job.unlockedTechnicians.length === 0 ? (
                          <p className="text-xs text-[#64748B] rounded-2xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] px-4 py-3">
                            {locale === 'bn'
                              ? 'এখনো কোনো টেকনিশিয়ান এই লিডটি আনলক করেনি। কিছুক্ষণ অপেক্ষা করুন।'
                              : 'No technician has unlocked this lead yet — hang tight!'}
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {job.unlockedTechnicians.map((tech, tIdx) => {
                              const isAssigned = job.assignedTechnicianId === tech.technicianId;
                              return (
                                <div
                                  key={tech.technicianId}
                                  className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                                    isAssigned
                                      ? 'border-[#10B981] bg-[#DCFCE7]/35'
                                      : 'border-[#E2E8F0] bg-[#F8FAFC]'
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <TechAvatar
                                      name={tech.name}
                                      avatarUrl={tech.avatarUrl}
                                      size="sm"
                                      colorIndex={tIdx}
                                      verifiedBadge
                                    />
                                    <div className="min-w-0">
                                      <p className="text-sm font-extrabold text-[#083333] truncate">{tech.name}</p>
                                      <div className="text-xs text-[#475569] mt-0.5 flex flex-wrap items-center gap-2">
                                        <a
                                          href={`tel:${tech.phone}`}
                                          className="font-mono text-[#0D4F4F] font-bold inline-flex items-center gap-1 hover:underline"
                                        >
                                          <Phone className="w-3 h-3" /> {tech.phone}
                                        </a>
                                        <span className="inline-flex items-center gap-0.5 font-bold text-[#92400E] tabular-nums">
                                          <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />{' '}
                                          {tech.ratingAvg.toFixed(1)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  {job.status === 'OPEN' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleAssignTech(job.id, tech.technicianId)}
                                      className="rounded-full bg-[#0D4F4F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#083333] shrink-0 cursor-pointer"
                                    >
                                      {locale === 'bn' ? 'নির্বাচন' : 'Assign'}
                                    </button>
                                  )}
                                  {isAssigned && (
                                    <span className="text-[11px] font-extrabold text-[#059669] bg-[#DCFCE7] px-2.5 py-1 rounded-full shrink-0">
                                      Assigned
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Clean Action Bar */}
                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                        {(job.status === 'OPEN' || job.status === 'ASSIGNED') && (
                          <button
                            type="button"
                            onClick={() => setCancelJob(job)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/35 px-4 py-2 text-xs font-bold text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            {locale === 'bn' ? 'বাতিল করুন' : 'Cancel job'}
                          </button>
                        )}
                        {(job.status === 'OPEN' || job.status === 'ASSIGNED') && job.assignedTechnicianId && (
                          <button
                            type="button"
                            onClick={() => void handleCompleteJob(job.id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-xs font-bold text-white hover:bg-[#059669] cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {locale === 'bn' ? 'কাজ সম্পন্ন (Cash Paid)' : 'Mark Completed (Cash Paid)'}
                          </button>
                        )}
                        {job.status === 'COMPLETED' && job.assignedTechnicianId && !job.hasReview && (
                          <button
                            type="button"
                            onClick={() => setReviewJob(job)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white cursor-pointer"
                          >
                            <Star className="w-4 h-4" />
                            {locale === 'bn' ? 'রিভিউ ও রেটিং দিন' : 'Leave a review'}
                          </button>
                        )}
                        {job.review && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E]">
                            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                            {locale === 'bn' ? `রেটিং: ${job.review.rating}/5` : `Rated ${job.review.rating}/5`}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Cancel Confirm Modal */}
      <Modal
        open={Boolean(cancelJob)}
        onClose={() => setCancelJob(null)}
        title={locale === 'bn' ? 'জবটি বাতিল করতে চান?' : 'Cancel this job?'}
        subtitle={cancelJob?.title}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            {locale === 'bn'
              ? 'বাতিল করলে এই জবটি আর টেকনিশিয়ানদের কাছে খোলা হিসেবে দেখাবে না।'
              : 'Once cancelled, technicians will no longer be able to unlock this job.'}
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCancelJob(null)}
              className="rounded-full border border-[#E2E8F0] px-4 py-2 text-sm font-bold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
            >
              {locale === 'bn' ? 'না, রাখুন' : 'Keep job'}
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={() => void handleCancelJob()}
              className="rounded-full bg-[#EF4444] px-5 py-2 text-sm font-bold text-white hover:bg-[#DC2626] disabled:opacity-60 cursor-pointer"
            >
              {cancelling
                ? locale === 'bn'
                  ? 'বাতিল হচ্ছে...'
                  : 'Cancelling...'
                : locale === 'bn'
                  ? 'হ্যাঁ, বাতিল করুন'
                  : 'Yes, cancel'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewJob)}
        onClose={() => setReviewJob(null)}
        title={locale === 'bn' ? 'সার্ভিস রেটিং ও রিভিউ দিন' : 'Rate your service'}
        subtitle={reviewJob?.title}
      >
        <form onSubmit={(e) => void handleSubmitReview(e)} className="space-y-4">
          <div>
            <p className="text-sm font-bold text-[#083333] mb-2">
              {locale === 'bn' ? 'রেটিং নির্বাচন করুন' : 'Select rating'}
            </p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1.5 rounded-xl hover:bg-[#FEF3C7] cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 ${
                      n <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#CBD5E1]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-[#083333] mb-1.5">
              {locale === 'bn' ? 'আপনার অভিজ্ঞতা' : 'Your experience'}
            </label>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                locale === 'bn'
                  ? 'টেকনিশিয়ানের কাজ, সময়ানুবর্তিতা ও ব্যবহার কেমন ছিল...'
                  : 'How was the quality, punctuality, and service?'
              }
              className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white px-4 py-3 text-sm focus:border-[#0D4F4F] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-[#0D4F4F] py-3 text-sm font-extrabold text-white hover:bg-[#083333] cursor-pointer"
          >
            {locale === 'bn' ? 'রিভিউ সাবমিট করুন' : 'Submit review'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
