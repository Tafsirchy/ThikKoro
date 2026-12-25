'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, ShieldCheck, UserCheck, Wrench, Clock3 } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import type { UserRole } from '@/lib/types';

interface DemoPersona {
  role: UserRole;
  userId?: string;
  label: string;
  sublabel: string;
  href: string;
  icon: React.ReactNode;
}

const PERSONAS: DemoPersona[] = [
  {
    role: 'CUSTOMER',
    userId: 'usr_cust_1',
    label: 'Customer',
    sublabel: 'Farhana Akter · Uttara',
    href: '/customer',
    icon: <UserCheck className="w-4 h-4 text-[#0D4F4F]" />,
  },
  {
    role: 'TECHNICIAN',
    userId: 'usr_tech_1',
    label: 'Technician (Verified)',
    sublabel: 'Rakibul Islam · ৳320 Credits',
    href: '/technician',
    icon: <Wrench className="w-4 h-4 text-[#D97706]" />,
  },
  {
    role: 'TECHNICIAN',
    userId: 'usr_tech_5',
    label: 'Technician (Pending NID)',
    sublabel: 'Ariful Islam · Verification test',
    href: '/technician',
    icon: <Clock3 className="w-4 h-4 text-[#475569]" />,
  },
  {
    role: 'ADMIN',
    userId: 'usr_admin_1',
    label: 'Admin',
    sublabel: 'Tahmidul Haque · NID Queue',
    href: '/admin',
    icon: <ShieldCheck className="w-4 h-4 text-[#10B981]" />,
  },
];

export function DemoRoleSwitcher() {
  const { appMode, user, demoSwitchRole } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  if (appMode !== 'demo') return null;

  const handleSwitch = async (p: DemoPersona) => {
    setBusy(true);
    const ok = await demoSwitchRole(p.role, p.userId);
    setBusy(false);
    setOpen(false);
    if (ok) {
      router.push(p.href);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/50 bg-[#FEF3C7] px-3 py-1.5 text-xs font-bold text-[#92400E] hover:bg-[#FDE68A] transition-colors cursor-pointer"
        title="Switch demo persona instantly"
      >
        <span className="h-2 w-2 rounded-full bg-[#F59E0B] animate-pulse" />
        <span className="hidden sm:inline">Demo:</span>
        <span>{user ? user.role : 'Switch Role'}</span>
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-64 z-50 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#E6F4F1] border-b border-[#E2E8F0]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D4F4F]">
                Portfolio Demo Role Switcher
              </p>
              <p className="text-[11px] text-[#475569]">এক ক্লিকে যেকোনো রোল টেস্ট করুন</p>
            </div>
            <div className="p-1.5 flex flex-col gap-0.5">
              {PERSONAS.map((p) => {
                const active = user?.id === p.userId;
                return (
                  <button
                    key={`${p.role}-${p.userId}`}
                    type="button"
                    onClick={() => void handleSwitch(p)}
                    className={`w-full flex items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#E6F4F1] text-[#0D4F4F]' : 'hover:bg-[#F8FAFC] text-[#0F172A]'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">{p.icon}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-xs font-bold truncate">{p.label}</span>
                      <span className="block text-[11px] text-[#475569] truncate">{p.sublabel}</span>
                    </span>
                    {active && (
                      <span className="text-[10px] font-bold text-[#10B981] bg-[#10B981]/10 px-1.5 py-0.5 rounded-full">
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
