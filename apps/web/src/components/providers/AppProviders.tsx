'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { apiRequest, getStoredToken, setStoredToken } from '@/lib/api';
import type {
  BootstrapData,
  DhakaArea,
  ServiceCategory,
  TechnicianProfile,
  User,
  UserRole,
} from '@/lib/types';

interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

type Locale = 'bn' | 'en';
const LOCALE_KEY = 'thikkoro_locale';

interface AppContextValue {
  user: User | null;
  technicianProfile: TechnicianProfile | null;
  walletBalance: number | null;
  authLoading: boolean;
  appMode: 'demo' | 'production';
  locale: Locale;
  toggleLocale: () => void;
  providers: BootstrapData['providers'] | null;
  categories: ServiceCategory[];
  areas: DhakaArea[];
  refreshMe: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  setSession: (token: string, user: User, techProfile?: TechnicianProfile | null, balance?: number | null) => void;
  setWalletBalance: (balance: number) => void;
  demoSwitchRole: (role: UserRole, userId?: string) => Promise<boolean>;
  logout: () => void;
  toast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [technicianProfile, setTechnicianProfile] = useState<TechnicianProfile | null>(null);
  const [walletBalance, setWalletBalanceState] = useState<number | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [appMode, setAppMode] = useState<'demo' | 'production'>('demo');
  const [locale, setLocale] = useState<Locale>('bn');
  const [providers, setProviders] = useState<BootstrapData['providers'] | null>(null);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [areas, setAreas] = useState<DhakaArea[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem(LOCALE_KEY);
    if (saved === 'bn' || saved === 'en') setLocale(saved);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next: Locale = prev === 'bn' ? 'en' : 'bn';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LOCALE_KEY, next);
        document.documentElement.lang = next;
      }
      return next;
    });
  }, []);

  const toast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const { data } = await apiRequest<BootstrapData>('/api/meta/bootstrap', { token: null });
      setAppMode(data.appMode);
      setProviders(data.providers);
      setCategories(data.categories);
      setAreas(data.areas);
    } catch {
      // Backend might still be starting up
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setTechnicianProfile(null);
      setWalletBalanceState(null);
      setAuthLoading(false);
      return;
    }
    try {
      const { data } = await apiRequest<{
        user: User;
        technicianProfile: TechnicianProfile | null;
        walletBalance: number | null;
      }>('/api/auth/me');
      setUser(data.user);
      setTechnicianProfile(data.technicianProfile);
      setWalletBalanceState(data.walletBalance);
    } catch {
      setStoredToken(null);
      setUser(null);
      setTechnicianProfile(null);
      setWalletBalanceState(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
    void refreshMe();
  }, [refreshBootstrap, refreshMe]);

  const setSession = useCallback(
    (token: string, nextUser: User, nextTech?: TechnicianProfile | null, balance?: number | null) => {
      setStoredToken(token);
      setUser(nextUser);
      setTechnicianProfile(nextTech ?? null);
      setWalletBalanceState(balance ?? null);
    },
    [],
  );

  const demoSwitchRole = useCallback(
    async (role: UserRole, userId?: string): Promise<boolean> => {
      try {
        const { data } = await apiRequest<{
          token: string;
          user: User;
          technicianProfile: TechnicianProfile | null;
          walletBalance: number | null;
        }>('/api/auth/demo-login', {
          method: 'POST',
          token: null,
          body: JSON.stringify({ role, ...(userId ? { userId } : {}) }),
        });
        setSession(data.token, data.user, data.technicianProfile, data.walletBalance);
        toast(`Switched to ${data.user.name} (${data.user.role})`, 'success');
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Demo login failed', 'error');
        return false;
      }
    },
    [setSession, toast],
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setTechnicianProfile(null);
    setWalletBalanceState(null);
    toast('সফলভাবে লগআউট হয়েছে।', 'info');
  }, [toast]);

  return (
    <AppContext.Provider
      value={{
        user,
        technicianProfile,
        walletBalance,
        authLoading,
        appMode,
        locale,
        toggleLocale,
        providers,
        categories,
        areas,
        refreshMe,
        refreshBootstrap,
        setSession,
        setWalletBalance: setWalletBalanceState,
        demoSwitchRole,
        logout,
        toast,
      }}
    >
      {children}

      {/* Global Toast Stack */}
      <div className="fixed bottom-20 md:bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg text-sm font-medium bg-white ${
              item.type === 'success'
                ? 'border-[#10B981]/40 text-[#0F172A]'
                : item.type === 'error'
                  ? 'border-[#EF4444]/40 text-[#0F172A]'
                  : 'border-[#0D4F4F]/30 text-[#0F172A]'
            }`}
          >
            {item.type === 'success' && <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />}
            {item.type === 'error' && <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />}
            {item.type === 'info' && <Info className="w-5 h-5 text-[#0D4F4F] shrink-0 mt-0.5" />}
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== item.id))}
              className="text-[#475569] hover:text-[#0F172A]"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProviders');
  return ctx;
}
