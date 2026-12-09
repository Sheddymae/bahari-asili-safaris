'use client';

import { cn } from '@/lib/utils';
import { formatUsd } from '@/lib/pricing-2027';
import { getPricingCopy } from '@/lib/pricing-i18n';

/**
 * "From $X per person" - the single price unit used on safari and excursion
 * cards. Renders nothing when the source value is missing, so a card can never
 * show "$0" or a text value formatted as money.
 */
export function PriceFrom({
  amount,
  locale,
  className,
  size = 'md',
}: {
  amount: number | null | undefined;
  locale: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const copy = getPricingCopy(locale);
  const price = formatUsd(amount);
  if (!price) return null;

  const [before, after] = copy.fromPrice.split('{price}');

  return (
    <p className={cn('flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 font-sans', className)}>
      <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        {before.trim()}
      </span>
      <span
        className={cn(
          'font-semibold leading-none tracking-tight text-foreground tabular-nums',
          size === 'sm' ? 'text-lg' : 'text-xl',
        )}
      >
        {price}
      </span>
      <span className="text-xs text-muted-foreground">{after.trim()}</span>
    </p>
  );
}
