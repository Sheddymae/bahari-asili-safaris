'use client';

import { cn } from '@/lib/utils';

/**
 * Lion sitting in front of a Safari Jeep — signature loading illustration.
 * A clean, elegant illustrated silhouette with subtle shimmer animation.
 * This is the primary loading illustration for the website.
 */
export function LionWithJeepLoader({ className }: { className?: string }) {
  return (
    <div
      data-loading="lion-jeep"
      className={cn('relative w-full h-72 flex flex-col items-center justify-center gap-6', className)}
      aria-label="Loading Bahari Asili Safaris signature illustration"
      role="status"
      aria-busy="true"
    >
      <svg
        width="140"
        height="140"
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-28 h-28"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="lion-jeep-shimmer"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" stopColor="hsl(var(--muted))" />
            <stop offset="50%" stopColor="hsl(var(--muted) / 0.6)" />
            <stop offset="100%" stopColor="hsl(var(--muted))" />
          </linearGradient>
        </defs>
        {/* Jeep silhouette behind */}
        <rect x="30" y="65" width="80" height="30" rx="4" className="skeleton-shimmer" />
        <rect x="25" y="85" width="90" height="22" rx="6" className="skeleton-shimmer" />
        <circle cx="38" cy="115" r="9" className="skeleton-shimmer" />
        <circle cx="102" cy="115" r="9" className="skeleton-shimmer" />
        {/* Lion head silhouette sitting in front */}
        <circle cx="60" cy="60" r="18" className="skeleton-shimmer" />
        {/* Lion mane */}
        <path
          d="M 42 42 Q 60 28 78 42 Q 96 42 96 60 Q 96 78 78 78 Q 60 78 42 78 Q 28 78 28 60 Q 28 42 42 42 Z"
          className="skeleton-shimmer"
        />
        {/* Lion body sitting */}
        <rect x="45" y="65" width="40" height="25" rx="6" className="skeleton-shimmer" />
        {/* Lion tail */}
        <path d="M 85 80 Q 95 85 95 100" stroke="hsl(var(--muted))" strokeWidth="3" fill="none" />
      </svg>
      <div className="flex items-center gap-3">
        <div className="w-12 h-0.5 skeleton-shimmer" />
        <div className="w-20 h-0.5 skeleton-shimmer" />
        <div className="w-14 h-0.5 skeleton-shimmer" />
      </div>
    </div>
  );
}
