'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  CreditCard,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { Modal } from '@/components/ui/Modal';
import { TechAvatar } from '@/components/ui/TechAvatar';
import { apiRequest } from '@/lib/api';
import type { AdminStats, CreditTransaction, PendingTechnician, ServiceCategory } from '@/lib/types';
import { formatBdt, formatTimeAgoBn } from '@/lib/utils';

type AdminTab = 'overview' | 'kyc' | 'pricing' | 'ledger';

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

export default function AdminDashboardPage() {
  const { user, locale, demoSwitchRole, appMode, refreshBootstrap, toast } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pending, setPending] = useState<PendingTechnician[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [priceEdits, setPriceEdits] = useState<Record<string, { unlockCost: number; maxUnlocks: number }>>({});
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Modals
  const [txTypeFilter, setTxTypeFilter] = useState<'ALL' | 'TOPUP' | 'UNLOCK_DEDUCT'>('ALL');
  const [txSearch, setTxSearch] = useState('');
  const [previewImg, setPreviewImg] = useState<{ url: string; label: string } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingTechnician | null>(null);
  const [rejectReason, setRejectReason] = useState('NID photo is blurry or unreadable. Please re-upload clearly.');

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    setRefreshing(true);
    try {
      const [s, p, c, t] = await Promise.all([
        apiRequest<AdminStats>('/api/admin/stats'),
        apiRequest<PendingTechnician[]>('/api/admin/technicians/pending'),
        apiRequest<ServiceCategory[]>('/api/admin/categories'),
        apiRequest<CreditTransaction[]>('/api/admin/transactions?limit=50'),
      ]);
      setStats(s.data);
      setPending(p.data);
      setCategories(c.data);
      setTransactions(t.data);
      const map: Record<string, { unlockCost: number; maxUnlocks: number }> = {};
      c.data.forEach((cat) => {
        map[cat.id] = { unlockCost: cat.unlockCost, maxUnlocks: cat.maxUnlocks };
      });
      setPriceEdits(map);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Admin ডেটা লোড করা যায়নি', 'error');
    } finally {
      setRefreshing(false);
    }
  }, [user, toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (txTypeFilter !== 'ALL' && tx.type !== txTypeFilter) return false;
      if (!q) return true;
      return (
        (tx.technicianName ?? '').toLowerCase().includes(q) ||
        tx.trxId.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q)
      );
    });
  }, [transactions, txTypeFilter, txSearch]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#E6F4F1] via-[#F2F8F6] to-[#F8FAFC] flex items-center justify-center px-4 py-14">
        <div className="max-w-md w-full rounded-3xl bg-white border border-[#0D4F4F]/12 p-8 text-center shadow-[0_14px_34px_rgba(8,51,51,0.08)]">
          <img
            src="/images/cartoons/step-done.png"
            alt="Admin Verification Shield"
            width={92}
            height={92}
            className="w-22 h-22 mx-auto object-contain animate-mascot-float drop-shadow-[0_10px_16px_rgba(8,51,51,0.14)]"
          />
          <h1 className="text-2xl font-extrabold text-[#083333] mt-4">
            {locale === 'bn' ? 'অ্যাডমিন কন্ট্রোল প্যানেল' : 'Admin Operations Console'}
          </h1>
          <p className="text-sm text-[#475569] mt-2 leading-relaxed">
            {locale === 'bn'
              ? 'NID ভেরিফিকেশন অনুমোদন, ক্যাটাগরি প্রাইসিং ও ক্রেডিট লেজার পরিচালনা করতে Admin হিসেবে লগইন করুন।'
              : 'Review technician NID submissions, configure credit pricing, and monitor transactions.'}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2.5">
            {appMode === 'demo' && (
              <button
                type="button"
                onClick={() => void demoSwitchRole('ADMIN', 'usr_admin_1')}
                className="rounded-full bg-[#F59E0B] px-5 py-3 text-sm font-extrabold text-[#0F172A] hover:bg-[#D97706] hover:text-white transition-colors cursor-pointer"
              >
                {locale === 'bn' ? 'Demo Admin হিসেবে ঢুকুন' : 'Enter as Demo Admin'}
              </button>
            )}
            <Link
              href="/login"
              className="rounded-full bg-[#0D4F4F] px-5 py-3 text-sm font-bold text-white hover:bg-[#083333] transition-colors"
            >
              {locale === 'bn' ? 'লগইন' : 'Login'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleApprove = async (techId: string) => {
    try {
      await apiRequest(`/api/admin/technicians/${techId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      toast(
        locale === 'bn' ? 'টেকনিশিয়ান ভেরিফিকেশন APPROVED করা হয়েছে!' : 'Technician verified badge approved!',
        'success',
      );
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'অ্যাকশন ব্যর্থ হয়েছে', 'error');
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      await apiRequest(`/api/admin/technicians/${rejectTarget.id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'REJECTED', rejectionReason: rejectReason.trim() || 'Documents unclear' }),
      });
      toast(locale === 'bn' ? 'টেকনিশিয়ান রিকোয়েস্ট REJECT করা হয়েছে।' : 'Verification request rejected.', 'info');
      setRejectTarget(null);
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'অ্যাকশন ব্যর্থ হয়েছে', 'error');
    }
  };

  const handleSaveCategory = async (catId: string) => {
    const edit = priceEdits[catId];
    if (!edit) return;
    try {
      await apiRequest(`/api/admin/categories/${catId}`, {
        method: 'PATCH',
        body: JSON.stringify({ unlockCost: edit.unlockCost, maxUnlocks: edit.maxUnlocks }),
      });
      toast(locale === 'bn' ? 'ক্যাটাগরি মূল্য ও লিমিট আপডেট হয়েছে!' : 'Category pricing updated!', 'success');
      await Promise.all([loadAll(), refreshBootstrap()]);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'আপডেট ব্যর্থ হয়েছে', 'error');
    }
  };

  const tabs: Array<{ key: AdminTab; label: string; count?: number }> = [
    { key: 'overview', label: locale === 'bn' ? 'ওভারভিউ' : 'Overview' },
    { key: 'kyc', label: locale === 'bn' ? 'NID কিউ' : 'NID Queue', count: pending.length },
    { key: 'pricing', label: locale === 'bn' ? 'প্রাইসিং' : 'Pricing' },
    { key: 'ledger', label: locale === 'bn' ? 'লেজার' : 'Transactions' },
  ];

  const renderKycQueue = () => (
    <section className="rounded-3xl bg-white border border-[#0D4F4F]/12 overflow-hidden shadow-[0_4px_18px_rgba(8,51,51,0.04)]">
      <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-extrabold text-[#083333] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#0D4F4F]" />
          {locale === 'bn' ? 'NID ভেরিফিকেশন কিউ' : 'NID Verification Queue'}
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
              pending.length > 0 ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-[#DCFCE7] text-[#059669]'
            }`}
          >
            {pending.length}
          </span>
        </h2>
      </div>

      {pending.length === 0 ? (
        <div className="p-10 text-center">
          <img
            src="/images/cartoons/step-done.png"
            alt=""
            aria-hidden="true"
            className="w-16 h-16 mx-auto object-contain mb-2"
          />
          <p className="text-sm font-bold text-[#083333]">
            {locale === 'bn' ? 'সব ভেরিফিকেশন সম্পন্ন!' : 'All caught up!'}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            {locale === 'bn'
              ? 'এই মুহূর্তে কোনো পেন্ডিং NID রিকোয়েস্ট নেই।'
              : 'No pending NID submissions awaiting review.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0]">
          {pending.map((item) => (
            <div key={item.id} className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <TechAvatar
                    name={item.user.name}
                    avatarUrl={item.selfieUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-[#083333]">{item.user.name}</h3>
                    <p className="text-xs text-[#475569] mt-0.5 font-mono">
                      {item.user.phone} · NID: <strong className="text-[#083333]">{item.nidNumber}</strong>
                    </p>
                    <p className="text-xs text-[#64748B] mt-1">{item.bio}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.skills.map((slug) => (
                        <span
                          key={slug}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#083333]"
                        >
                          {KNOWN_CARTOON_SLUGS.has(slug) && (
                            <img src={`/images/cartoons/${slug}.png`} alt="" className="w-3.5 h-3.5 object-contain" />
                          )}
                          {slug}
                        </span>
                      ))}
                      {item.serviceAreas.map((a) => (
                        <span key={a} className="rounded-full bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-bold text-[#0D4F4F]">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleApprove(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#059669] cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {locale === 'bn' ? 'Approve' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectTarget(item)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/40 px-4 py-2 text-xs font-bold text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer transition-colors"
                  >
                    <XCircle className="w-4 h-4" />
                    {locale === 'bn' ? 'Reject' : 'Reject'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { url: item.nidFrontUrl, label: 'NID Front' },
                  { url: item.nidBackUrl, label: 'NID Back' },
                  { url: item.selfieUrl, label: 'Profile Selfie (Public)' },
                ]
                  .filter((d) => Boolean(d.url))
                  .map((doc) => (
                    <button
                      key={doc.label}
                      type="button"
                      onClick={() => setPreviewImg({ url: doc.url!, label: `${item.user.name} — ${doc.label}` })}
                      className="group relative rounded-2xl overflow-hidden border border-[#E2E8F0] hover:border-[#0D4F4F] bg-[#F8FAFC] cursor-pointer text-left"
                    >
                      <img src={doc.url!} alt={doc.label} className="w-full h-36 object-cover group-hover:scale-105 transition-transform" />
                      <div className="absolute inset-0 bg-[#0F172A]/0 group-hover:bg-[#0F172A]/25 flex items-center justify-center transition-colors">
                        <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100" />
                      </div>
                      <span className="block px-3 py-1.5 text-[11px] font-bold text-[#083333] bg-white border-t border-[#E2E8F0]">
                        {doc.label}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  const renderPricing = () => (
    <section className="rounded-3xl bg-white border border-[#0D4F4F]/12 overflow-hidden shadow-[0_4px_18px_rgba(8,51,51,0.04)]">
      <div className="px-6 py-4 border-b border-[#E2E8F0]">
        <h2 className="text-base sm:text-lg font-extrabold text-[#083333] flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-[#0D4F4F]" />
          {locale === 'bn' ? 'ক্যাটাগরি অনুযায়ী লিড-ক্রেডিট প্রাইসিং' : 'Category Lead-Credit Pricing'}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 sm:p-6">
        {categories.map((cat) => {
          const edit = priceEdits[cat.id] ?? { unlockCost: cat.unlockCost, maxUnlocks: cat.maxUnlocks };
          const tint = CATEGORY_TINTS[cat.slug] ?? 'bg-[#E6F4F1]';
          return (
            <div key={cat.id} className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl ${tint} p-1.5 shrink-0`}>
                  {KNOWN_CARTOON_SLUGS.has(cat.slug) && (
                    <img src={`/images/cartoons/${cat.slug}.png`} alt="" className="w-full h-full object-contain" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#083333] truncate">
                    {locale === 'bn' ? cat.nameBn.split(' ')[0] : cat.nameEn.split(' ')[0]}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">{cat.nameEn}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] font-bold uppercase text-[#64748B]">Cost (৳)</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={edit.unlockCost}
                    onChange={(e) =>
                      setPriceEdits((prev) => ({
                        ...prev,
                        [cat.id]: { ...edit, unlockCost: Number(e.target.value) },
                      }))
                    }
                    className="mt-0.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-extrabold text-[#083333]"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-bold uppercase text-[#64748B]">Max Calls</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={edit.maxUnlocks}
                    onChange={(e) =>
                      setPriceEdits((prev) => ({
                        ...prev,
                        [cat.id]: { ...edit, maxUnlocks: Number(e.target.value) },
                      }))
                    }
                    className="mt-0.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-extrabold text-[#083333]"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => void handleSaveCategory(cat.id)}
                className="w-full rounded-full bg-[#0D4F4F] hover:bg-[#083333] py-2 text-xs font-extrabold text-white cursor-pointer transition-colors"
              >
                {locale === 'bn' ? 'সেভ করুন' : 'Save changes'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderLedger = () => (
    <section className="rounded-3xl bg-white border border-[#0D4F4F]/12 overflow-hidden shadow-[0_4px_18px_rgba(8,51,51,0.04)]">
      <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-extrabold text-[#083333] flex items-center gap-2">
          <Receipt className="w-5 h-5 text-[#0D4F4F]" />
          {locale === 'bn' ? 'প্ল্যাটফর্ম ক্রেডিট লেজার' : 'Platform Credit Ledger'}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              placeholder={locale === 'bn' ? 'নাম বা TrxID...' : 'Search tech or TrxID...'}
              className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-3.5 py-1.5 text-xs font-medium focus:bg-white focus:border-[#0D4F4F] focus:outline-none"
            />
          </div>
          {(['ALL', 'TOPUP', 'UNLOCK_DEDUCT'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setTxTypeFilter(tp)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold border cursor-pointer ${
                txTypeFilter === tp
                  ? 'bg-[#0D4F4F] text-white border-[#083333]'
                  : 'bg-white text-[#475569] border-[#E2E8F0]'
              }`}
            >
              {tp === 'ALL' ? (locale === 'bn' ? 'সব' : 'All') : tp === 'TOPUP' ? 'Top-Up' : 'Unlock'}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F8FAFC] text-left text-xs uppercase text-[#64748B]">
            <tr>
              <th className="px-5 py-3">Technician</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Provider</th>
              <th className="px-5 py-3">TrxID</th>
              <th className="px-5 py-3">When</th>
              <th className="px-5 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-xs text-[#64748B]">
                  {locale === 'bn' ? 'কোনো ট্রানজাকশন পাওয়া যায়নি।' : 'No matching transactions.'}
                </td>
              </tr>
            ) : (
              filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#F8FAFC]/80">
                  <td className="px-5 py-3.5 font-bold text-[#083333]">{tx.technicianName}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        tx.type === 'TOPUP'
                          ? 'bg-[#DCFCE7] text-[#059669]'
                          : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-mono font-bold text-[#475569]">
                      {tx.provider}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-mono text-[#64748B]">{tx.trxId}</td>
                  <td className="px-5 py-3.5 text-xs text-[#64748B]">{formatTimeAgoBn(tx.createdAt)}</td>
                  <td
                    className={`px-5 py-3.5 text-right font-extrabold tabular-nums ${
                      tx.type === 'TOPUP' ? 'text-[#059669]' : 'text-[#EF4444]'
                    }`}
                  >
                    {tx.type === 'TOPUP' ? '+' : '-'}
                    {formatBdt(tx.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div>
      {/* Compact Soft Mint Admin Header Toolbar */}
      <section className="bg-gradient-to-b from-[#E6F4F1] to-[#F8FAFC] border-b border-[#0D4F4F]/10 py-4 sm:py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src="/images/cartoons/step-done.png"
                alt=""
                aria-hidden="true"
                width={42}
                height={42}
                className="w-10 h-10 object-contain shrink-0 drop-shadow-[0_4px_8px_rgba(8,51,51,0.12)]"
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#083333] leading-none">
                  {locale === 'bn' ? 'অ্যাডমিন কন্ট্রোল প্যানেল' : 'Admin Operations'}
                </h1>
                <p className="text-xs text-[#475569] mt-1">
                  {locale === 'bn'
                    ? 'NID যাচাই, লিড-ক্রেডিট প্রাইসিং ও লাইভ প্ল্যাটফর্ম মনিটরিং'
                    : 'Verification queue, lead-credit pricing & live ledger'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={refreshing}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0D4F4F]/15 hover:border-[#0D4F4F] px-4 py-2 text-xs font-bold text-[#083333] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{locale === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
            </button>
          </div>

          {/* Clean Pill Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                  tab === t.key
                    ? 'bg-[#0D4F4F] text-white border-[#083333] shadow-[0_4px_12px_rgba(13,79,79,0.20)]'
                    : 'bg-white border-[#0D4F4F]/15 text-[#475569] hover:text-[#083333]'
                }`}
              >
                <span>{t.label}</span>
                {t.count !== undefined && t.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none tabular-nums ${
                      tab === t.key ? 'bg-[#F59E0B] text-[#0F172A]' : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Crisp KPI Strip */}
        {stats && (tab === 'overview' || tab === 'kyc') && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: <Users className="w-5 h-5 text-[#0D4F4F]" />,
                bg: 'bg-[#E6F4F1]',
                label: locale === 'bn' ? 'মোট ব্যবহারকারী' : 'Total Users',
                value: stats.totalUsers,
                sub: `${stats.totalCustomers} Customers · ${stats.totalTechnicians} Techs`,
              },
              {
                icon: <ShieldCheck className="w-5 h-5 text-[#D97706]" />,
                bg: 'bg-[#FEF3C7]',
                label: locale === 'bn' ? 'পেন্ডিং NID রিভিউ' : 'Pending NID Review',
                value: stats.pendingVerifications,
                sub: `${stats.verifiedTechnicians} ${locale === 'bn' ? 'ভেরিফায়েড' : 'Verified'}`,
                highlight: stats.pendingVerifications > 0,
              },
              {
                icon: <Briefcase className="w-5 h-5 text-[#0369A1]" />,
                bg: 'bg-[#E0F2FE]',
                label: locale === 'bn' ? 'খোলা / সম্পন্ন জব' : 'Open / Completed',
                value: `${stats.openJobs} / ${stats.completedJobs}`,
                sub: `${stats.totalUnlocks} ${locale === 'bn' ? 'মোট আনলক' : 'Total Unlocks'}`,
              },
              {
                icon: <CreditCard className="w-5 h-5 text-[#059669]" />,
                bg: 'bg-[#DCFCE7]',
                label: locale === 'bn' ? 'ক্রেডিট বিক্রি / খরচ' : 'Credits Sold',
                value: formatBdt(stats.totalCreditsSold),
                sub: `${locale === 'bn' ? 'খরচ' : 'Spent'}: ${formatBdt(stats.totalCreditsSpent)}`,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className={`rounded-3xl border p-5 shadow-[0_4px_14px_rgba(8,51,51,0.03)] ${
                  kpi.highlight ? 'bg-[#FEF3C7]/60 border-[#F59E0B]/40' : 'bg-white border-[#0D4F4F]/12'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#475569]">{kpi.label}</p>
                  <span className={`w-9 h-9 rounded-2xl ${kpi.bg} flex items-center justify-center shrink-0`}>
                    {kpi.icon}
                  </span>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#083333] mt-2 tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-xs font-medium text-[#64748B] mt-1">{kpi.sub}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6">
            {renderKycQueue()}
            {renderPricing()}
            {renderLedger()}
          </div>
        )}
        {tab === 'kyc' && renderKycQueue()}
        {tab === 'pricing' && renderPricing()}
        {tab === 'ledger' && renderLedger()}
      </div>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={locale === 'bn' ? 'ভেরিফিকেশন বাতিলের কারণ লিখুন' : 'Reject verification submission'}
        subtitle={rejectTarget?.user.name}
      >
        <form onSubmit={(e) => void handleConfirmReject(e)} className="space-y-4">
          <textarea
            required
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 text-sm focus:bg-white focus:border-[#0D4F4F] focus:outline-none"
          />
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="rounded-full border border-[#E2E8F0] px-4 py-2 text-sm font-bold text-[#475569] cursor-pointer"
            >
              {locale === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#EF4444] px-5 py-2 text-sm font-extrabold text-white hover:bg-[#DC2626] cursor-pointer"
            >
              {locale === 'bn' ? 'Reject নিশ্চিত করুন' : 'Confirm Reject'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Document Lightbox Preview Modal */}
      <Modal
        open={Boolean(previewImg)}
        onClose={() => setPreviewImg(null)}
        title={previewImg?.label ?? ''}
        maxWidth="max-w-2xl"
      >
        {previewImg && (
          <img
            src={previewImg.url}
            alt={previewImg.label}
            className="w-full max-h-[70vh] object-contain rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]"
          />
        )}
      </Modal>
    </div>
  );
}
