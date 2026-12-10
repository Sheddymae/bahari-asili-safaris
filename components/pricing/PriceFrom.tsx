'use client';

import { cn } from '@/lib/utils';
import { formatUsd } from '@/lib/pricing-2027';
import { getPricingCopy } from '@/lib/pricing-i18n';
import { getTourCardCopy } from '@/lib/i18n';

/**
 * "From $X per person" - the single price unit used on safari and excursion
 * cards. Renders nothing when the source value is missing, so a card can never
 * show "$0" or a text value formatted as money.
 *
 * `variant="inline"` is the compact card style: a small muted "From", the
 * amount in bold tabular figures and "/person" after it.
 */
export function PriceFrom({
  amount,
  locale,
  className,
  size = 'md',
  variant = 'default',
  showFrom = true,
}: {
  amount: number | null | undefined;
  locale: string;
  className?: string;
  size?: 'sm' | 'md';
  variant?: 'default' | 'inline';
  /** Inline variant only: drop the "From" prefix for fixed prices. */
  showFrom?: boolean;
}) {
  const price = formatUsd(amount);
  if (!price) return null;

  if (variant === 'inline') {
    const card = getTourCardCopy(locale);
    return (
      <p className={cn('flex flex-wrap items-baseline gap-x-1 font-sans', className)}>
        {showFrom ? (
          <span className="text-xs leading-none text-muted-foreground">{card.from}</span>
        ) : null}
        <span className="text-lg font-semibold leading-none tracking-tight text-foreground tabular-nums">
          {price}
        </span>
        <span className="text-xs leading-none text-muted-foreground">/{card.perPerson}</span>
      </p>
    );
  }

  const copy = getPricingCopy(locale);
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
