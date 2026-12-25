'use client';

import React, { useState } from 'react';

const FALLBACK_STYLES = [
  'bg-[#E6F4F1] text-[#0D4F4F] ring-[#0D4F4F]/15',
  'bg-[#FEF3C7] text-[#92400E] ring-[#F59E0B]/30',
  'bg-[#E0F2FE] text-[#0369A1] ring-[#0284C7]/20',
  'bg-[#DCFCE7] text-[#059669] ring-[#10B981]/25',
];

function getInitials(name: string): string {
  const parts = name
    .replace(/^Md\.\s*/i, '')
    .trim()
    .split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

interface TechAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  colorIndex?: number;
  verifiedBadge?: boolean;
  className?: string;
}

export function TechAvatar({
  name,
  avatarUrl,
  size = 'lg',
  colorIndex = 0,
  verifiedBadge = false,
  className = '',
}: TechAvatarProps) {
  const [failed, setFailed] = useState(false);
  const style = FALLBACK_STYLES[colorIndex % FALLBACK_STYLES.length] ?? FALLBACK_STYLES[0]!;
  const isRealUrl = Boolean(avatarUrl && !avatarUrl.includes('placehold.co') && !failed);

  const dims =
    size === 'sm'
      ? 'w-10 h-10 text-sm ring-2'
      : size === 'md'
        ? 'w-14 h-14 text-lg ring-3'
        : 'w-20 h-20 text-2xl ring-4';

  const badgeSize = size === 'sm' ? 'w-4 h-4 -right-0.5 -bottom-0.5' : 'w-[30px] h-[30px] -right-1 -bottom-0.5';

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${dims} rounded-full overflow-hidden ${style} flex items-center justify-center font-extrabold font-[family-name:var(--font-jakarta)] transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none`}
      >
        {isRealUrl ? (
          <img
            src={avatarUrl!}
            alt={`${name} verified profile photo`}
            onError={() => setFailed(true)}
            className="w-full h-full object-cover object-top select-none"
          />
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>

      {verifiedBadge && (
        <img
          src="/images/cartoons/step-done.png"
          alt="NID Verified"
          width={30}
          height={30}
          className={`${badgeSize} object-contain absolute drop-shadow-[0_3px_6px_rgba(8,51,51,0.18)]`}
        />
      )}
    </div>
  );
}
