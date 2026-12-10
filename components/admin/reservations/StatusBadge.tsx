'use client';

import { STATUS_LABELS, STATUS_TONE, type ReservationStatus, type StatusTone } from '@/lib/reservation-status';

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: 'border-border bg-surface text-foreground',
  attention: 'border-primary/40 bg-primary/10 text-foreground',
  progress: 'border-border bg-white text-foreground',
  positive: 'border-foreground bg-foreground text-background',
  negative: 'border-border bg-white text-muted-foreground',
};

const DOT_CLASS: Record<StatusTone, string> = {
  neutral: 'bg-muted-foreground',
  attention: 'bg-primary',
  progress: 'bg-foreground/50',
  positive: 'bg-background',
  negative: 'bg-muted-foreground',
};

export function StatusBadge({ status }: { status?: string | null }) {
  const key = (status || 'new_enquiry') as ReservationStatus;
  const label = STATUS_LABELS[key] || String(status || 'Unknown');
  const tone = STATUS_TONE[key] || 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${TONE_CLASS[tone]}`}
      title={label}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[tone]}`} aria-hidden="true" />
      {label}
    </span>
  );
}

export function PaymentBadge({ status }: { status?: string | null }) {
  const value = status || 'unpaid';
  const label = value === 'paid' ? 'Paid' : value === 'partial' ? 'Partially paid' : 'Unpaid';
  const className =
    value === 'paid'
      ? 'border-foreground bg-foreground text-background'
      : value === 'partial'
        ? 'border-primary/40 bg-primary/10 text-foreground'
        : 'border-border bg-surface text-foreground';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${className}`}>
      {label}
    </span>
  );
}

export function formatMoney(amount: number | string | null | undefined, currency = 'USD') {
  const value = Number(amount ?? 0);
  if (!Number.isFinite(value)) return `${currency} 0`;
  try {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency,
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString('en-KE')}`;
  }
}

export function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-GB');
}

export function SkeletonRows({ rows = 6, columns = 7 }: { rows?: number; columns?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} className="border-b border-border">
          {Array.from({ length: columns }).map((__, columnIndex) => (
            <td key={columnIndex} className="px-4 py-4">
              <div
                className="h-3 animate-pulse rounded bg-surface"
                style={{ width: `${45 + ((rowIndex + columnIndex) % 4) * 12}%` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function SkeletonCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="rounded-2xl border border-border bg-white p-4">
          <div className="h-3 w-24 animate-pulse rounded bg-surface" />
          <div className="mt-3 h-7 w-16 animate-pulse rounded bg-surface" />
        </div>
      ))}
    </div>
  );
}
