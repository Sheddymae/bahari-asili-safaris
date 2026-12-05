'use client';

import { cn } from '@/lib/utils';

/**
 * Safari Jeep loading skeleton.
 * A recognisable safari jeep silhouette with animated skeleton shimmer.
 * Used for safari and tour content loading states.
 */
export function SafariJeepLoader({ className }: { className?: string }) {
  return (
    <div
      data-loading="safari-jeep"
      className={cn('relative w-full h-64 flex flex-col items-center justify-center gap-4', className)}
      aria-label="Loading safari jeep illustration"
      role="status"
      aria-busy="true"
    >
      {/* Jeep body silhouette */}
      <svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-24 h-24"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="jeep-shimmer"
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
        <rect x="20" y="45" width="80" height="25" rx="4" className="skeleton-shimmer" />
        <rect x="15" y="62" width="90" height="28" rx="6" className="skeleton-shimmer" />
        <circle cx="35" cy="98" r="8" className="skeleton-shimmer" />
        <circle cx="85" cy="98" r="8" className="skeleton-shimmer" />
        <rect x="55" y="35" width="25" height="12" rx="2" className="skeleton-shimmer" />
        <rect x="30" y="25" width="60" height="12" rx="2" className="skeleton-shimmer" />
      </svg>
      <div className="flex items-center gap-2">
        <div className="w-8 h-0.5 skeleton-shimmer" />
        <div className="w-12 h-0.5 skeleton-shimmer" />
        <div className="w-16 h-0.5 skeleton-shimmer" />
      </div>
    </div>
  );
}
