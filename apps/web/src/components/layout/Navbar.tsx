'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Globe, LogOut, Menu, Wallet, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProviders';
import { ThikKoroLogo } from '@/components/ui/Logo';
import { formatBdt } from '@/lib/utils';
import { DemoRoleSwitcher } from './DemoRoleSwitcher';

export function Navbar() {
  const { user, walletBalance, logout, locale, toggleLocale } = useApp();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/', label: locale === 'bn' ? 'হোম' : 'Home' },
    { href: '/technicians', label: locale === 'bn' ? 'টেকনিশিয়ান' : 'Experts' },
    { href: '/customer', label: locale === 'bn' ? 'সমস্যা পোস্ট' : 'Post Issue' },
    { href: '/technician', label: locale === 'bn' ? 'কাজের তালিকা' : 'Job Feed' },
    { href: '/admin', label: locale === 'bn' ? 'অ্যাডমিন' : 'Admin' },
  ];

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-[60] bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="shrink-0">
          <ThikKoroLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#E6F4F1] text-[#0D4F4F]'
                    : 'text-[#475569] hover:text-[#0D4F4F] hover:bg-[#F8FAFC]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-bold text-[#0D4F4F] hover:bg-[#E6F4F1] transition-colors cursor-pointer"
            title="Switch language (Bangla / English)"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{locale === 'bn' ? 'EN' : 'বাং'}</span>
          </button>

          {user?.role === 'TECHNICIAN' && walletBalance !== null && (
            <Link
              href="/technician?tab=wallet"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F1] border border-[#0D4F4F]/20 px-3 py-1.5 text-xs font-bold text-[#0D4F4F] hover:bg-[#d5ece7] transition-colors"
            >
              <Wallet className="w-3.5 h-3.5" />
              {formatBdt(walletBalance)}
            </Link>
          )}

          <DemoRoleSwitcher />

          {user ? (
            <button
              type="button"
              onClick={logout}
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E2E8F0] text-[#475569] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/5 hover:text-[#EF4444] transition-colors cursor-pointer"
              title={locale === 'bn' ? 'লগআউট' : 'Logout'}
              aria-label={locale === 'bn' ? 'লগআউট' : 'Logout'}
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center rounded-xl bg-[#0D4F4F] px-4 py-2 text-sm font-bold text-white hover:bg-[#083333] transition-colors"
            >
              {locale === 'bn' ? 'লগইন করুন' : 'Login'}
            </Link>
          )}

          <button
            type="button"
            className="lg:hidden p-2 rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 flex flex-col gap-1">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  active ? 'bg-[#E6F4F1] text-[#0D4F4F]' : 'text-[#475569]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          {!user ? (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="mt-2 text-center rounded-xl bg-[#0D4F4F] px-4 py-2.5 text-sm font-bold text-white"
            >
              লগইন করুন
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                logout();
                setMobileOpen(false);
              }}
              className="mt-2 text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#EF4444] hover:bg-[#EF4444]/5"
            >
              লগআউট ({user.name})
            </button>
          )}
        </div>
      )}
    </header>
  );
}
