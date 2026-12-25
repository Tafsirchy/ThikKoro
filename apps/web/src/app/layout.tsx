import type { Metadata } from 'next';
import { Hind_Siliguri, Plus_Jakarta_Sans } from 'next/font/google';
import { AppProviders } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const hind = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ThikKoro (ঠিককরো) — বিশ্বস্ত হোম ও অফিস অ্যাপ্লায়েন্স সার্ভিস মার্কেটপ্লেস',
  description:
    'AC, ফ্রিজ, ওয়াশিং মেশিন, IPS, প্রিন্টার ও CCTV মেরামতের জন্য সরাসরি NID-ভেরিফায়েড টেকনিশিয়ান খুঁজুন। ১০০% Cash-on-Service, কোনো মধ্যস্বত্বভোগী কমিশন নেই।',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${jakarta.variable} ${hind.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        <AppProviders>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
        </AppProviders>
      </body>
    </html>
  );
}
