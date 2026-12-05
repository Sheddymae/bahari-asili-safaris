'use client';

import { cn } from '@/lib/utils';

/**
 * Boarding Pass loading skeleton.
 * A recognisable airline boarding-pass silhouette with animated skeleton placeholders.
 * Used for bookings, transfers and travel information loading states.
 */
export function BoardingPassLoader({ className }: { className?: string }) {
  return (
    <div
      data-loading="boarding-pass"
      className={cn('relative w-full h-64 flex flex-col items-center justify-center gap-4', className)}
      aria-label="Loading boarding pass illustration"
      role="status"
      aria-busy="true"
    >
      <svg
        width="160"
        height="160"
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-32 h-32"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="pass-shimmer"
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
        {/* Boarding pass main ticket */}
        <rect x="10" y="30" width="140" height="100" rx="8" className="skeleton-shimmer" />
        {/* Header strip */}
        <rect x="10" y="30" width="140" height="16" rx="4" className="skeleton-shimmer" />
        {/* Passenger name */}
        <rect x="25" y="55" width="110" height="8" rx="2" className="skeleton-shimmer" />
        {/* Flight number */}
        <rect x="25" y="70" width="60" height="8" rx="2" className="skeleton-shimmer" />
        {/* Seat */}
        <rect x="100" y="70" width="35" height="8" rx="2" className="skeleton-shimmer" />
        {/* Gate */}
        <rect x="25" y="85" width="50" height="8" rx="2" className="skeleton-shimmer" />
        {/* Destination */}
        <rect x="85" y="85" width="65" height="8" rx="2" className="skeleton-shimmer" />
        {/* Time */}
        <rect x="25" y="100" width="70" height="8" rx="2" className="skeleton-shimmer" />
        {/* Date */}
        <rect x="105" y="100" width="45" height="8" rx="2" className="skeleton-shimmer" />
        {/* Bottom decorative elements */}
        <rect x="25" y="115" width="30" height="3" rx="1" className="skeleton-shimmer" />
        <rect x="65" y="115" width="30" height="3" rx="1" className="skeleton-shimmer" />
        <rect x="105" y="115" width="30" height="3" rx="1" className="skeleton-shimmer" />
      </svg>
      <div className="flex items-center gap-2">
        <div className="w-10 h-0.5 skeleton-shimmer" />
        <div className="w-14 h-0.5 skeleton-shimmer" />
        <div className="w-18 h-0.5 skeleton-shimmer" />
      </div>
    </div>
  );
}
