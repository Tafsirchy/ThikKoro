'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  ImageIcon,
  Lock,
  MapPin,
  Mic,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Unlock,
  Wallet,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { JobPhotoStrip } from '@/components/ui/JobPhotoStrip';
import { Modal } from '@/components/ui/Modal';
import { TechAvatar } from '@/components/ui/TechAvatar';
import { apiRequest } from '@/lib/api';
import type { CreditTransaction, JobView, TechnicianServiceItem } from '@/lib/types';
import { formatBdt, formatTimeAgoBn } from '@/lib/utils';

type TechTab = 'feed' | 'unlocked' | 'wallet' | 'services' | 'verify';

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

const KNOWN_CARTOON_SLUGS = new Set(Object.keys(CATEGORY_TINTS));

function isPlaceholderUrl(url: string): boolean {
  return url.includes('placehold.co');
}

export default function TechnicianDashboardPage() {
  const {
    user,
    technicianProfile,
    walletBalance,
    setWalletBalance,
    refreshMe,
    categories,
    areas,
    locale,
    demoSwitchRole,
    appMode,
    toast,
  } = useApp();

  const [tab, setTab] = useState<TechTab>('feed');
  const [areaFilter, setAreaFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [unlockedJobs, setUnlockedJobs] = useState<JobView[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [services, setServices] = useState<TechnicianServiceItem[]>([]);

  // Unlock modal
  const [unlockTarget, setUnlockTarget] = useState<JobView | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  // Top-up modal
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState(200);
  const [toppingUp, setToppingUp] = useState(false);

  // Add service form
  const [svcCat, setSvcCat] = useState('ac-repair');
  const [svcTitle, setSvcTitle] = useState('');
  const [svcFee, setSvcFee] = useState(300);
  const [svcDesc, setSvcDesc] = useState('');

  // Edit service modal
  const [editingSvc, setEditingSvc] = useState<TechnicianServiceItem | null>(null);
  const [editSvcTitle, setEditSvcTitle] = useState('');
  const [editSvcFee, setEditSvcFee] = useState(300);
  const [editSvcDesc, setEditSvcDesc] = useState('');
  const [savingSvc, setSavingSvc] = useState(false);

  // Verification form
  const [nidNumber, setNidNumber] = useState('');
  const [nidBio, setNidBio] = useState('');
  const [nidAreas, setNidAreas] = useState<string[]>(['Uttara']);
  const [nidSkills, setNidSkills] = useState<string[]>(['ac-repair']);
  const [nidFront, setNidFront] = useState<File | null>(null);
  const [nidBack, setNidBack] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [nidFrontPreview, setNidFrontPreview] = useState<string | null>(null);
  const [nidBackPreview, setNidBackPreview] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!selfie) { setSelfiePreview(null); return; }
    const u = URL.createObjectURL(selfie);
    setSelfiePreview(u);
    return () => URL.revokeObjectURL(u);
  }, [selfie]);

  useEffect(() => {
    if (!nidFront) { setNidFrontPreview(null); return; }
    const u = URL.createObjectURL(nidFront);
    setNidFrontPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [nidFront]);

  useEffect(() => {
    if (!nidBack) { setNidBackPreview(null); return; }
    const u = URL.createObjectURL(nidBack);
    setNidBackPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [nidBack]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get('tab') as TechTab | null;
      if (t && ['feed', 'unlocked', 'wallet', 'services', 'verify'].includes(t)) setTab(t);
      const cat = sp.get('category');
      if (cat) setCatFilter(cat);
    }
  }, []);

  const loadFeed = useCallback(async () => {
    if (!user || user.role !== 'TECHNICIAN') return;
    const params = new URLSearchParams({ limit: '50' });
    if (areaFilter) params.set('area', areaFilter);
    if (catFilter) params.set('category', catFilter);
    const { data } = await apiRequest<JobView[]>(`/api/jobs?${params.toString()}`);
    setJobs(data);
  }, [user, areaFilter, catFilter]);

  const loadUnlocked = useCallback(async () => {
    if (!user || user.role !== 'TECHNICIAN') return;
    const { data } = await apiRequest<JobView[]>('/api/jobs?unlockedOnly=true&limit=50');
    setUnlockedJobs(data);
  }, [user]);

  const loadWallet = useCallback(async () => {
    if (!user || user.role !== 'TECHNICIAN') return;
    const { data } = await apiRequest<{ balance: number; transactions: CreditTransaction[] }>('/api/wallet?limit=50');
    setWalletBalance(data.balance);
    setTransactions(data.transactions);
  }, [user, setWalletBalance]);

  const loadServices = useCallback(async () => {
    if (!user || user.role !== 'TECHNICIAN') return;
    const { data } = await apiRequest<TechnicianServiceItem[]>('/api/technicians/me/services');
    setServices(data);
  }, [user]);

  useEffect(() => {
    if (user?.role === 'TECHNICIAN') {
      void loadFeed();
      void loadUnlocked();
      void loadWallet();
      void loadServices();
    }
  }, [user, loadFeed, loadUnlocked, loadWallet, loadServices]);

  const visibleJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.area.toLowerCase().includes(q) ||
        j.categoryNameEn.toLowerCase().includes(q) ||
        j.categoryNameBn.toLowerCase().includes(q),
    );
  }, [jobs, searchQuery]);

  if (!user || user.role !== 'TECHNICIAN') {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#E6F4F1] via-[#F2F8F6] to-[#F8FAFC] flex items-center justify-center px-4 py-14">
        <div className="max-w-md w-full rounded-3xl bg-white border border-[#0D4F4F]/12 p-8 text-center shadow-[0_14px_34px_rgba(8,51,51,0.08)]">
          <img
            src="/images/cartoons/tech-toolbox.png"
            alt="Cute repair toolbox"
            width={104}
            height={104}
            className="w-24 h-24 mx-auto object-contain animate-mascot-float drop-shadow-[0_10px_18px_rgba(8,51,51,0.14)]"
          />
          <h1 className="text-2xl font-extrabold text-[#083333] mt-4">
            {locale === 'bn' ? 'টেকনিশিয়ান প্যানেলে প্রবেশ করুন' : 'Sign in to Job Feed'}
          </h1>
          <p className="text-sm text-[#475569] mt-2 leading-relaxed">
            {locale === 'bn'
              ? 'নিকটস্থ জব আনলক করুন, ওয়ালেট টপ-আপ করুন এবং ১০০% কাজের বিল সরাসরি ক্যাশ নিন।'
              : 'Unlock high-intent local leads, manage your services, and keep 100% of every cash job.'}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2.5">
            {appMode === 'demo' && (
              <button
                type="button"
                onClick={() => void demoSwitchRole('TECHNICIAN', 'usr_tech_1')}
                className="rounded-full bg-[#F59E0B] px-5 py-3 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors cursor-pointer"
              >
                {locale === 'bn' ? 'Demo Verified Tech' : 'Enter as Verified Tech'}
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

  const handleUnlock = async () => {
    if (!unlockTarget) return;
    setUnlocking(true);
    try {
      const { data } = await apiRequest<{
        walletBalanceAfter: number;
        unmaskedContact: { contactPhone: string; exactAddress: string };
      }>(`/api/jobs/${unlockTarget.id}/unlock`, { method: 'POST' });
      setWalletBalance(data.walletBalanceAfter);
      toast(
        locale === 'bn'
          ? `কন্টাক্ট আনলক সফল! ফোন: ${data.unmaskedContact.contactPhone}`
          : `Lead unlocked! Phone: ${data.unmaskedContact.contactPhone}`,
        'success',
      );
      setUnlockTarget(null);
      await Promise.all([loadFeed(), loadUnlocked(), loadWallet()]);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unlock ব্যর্থ হয়েছে', 'error');
    } finally {
      setUnlocking(false);
    }
  };

  const handleTopUp = async () => {
    setToppingUp(true);
    try {
      const { data } = await apiRequest<{ balance: number; transaction: { trxId: string } }>('/api/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount: topUpAmount, idempotencyKey: `ui-${Date.now()}-${topUpAmount}` }),
      });
      setWalletBalance(data.balance);
      toast(
        locale === 'bn'
          ? `৳${topUpAmount} সফলভাবে যোগ হয়েছে! (${data.transaction.trxId})`
          : `Added ৳${topUpAmount} credits! (${data.transaction.trxId})`,
        'success',
      );
      setTopUpOpen(false);
      await loadWallet();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'টপ-আপ ব্যর্থ হয়েছে', 'error');
    } finally {
      setToppingUp(false);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/technicians/services', {
        method: 'POST',
        body: JSON.stringify({
          categorySlug: svcCat,
          title: svcTitle.trim(),
          baseVisitFee: svcFee,
          description: svcDesc.trim(),
        }),
      });
      toast(locale === 'bn' ? 'নতুন সার্ভিস ক্যাটালগে যোগ হয়েছে!' : 'Service added to catalog!', 'success');
      setSvcTitle('');
      setSvcDesc('');
      await loadServices();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'সার্ভিস যোগ করা যায়নি', 'error');
    }
  };

  const handleDeleteService = async (id: string) => {
    try {
      await apiRequest(`/api/technicians/services/${id}`, { method: 'DELETE' });
      toast(locale === 'bn' ? 'সার্ভিস মুছে ফেলা হয়েছে।' : 'Service removed.', 'info');
      await loadServices();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি', 'error');
    }
  };

  const openEditService = (svc: TechnicianServiceItem) => {
    setEditingSvc(svc);
    setEditSvcTitle(svc.title);
    setEditSvcFee(svc.baseVisitFee);
    setEditSvcDesc(svc.description);
  };

  const handleSaveServiceEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSvc) return;
    setSavingSvc(true);
    try {
      await apiRequest(`/api/technicians/services/${editingSvc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editSvcTitle.trim(),
          baseVisitFee: editSvcFee,
          description: editSvcDesc.trim(),
        }),
      });
      toast(locale === 'bn' ? 'সার্ভিস আপডেট হয়েছে!' : 'Service updated!', 'success');
      setEditingSvc(null);
      await loadServices();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'আপডেট ব্যর্থ হয়েছে', 'error');
    } finally {
      setSavingSvc(false);
    }
  };

  const handleToggleServiceActive = async (svc: TechnicianServiceItem) => {
    try {
      await apiRequest(`/api/technicians/services/${svc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !svc.isActive }),
      });
      toast(
        svc.isActive
          ? locale === 'bn'
            ? 'সার্ভিসটি পজ করা হয়েছে।'
            : 'Service paused.'
          : locale === 'bn'
            ? 'সার্ভিসটি চালু করা হয়েছে।'
            : 'Service activated.',
        'success',
      );
      await loadServices();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'স্ট্যাটাস আপডেট করা যায়নি', 'error');
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    try {
      const fd = new FormData();
      fd.append('nidNumber', nidNumber.trim());
      if (nidBio.trim()) fd.append('bio', nidBio.trim());
      fd.append('skills', JSON.stringify(nidSkills));
      fd.append('serviceAreas', JSON.stringify(nidAreas));
      if (nidFront) fd.append('nidFront', nidFront);
      else fd.append('nidFrontUrl', 'https://placehold.co/600x380/0D4F4F/FFFFFF?text=Demo+NID+Front');
      if (nidBack) fd.append('nidBack', nidBack);
      else fd.append('nidBackUrl', 'https://placehold.co/600x380/083333/FFFFFF?text=Demo+NID+Back');
      if (selfie) fd.append('selfie', selfie);
      else fd.append('selfieUrl', '/images/technicians/tech-1.png');

      await apiRequest('/api/technicians/verify', { method: 'POST', body: fd });
      toast(
        locale === 'bn'
          ? 'NID ভেরিফিকেশন রিকোয়েস্ট জমা হয়েছে! Admin রিভিউ করবে।'
          : 'Verification submitted! Waiting for Admin review.',
        'success',
      );
      await refreshMe();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'সাবমিট ব্যর্থ হয়েছে', 'error');
    } finally {
      setVerifying(false);
    }
  };

  const isVerified = technicianProfile?.verificationStatus === 'APPROVED';
  const hasFilters = Boolean(areaFilter || catFilter || searchQuery.trim());

  const tabs: Array<{ key: TechTab; label: string }> = [
    { key: 'feed', label: locale === 'bn' ? `কাজের তালিকা (${jobs.length})` : `Job Feed (${jobs.length})` },
    { key: 'unlocked', label: locale === 'bn' ? `আনলকড (${unlockedJobs.length})` : `Unlocked (${unlockedJobs.length})` },
    { key: 'wallet', label: locale === 'bn' ? 'ওয়ালেট' : 'Wallet' },
    { key: 'services', label: locale === 'bn' ? 'সার্ভিস' : 'My Services' },
    { key: 'verify', label: locale === 'bn' ? 'ভেরিফিকেশন' : 'Verification' },
  ];

  return (
    <div>
      {/* Compact Soft Mint Header Toolbar (keeps Job Feed immediately above the fold) */}
      <section className="bg-gradient-to-b from-[#E6F4F1] to-[#F8FAFC] border-b border-[#0D4F4F]/10 py-4 sm:py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <TechAvatar
                name={user.name}
                avatarUrl={technicianProfile?.selfieUrl}
                size="md"
                verifiedBadge={isVerified}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#083333] truncate">
                    {user.name}
                  </h1>
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] border border-[#10B981]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#059669]">
                      <ShieldCheck className="w-3 h-3" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40 px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                      <AlertTriangle className="w-3 h-3" /> {technicianProfile?.verificationStatus ?? 'PENDING'}
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-[#475569] mt-0.5 flex items-center gap-2 tabular-nums">
                  <span className="inline-flex items-center gap-0.5 font-bold text-[#92400E]">
                    <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                    {(technicianProfile?.ratingAvg ?? 0) > 0 ? technicianProfile!.ratingAvg.toFixed(1) : 'New'}
                  </span>
                  <span className="text-[#CBD5E1]">·</span>
                  <span>
                    {technicianProfile?.completedJobsCount ?? 0} {locale === 'bn' ? 'টি কাজ সম্পন্ন' : 'jobs done'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="rounded-full bg-white border border-[#0D4F4F]/15 px-4 py-2 flex items-center gap-2 shadow-[0_4px_12px_rgba(8,51,51,0.05)]">
                <Wallet className="w-4 h-4 text-[#0D4F4F]" />
                <span className="text-sm font-extrabold text-[#083333] tabular-nums">
                  {formatBdt(walletBalance ?? 0)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTopUpOpen(true)}
                className="rounded-full bg-[#F59E0B] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white shadow-[0_6px_14px_rgba(245,158,11,0.25)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {locale === 'bn' ? '+ ক্রেডিট যোগ' : '+ Top Up'}
              </button>
            </div>
          </div>

          {/* Sleek Single-Line Pill Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                  tab === t.key
                    ? 'bg-[#0D4F4F] text-white border-[#083333] shadow-[0_4px_12px_rgba(13,79,79,0.20)]'
                    : 'bg-white border-[#0D4F4F]/15 text-[#475569] hover:text-[#083333] hover:border-[#0D4F4F]/40'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {!isVerified && (
          <div className="mb-6 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
              <p className="text-sm text-[#92400E]">
                <strong>
                  {locale === 'bn'
                    ? `NID ভেরিফিকেশন পেন্ডিং (${technicianProfile?.verificationStatus})।`
                    : `Verification status: ${technicianProfile?.verificationStatus}.`}
                </strong>{' '}
                {locale === 'bn'
                  ? 'কাস্টমার লিড আনলক করতে Admin অনুমোদন প্রয়োজন।'
                  : 'Admin approval is required before unlocking customer leads.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('verify')}
              className="shrink-0 rounded-full bg-[#0D4F4F] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {locale === 'bn' ? 'ভেরিফিকেশন দেখুন' : 'View verification'}
            </button>
          </div>
        )}

        {/* TAB 1: NEARBY JOB FEED */}
        {tab === 'feed' && (
          <div className="space-y-5">
            {/* Compact Search + Area + Cartoon Category Chips */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="w-full lg:max-w-md rounded-2xl sm:rounded-full bg-white border border-[#0D4F4F]/15 p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 shadow-[0_4px_12px_rgba(8,51,51,0.04)]">
                <div className="flex items-center gap-2 px-3 py-1.5 flex-[1.2] min-w-0">
                  <Search className="w-4 h-4 text-[#0D4F4F] shrink-0" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={locale === 'bn' ? 'কাজ খুঁজুন...' : 'Search jobs...'}
                    className="w-full bg-transparent text-sm font-medium text-[#083333] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                </div>
                <div className="hidden sm:block w-px h-5 bg-[#E2E8F0]" aria-hidden="true" />
                <div className="flex items-center gap-1.5 px-3 py-1.5 flex-1 min-w-0">
                  <MapPin className="w-4 h-4 text-[#D97706] shrink-0" />
                  <select
                    value={areaFilter}
                    onChange={(e) => setAreaFilter(e.target.value)}
                    className="w-full bg-transparent text-sm font-bold text-[#083333] focus:outline-none cursor-pointer"
                  >
                    <option value="">{locale === 'bn' ? 'সব এলাকা' : 'All areas'}</option>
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
                    onClick={() => { setAreaFilter(''); setCatFilter(''); setSearchQuery(''); }}
                    className="w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] inline-flex items-center justify-center shrink-0 self-center cursor-pointer"
                    aria-label="Reset filters"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setCatFilter('')}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                    catFilter === ''
                      ? 'bg-[#0D4F4F] text-white border-[#083333]'
                      : 'bg-white text-[#083333] border-[#0D4F4F]/15 hover:border-[#0D4F4F]'
                  }`}
                >
                  {locale === 'bn' ? 'সব' : 'All'}
                </button>
                {categories.map((cat) => {
                  const active = catFilter === cat.slug;
                  const label = SKILL_LABELS[cat.slug];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCatFilter(active ? '' : cat.slug)}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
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
            </div>

            {/* Cards */}
            {visibleJobs.length === 0 ? (
              <div className="max-w-md mx-auto rounded-3xl bg-white border border-[#0D4F4F]/12 p-10 text-center">
                <img
                  src="/images/thikkoro-mascot.png"
                  alt="ThikKoro Buddy"
                  width={88}
                  height={114}
                  className="w-22 h-auto mx-auto object-contain mb-3"
                />
                <p className="text-base font-extrabold text-[#083333]">
                  {locale === 'bn' ? 'এই ফিল্টারে কোনো খোলা কাজ নেই!' : 'No open jobs match your filter.'}
                </p>
                <button
                  type="button"
                  onClick={() => { setAreaFilter(''); setCatFilter(''); setSearchQuery(''); }}
                  className="mt-4 rounded-full bg-[#0D4F4F] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {locale === 'bn' ? 'সব ফিল্টার রিসেট করুন' : 'Reset filters'}
                </button>
              </div>
            ) : (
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
                      className="group h-full rounded-3xl bg-white border border-[#0D4F4F]/12 hover:border-[#083333]/35 p-5 flex flex-col justify-between shadow-[0_4px_14px_rgba(8,51,51,0.04)] hover:shadow-[0_14px_28px_rgba(8,51,51,0.09)] hover:-translate-y-0.5 motion-reduce:transform-none transition-all duration-300"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-11 h-11 rounded-2xl ${tint} border border-[#083333]/10 p-1.5 flex items-center justify-center shrink-0`}>
                              <img
                                src={iconSrc}
                                alt=""
                                aria-hidden="true"
                                width={36}
                                height={36}
                                className="w-full h-full object-contain group-hover:scale-110 transition-transform"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[#0D4F4F] truncate">
                                {locale === 'bn' ? job.categoryNameBn : job.categoryNameEn}
                              </p>
                              <p className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                                <Clock className="w-3 h-3" /> {formatTimeAgoBn(job.createdAt)}
                              </p>
                            </div>
                          </div>

                          {(hasPlaceholderOnly || job.voiceNoteUrl) && (
                            <div className="flex items-center gap-1 shrink-0">
                              {hasPlaceholderOnly && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F1] px-2 py-1 text-[10px] font-bold text-[#0D4F4F]">
                                  <ImageIcon className="w-3 h-3" /> {job.mediaUrls.length}
                                </span>
                              )}
                              {job.voiceNoteUrl && (
                                <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2 py-1 text-[10px] font-bold text-[#92400E]">
                                  <Mic className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <h3 className="mt-3.5 text-[1.02rem] font-extrabold text-[#083333] leading-snug line-clamp-2">
                          {job.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-[#475569] leading-relaxed line-clamp-2">
                          {job.description}
                        </p>

                        {realPhotos.length > 0 && <JobPhotoStrip urls={realPhotos} title={job.title} />}

                        {job.voiceNoteUrl && (
                          <div className="mt-3 p-2 rounded-xl bg-[#F1F8F6] border border-[#0D4F4F]/10">
                            <audio controls src={job.voiceNoteUrl} className="w-full h-8" />
                          </div>
                        )}

                        <div className="mt-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 space-y-1 text-xs">
                          <p className="flex items-center gap-1.5 font-semibold text-[#083333]">
                            <MapPin className="w-3.5 h-3.5 text-[#0D4F4F] shrink-0" />
                            <span className="truncate">{job.exactAddress}</span>
                          </p>
                          <p className="flex items-center gap-1.5 font-mono font-bold text-[#475569]">
                            {job.isContactMasked ? (
                              <Lock className="w-3 h-3 text-[#D97706] shrink-0" />
                            ) : (
                              <Phone className="w-3 h-3 text-[#10B981] shrink-0" />
                            )}
                            {job.isContactMasked ? (
                              job.contactPhone
                            ) : (
                              <a href={`tel:${job.contactPhone}`} className="text-[#0D4F4F] underline">
                                {job.contactPhone}
                              </a>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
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
                            {job.slotsRemaining}/{job.maxUnlocks}
                          </span>
                        </div>

                        {job.isUnlockedByMe ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-extrabold text-[#059669]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked
                          </span>
                        ) : job.slotsRemaining === 0 ? (
                          <span className="rounded-full bg-[#F1F5F9] px-3.5 py-1.5 text-xs font-bold text-[#64748B]">
                            {locale === 'bn' ? 'স্লট পূর্ণ' : 'Full'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setUnlockTarget(job)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors cursor-pointer tabular-nums"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            Unlock · {formatBdt(job.unlockCost)}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: UNLOCKED LEADS */}
        {tab === 'unlocked' && (
          <div className="space-y-4">
            {unlockedJobs.length === 0 ? (
              <div className="max-w-md mx-auto rounded-3xl bg-white border border-[#0D4F4F]/12 p-10 text-center">
                <img src="/images/cartoons/step-call.png" alt="" aria-hidden="true" className="w-20 h-20 mx-auto object-contain mb-3" />
                <p className="text-base font-extrabold text-[#083333]">
                  {locale === 'bn' ? 'আপনি এখনো কোনো লিড আনলক করেননি।' : 'No unlocked leads yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('feed')}
                  className="mt-4 rounded-full bg-[#F59E0B] px-5 py-2.5 text-xs font-extrabold text-[#0F172A] cursor-pointer"
                >
                  {locale === 'bn' ? 'কাজের তালিকা দেখুন' : 'Browse Job Feed'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {unlockedJobs.map((job) => (
                  <article key={job.id} className="rounded-3xl bg-white border border-[#10B981]/35 p-5 sm:p-6 shadow-[0_6px_18px_rgba(8,51,51,0.05)]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#059669] bg-[#DCFCE7] px-3 py-1 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked ·{' '}
                        {locale === 'bn' ? job.categoryNameBn : job.categoryNameEn}
                      </span>
                      <span className="text-[11px] font-bold text-[#64748B] bg-[#F1F5F9] px-2.5 py-1 rounded-full">
                        {job.status}
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-extrabold text-[#083333]">{job.title}</h3>
                    <p className="text-sm text-[#475569] mt-1">{job.description}</p>
                    <JobPhotoStrip urls={job.mediaUrls.filter((u) => !isPlaceholderUrl(u))} title={job.title} />
                    <div className="mt-4 rounded-2xl bg-[#F1F8F6] border border-[#0D4F4F]/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 text-sm min-w-0">
                        <p className="font-extrabold text-[#083333]">{job.customerName}</p>
                        <p className="text-xs text-[#475569] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0D4F4F] shrink-0" /> {job.exactAddress}
                        </p>
                      </div>
                      <a
                        href={`tel:${job.contactPhone}`}
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0D4F4F] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#083333] font-mono"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#F59E0B]" /> {job.contactPhone}
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: WALLET & LEDGER */}
        {tab === 'wallet' && (
          <div className="space-y-6">
            <div className="rounded-3xl bg-gradient-to-r from-[#0D4F4F] to-[#083333] text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-[0_14px_30px_rgba(8,51,51,0.18)]">
              <div className="flex items-center gap-4">
                <img
                  src="/images/cartoons/tech-toolbox.png"
                  alt=""
                  aria-hidden="true"
                  className="w-16 h-16 object-contain hidden sm:block"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#FCD34D]">
                    {locale === 'bn' ? 'ব্যবহারযোগ্য লিড ক্রেডিট' : 'Available Lead Credits'}
                  </p>
                  <p className="text-4xl font-extrabold mt-1 tabular-nums">{formatBdt(walletBalance ?? 0)}</p>
                  <p className="text-xs text-white/75 mt-1">
                    {locale === 'bn'
                      ? '১০০% কাজের বিল সরাসরি নগদ রাখুন — শুধু লিড আনলকে ক্রেডিট খরচ হয়।'
                      : 'Keep 100% of every cash repair fee — credits only unlock verified leads.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTopUpOpen(true)}
                className="rounded-full bg-[#F59E0B] px-6 py-3 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors cursor-pointer"
              >
                {locale === 'bn' ? 'bKash / Demo টপ-আপ' : 'bKash / Demo Top-Up'}
              </button>
            </div>

            <div className="rounded-3xl bg-white border border-[#0D4F4F]/12 overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-[#E2E8F0]">
                <h3 className="text-base font-extrabold text-[#083333]">
                  {locale === 'bn' ? 'ট্রানজাকশন লেজার (Immutable)' : 'Transaction Ledger (Immutable)'}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] text-left text-xs uppercase text-[#64748B]">
                    <tr>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Description</th>
                      <th className="px-5 py-3">TrxID</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                      <th className="px-5 py-3 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F8FAFC]/70">
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              tx.type === 'TOPUP'
                                ? 'bg-[#DCFCE7] text-[#059669]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                            }`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-[#083333] font-medium">{tx.description}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[#64748B]">{tx.trxId}</td>
                        <td
                          className={`px-5 py-3.5 text-right font-extrabold tabular-nums ${
                            tx.type === 'TOPUP' ? 'text-[#059669]' : 'text-[#EF4444]'
                          }`}
                        >
                          {tx.type === 'TOPUP' ? '+' : '-'}
                          {formatBdt(tx.amount)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-[#083333] tabular-nums">
                          {formatBdt(tx.balanceAfter)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: MY SERVICES */}
        {tab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => void handleAddService(e)}
              className="lg:col-span-5 rounded-3xl bg-white border border-[#0D4F4F]/12 p-6 space-y-4 h-fit shadow-sm"
            >
              <h3 className="text-base font-extrabold text-[#083333] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0D4F4F]" />
                {locale === 'bn' ? 'নতুন সার্ভিস ক্যাটালগে যোগ করুন' : 'Add a service to your catalog'}
              </h3>
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">
                  {locale === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                </label>
                <select
                  value={svcCat}
                  onChange={(e) => setSvcCat(e.target.value)}
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {locale === 'bn' ? c.nameBn : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">
                  {locale === 'bn' ? 'সার্ভিসের নাম' : 'Service title'}
                </label>
                <input
                  required
                  value={svcTitle}
                  onChange={(e) => setSvcTitle(e.target.value)}
                  placeholder="AC Jet Wash & Gas Check"
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">Base Visit Fee (BDT)</label>
                <input
                  type="number"
                  required
                  min={50}
                  value={svcFee}
                  onChange={(e) => setSvcFee(Number(e.target.value))}
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1">
                  {locale === 'bn' ? 'বিবরণ' : 'Description'}
                </label>
                <textarea
                  required
                  rows={2}
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  placeholder={locale === 'bn' ? 'কী কী চেক ও পরিষ্কার করা হবে...' : 'What is included in this visit...'}
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#0D4F4F] py-3 text-sm font-extrabold text-white hover:bg-[#083333] cursor-pointer"
              >
                {locale === 'bn' ? 'ক্যাটালগে যোগ করুন' : 'Add service'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3.5">
              {services.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#0D4F4F]/12 p-10 text-center text-sm text-[#475569]">
                  {locale === 'bn' ? 'এখনো কোনো সার্ভিস লিস্ট করা হয়নি।' : 'No services listed yet.'}
                </div>
              ) : (
                services.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-3xl bg-white border p-5 flex items-start justify-between gap-4 shadow-sm ${
                      s.isActive ? 'border-[#0D4F4F]/12' : 'border-dashed border-[#CBD5E1] opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {s.categorySlug && KNOWN_CARTOON_SLUGS.has(s.categorySlug) && (
                        <div className={`w-11 h-11 rounded-2xl ${CATEGORY_TINTS[s.categorySlug] ?? 'bg-[#E6F4F1]'} p-1.5 shrink-0`}>
                          <img src={`/images/cartoons/${s.categorySlug}.png`} alt="" className="w-full h-full object-contain" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-[#0D4F4F] bg-[#E6F4F1] px-2.5 py-0.5 rounded-full">
                            {locale === 'bn' ? s.categoryNameBn : s.categoryNameEn}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              s.isActive ? 'bg-[#DCFCE7] text-[#059669]' : 'bg-[#F1F5F9] text-[#64748B]'
                            }`}
                          >
                            {s.isActive ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <h4 className="mt-2 text-base font-extrabold text-[#083333]">{s.title}</h4>
                        <p className="text-xs text-[#475569] mt-1">{s.description}</p>
                        <p className="text-sm font-extrabold text-[#0D4F4F] mt-2 tabular-nums">
                          {locale === 'bn' ? `ভিজিট ফি: ${formatBdt(s.baseVisitFee)}` : `Visit Fee: ${formatBdt(s.baseVisitFee)}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleServiceActive(s)}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                          s.isActive
                            ? 'border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
                            : 'border-[#10B981]/40 text-[#059669] bg-[#DCFCE7]/50'
                        }`}
                      >
                        {s.isActive ? 'Pause' : 'Activate'}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditService(s)}
                          className="p-2 rounded-full text-[#0D4F4F] hover:bg-[#E6F4F1] cursor-pointer"
                          aria-label="Edit service"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteService(s.id)}
                          className="p-2 rounded-full text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                          aria-label="Delete service"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: NID VERIFICATION */}
        {tab === 'verify' && (
          <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-[#0D4F4F]/12 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <img src="/images/cartoons/step-done.png" alt="" className="w-11 h-11 object-contain" />
                <div>
                  <h3 className="text-lg font-extrabold text-[#083333]">
                    {locale === 'bn' ? 'NID ও Profile Selfie ভেরিফিকেশন' : 'NID & Profile Selfie Verification'}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {locale === 'bn'
                      ? 'শুধু সেলফি ছবিটি আপনার পাবলিক প্রোফাইলে দেখাবে — NID সম্পূর্ণ গোপন থাকবে।'
                      : 'Only your selfie is shown publicly. NID details stay strictly private.'}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#E6F4F1] text-[#0D4F4F] shrink-0">
                {technicianProfile?.verificationStatus}
              </span>
            </div>

            <form onSubmit={(e) => void handleVerifySubmit(e)} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#083333] mb-1.5">
                  {locale === 'bn' ? 'NID নম্বর (10-17 digits)' : 'NID number (10-17 digits)'}
                </label>
                <input
                  required
                  value={nidNumber}
                  onChange={(e) => setNidNumber(e.target.value)}
                  placeholder="1995269123456"
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#083333] mb-1.5">
                  {locale === 'bn' ? 'সংক্ষিপ্ত অভিজ্ঞতা (Bio)' : 'Short bio'}
                </label>
                <textarea
                  rows={2}
                  value={nidBio}
                  onChange={(e) => setNidBio(e.target.value)}
                  placeholder="AC / Fridge / IPS মেরামতে আপনার অভিজ্ঞতা..."
                  className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5">
                    {locale === 'bn' ? 'দক্ষতা (Skills)' : 'Skills'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((c) => {
                      const checked = nidSkills.includes(c.slug);
                      const label = SKILL_LABELS[c.slug];
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setNidSkills((prev) =>
                              checked ? prev.filter((s) => s !== c.slug) : [...prev, c.slug],
                            )
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                            checked
                              ? 'bg-[#0D4F4F] text-white border-[#0D4F4F]'
                              : 'bg-white text-[#475569] border-[#E2E8F0]'
                          }`}
                        >
                          {label ? (locale === 'bn' ? label.bn : label.en) : c.nameEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5">
                    {locale === 'bn' ? 'সার্ভিস এলাকা' : 'Service areas'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {areas.slice(0, 8).map((a) => {
                      const checked = nidAreas.includes(a.name);
                      return (
                        <button
                          key={a.name}
                          type="button"
                          onClick={() =>
                            setNidAreas((prev) =>
                              checked ? prev.filter((s) => s !== a.name) : [...prev, a.name],
                            )
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                            checked
                              ? 'bg-[#F59E0B] text-[#0F172A] border-[#F59E0B]'
                              : 'bg-white text-[#475569] border-[#E2E8F0]'
                          }`}
                        >
                          {locale === 'bn' ? a.nameBn : a.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="rounded-2xl border border-dashed border-[#0D4F4F]/30 bg-[#F8FAFC] p-3 text-center cursor-pointer hover:border-[#0D4F4F] flex flex-col items-center justify-center min-h-[112px]">
                  {nidFrontPreview ? (
                    <img src={nidFrontPreview} alt="NID Front" className="w-full h-16 object-cover rounded-lg mb-1.5" />
                  ) : (
                    <Briefcase className="w-5 h-5 text-[#0D4F4F] mb-1" />
                  )}
                  <span className="truncate max-w-full font-semibold">
                    {nidFront ? nidFront.name : 'NID Front'}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setNidFront(e.target.files?.[0] ?? null)} />
                </label>

                <label className="rounded-2xl border border-dashed border-[#0D4F4F]/30 bg-[#F8FAFC] p-3 text-center cursor-pointer hover:border-[#0D4F4F] flex flex-col items-center justify-center min-h-[112px]">
                  {nidBackPreview ? (
                    <img src={nidBackPreview} alt="NID Back" className="w-full h-16 object-cover rounded-lg mb-1.5" />
                  ) : (
                    <Briefcase className="w-5 h-5 text-[#0D4F4F] mb-1" />
                  )}
                  <span className="truncate max-w-full font-semibold">
                    {nidBack ? nidBack.name : 'NID Back'}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setNidBack(e.target.files?.[0] ?? null)} />
                </label>

                <label className="rounded-2xl border border-dashed border-[#10B981]/50 bg-[#F1F8F6] p-3 text-center cursor-pointer hover:border-[#0D4F4F] flex flex-col items-center justify-center min-h-[112px]">
                  {selfiePreview || (technicianProfile?.selfieUrl && !isPlaceholderUrl(technicianProfile.selfieUrl)) ? (
                    <img
                      src={selfiePreview ?? technicianProfile?.selfieUrl ?? ''}
                      alt="Profile Selfie Preview"
                      className="w-14 h-14 rounded-full object-cover object-top mb-1.5 border-2 border-white shadow-sm"
                    />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-[#059669] mb-1" />
                  )}
                  <span className="truncate max-w-full font-bold text-[#0D4F4F]">
                    {selfie ? selfie.name : locale === 'bn' ? 'প্রোফাইল সেলফি' : 'Profile Selfie'}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setSelfie(e.target.files?.[0] ?? null)} />
                </label>
              </div>

              <button
                type="submit"
                disabled={verifying}
                className="w-full rounded-full bg-[#0D4F4F] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#083333] disabled:opacity-60 cursor-pointer"
              >
                {verifying
                  ? locale === 'bn'
                    ? 'জমা হচ্ছে...'
                    : 'Submitting...'
                  : locale === 'bn'
                    ? 'ভেরিফিকেশনের জন্য জমা দিন'
                    : 'Submit for verification'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Unlock Confirmation Modal */}
      <Modal
        open={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        title={locale === 'bn' ? 'কাস্টমার কন্টাক্ট আনলক নিশ্চিত করুন' : 'Confirm lead unlock'}
        subtitle={unlockTarget?.title}
      >
        {unlockTarget && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#475569]">{locale === 'bn' ? 'আনলক চার্জ' : 'Unlock Cost'}</span>
                <strong className="text-[#D97706] tabular-nums">{formatBdt(unlockTarget.unlockCost)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">{locale === 'bn' ? 'বর্তমান ব্যালেন্স' : 'Your Balance'}</span>
                <strong className="text-[#083333] tabular-nums">{formatBdt(walletBalance ?? 0)}</strong>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2">
                <span className="text-[#475569]">{locale === 'bn' ? 'বাকি স্লট' : 'Slots Remaining'}</span>
                <strong className="tabular-nums">
                  {unlockTarget.slotsRemaining}/{unlockTarget.maxUnlocks}
                </strong>
              </div>
            </div>

            {(walletBalance ?? 0) < unlockTarget.unlockCost ? (
              <div className="rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/30 p-3.5 text-xs font-semibold text-[#DC2626]">
                {locale === 'bn'
                  ? 'পর্যাপ্ত ক্রেডিট নেই! আগে ওয়ালেটে ক্রেডিট যোগ করুন।'
                  : 'Insufficient credits. Please top up your wallet first.'}
              </div>
            ) : (
              <button
                type="button"
                disabled={unlocking}
                onClick={() => void handleUnlock()}
                className="w-full rounded-full bg-[#F59E0B] py-3 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white cursor-pointer disabled:opacity-60"
              >
                {unlocking
                  ? locale === 'bn'
                    ? 'আনলক হচ্ছে...'
                    : 'Unlocking...'
                  : locale === 'bn'
                    ? `${formatBdt(unlockTarget.unlockCost)} খরচ করে আনলক করুন`
                    : `Unlock for ${formatBdt(unlockTarget.unlockCost)}`}
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Service Modal */}
      <Modal
        open={Boolean(editingSvc)}
        onClose={() => setEditingSvc(null)}
        title={locale === 'bn' ? 'সার্ভিস তথ্য এডিট করুন' : 'Edit service'}
        subtitle={editingSvc ? (locale === 'bn' ? editingSvc.categoryNameBn : editingSvc.categoryNameEn) : ''}
      >
        <form onSubmit={(e) => void handleSaveServiceEdit(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#475569] mb-1">
              {locale === 'bn' ? 'সার্ভিসের নাম' : 'Service title'}
            </label>
            <input
              required
              value={editSvcTitle}
              onChange={(e) => setEditSvcTitle(e.target.value)}
              className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#475569] mb-1">Base Visit Fee (BDT)</label>
            <input
              type="number"
              required
              min={50}
              value={editSvcFee}
              onChange={(e) => setEditSvcFee(Number(e.target.value))}
              className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-2.5 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#475569] mb-1">
              {locale === 'bn' ? 'বিবরণ' : 'Description'}
            </label>
            <textarea
              required
              rows={3}
              value={editSvcDesc}
              onChange={(e) => setEditSvcDesc(e.target.value)}
              className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingSvc}
            className="w-full rounded-full bg-[#0D4F4F] py-3 text-sm font-extrabold text-white hover:bg-[#083333] cursor-pointer disabled:opacity-60"
          >
            {savingSvc ? (locale === 'bn' ? 'সেভ হচ্ছে...' : 'Saving...') : locale === 'bn' ? 'পরিবর্তন সেভ করুন' : 'Save changes'}
          </button>
        </form>
      </Modal>

      {/* Mock bKash Top-Up Modal */}
      <Modal
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        title={locale === 'bn' ? 'Lead Credits টপ-আপ (Mock bKash)' : 'Top up Lead Credits'}
        subtitle={
          locale === 'bn'
            ? 'Demo মোডে পেমেন্ট সাথে সাথে অনুমোদিত হবে এবং Ledger-এ রেকর্ড থাকবে।'
            : 'Credits apply instantly in Demo Mode and are recorded in the ledger.'
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-2">
            {[100, 200, 500, 1000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setTopUpAmount(amt)}
                className={`rounded-2xl border py-2.5 text-sm font-extrabold cursor-pointer tabular-nums ${
                  topUpAmount === amt
                    ? 'border-[#0D4F4F] bg-[#E6F4F1] text-[#0D4F4F]'
                    : 'border-[#E2E8F0] text-[#475569]'
                }`}
              >
                ৳{amt}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs font-bold text-[#475569] mb-1">
              {locale === 'bn' ? 'কাস্টম পরিমাণ (BDT)' : 'Custom amount (BDT)'}
            </label>
            <input
              type="number"
              min={50}
              max={20000}
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(Number(e.target.value))}
              className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-2.5 text-sm font-bold"
            />
          </div>
          <button
            type="button"
            disabled={toppingUp}
            onClick={() => void handleTopUp()}
            className="w-full rounded-full bg-[#0D4F4F] py-3 text-sm font-extrabold text-white hover:bg-[#083333] cursor-pointer disabled:opacity-60"
          >
            {toppingUp
              ? locale === 'bn'
                ? 'প্রসেস হচ্ছে...'
                : 'Processing...'
              : locale === 'bn'
                ? `Mock bKash দিয়ে ৳${topUpAmount} যোগ করুন`
                : `Add ৳${topUpAmount} via Mock bKash`}
          </button>
        </div>
      </Modal>
    </div>
  );
}
