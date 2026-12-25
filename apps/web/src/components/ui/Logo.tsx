import React from 'react';

/**
 * Official ThikKoro Brand Logo:
 * Uses the user's custom mascot wordmark (/images/logo/logo-web.png, optimized transparent PNG)
 * and rounded TK favicon mark (/images/favicon/favicon.jpeg) for compact contexts.
 */
export function ThikKoroLogo({ compact = false, inverted = false }: { compact?: boolean; inverted?: boolean }) {
  if (compact) {
    return (
      <img
        src="/images/favicon/favicon.jpeg"
        alt="ThikKoro (ঠিককরো)"
        width={40}
        height={40}
        className="w-10 h-10 rounded-xl object-cover shadow-sm select-none shrink-0"
      />
    );
  }

  if (inverted) {
    return (
      <span className="inline-flex items-center rounded-2xl bg-white px-3.5 py-2 shadow-sm select-none">
        <img
          src="/images/logo/logo-web.png"
          alt="ThikKoro (ঠিককরো)"
          width={155}
          height={70}
          className="h-11 w-auto object-contain"
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center select-none">
      <img
        src="/images/logo/logo-web.png"
        alt="ThikKoro (ঠিককরো)"
        width={133}
        height={60}
        className="h-10 sm:h-11 w-auto object-contain"
      />
    </span>
  );
}
