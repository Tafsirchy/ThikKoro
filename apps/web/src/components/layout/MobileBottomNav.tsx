'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ShieldCheck, UserCheck, Users, Wrench } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { locale } = useApp();

  const items = [
    { href: '/', label: locale === 'bn' ? 'হোম' : 'Home', icon: Home },
    { href: '/technicians', label: locale === 'bn' ? 'টেকনিশিয়ান' : 'Experts', icon: Users },
    { href: '/customer', label: locale === 'bn' ? 'পোস্ট' : 'Post', icon: UserCheck },
    { href: '/technician', label: locale === 'bn' ? 'কাজ' : 'Jobs', icon: Wrench },
    { href: '/admin', label: locale === 'bn' ? 'অ্যাডমিন' : 'Admin', icon: ShieldCheck },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-[55] md:hidden bg-white/95 backdrop-blur border-t border-[#E2E8F0] shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
    >
      <div className="grid grid-cols-5 h-16">
        {items.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
                active ? 'text-[#0D4F4F]' : 'text-[#64748B]'
              }`}
            >
              <span
                className={`p-1.5 rounded-xl transition-colors ${
                  active ? 'bg-[#E6F4F1] text-[#0D4F4F]' : ''
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
