'use client';

import React, { useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { Modal } from './Modal';

export function JobPhotoStrip({ urls, title }: { urls: string[]; title: string }) {
  const [activeUrl, setActiveUrl] = useState<string | null>(null);

  if (!urls || urls.length === 0) return null;

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        {urls.map((url, idx) => (
          <button
            key={`${url}-${idx}`}
            type="button"
            onClick={() => setActiveUrl(url)}
            className="group relative h-16 w-20 sm:h-20 sm:w-24 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#0D4F4F] transition-colors cursor-pointer"
            title="ছবি বড় করে দেখুন"
          >
            <img
              src={url}
              alt={`${title} photo ${idx + 1}`}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform"
              loading="lazy"
            />
            <span className="absolute inset-0 bg-[#0F172A]/0 group-hover:bg-[#0F172A]/30 flex items-center justify-center transition-colors">
              <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </span>
          </button>
        ))}
      </div>

      <Modal
        open={Boolean(activeUrl)}
        onClose={() => setActiveUrl(null)}
        title={title}
        subtitle="সংযুক্ত সমস্যার ছবি"
        maxWidth="max-w-2xl"
      >
        {activeUrl && (
          <img
            src={activeUrl}
            alt={title}
            className="w-full max-h-[70vh] object-contain rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
          />
        )}
      </Modal>
    </>
  );
}
