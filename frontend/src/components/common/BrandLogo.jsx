import React from 'react';

export default function BrandLogo({ variant = 'light', compact = false }) {
  const isLight = variant === 'light';

  if (!isLight) {
    return (
      <div className="inline-flex flex-col items-center gap-1.5 select-none">
        <img
          src="/images/paris-logo.png"
          alt="PARIS HOLIDAYS"
          className={`w-auto object-contain ${compact ? 'h-9' : 'h-12 sm:h-14'}`}
        />
        {!compact && (
          <span className="font-ui text-[11px] font-bold uppercase tracking-[0.38em] text-paris-navy/85">
            HOLIDAYS
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none max-w-full">
      <img
        src="/images/paris-logo.png"
        alt="PARIS HOLIDAYS"
        className={`w-auto shrink-0 object-contain drop-shadow-[0_1px_2px_rgba(255,255,255,0.45)] ${
          compact ? 'h-7' : 'h-8 sm:h-9'
        }`}
      />
      {!compact && (
        <span className="font-ui text-[14.5px] sm:text-[15.5px] font-extrabold uppercase tracking-[0.20em] sm:tracking-[0.22em] text-white leading-none whitespace-nowrap">
          HOLIDAYS
        </span>
      )}
    </div>
  );
}
