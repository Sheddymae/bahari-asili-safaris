'use client';

import { CalendarRange, Info, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRICING_POLICY } from '@/lib/pricing-2027';
import { getPricingCopy } from '@/lib/pricing-i18n';

export function PricesPolicies({
  locale,
  className,
}: {
  locale: string;
  className?: string;
}) {
  const copy = getPricingCopy(locale);

  const policies = [
    { icon: CalendarRange, text: copy.policyLow },
    { icon: CalendarRange, text: copy.policyHigh },
    { icon: Info, text: copy.policyFestive },
    { icon: ShieldCheck, text: copy.policyChildren },
    { icon: ShieldCheck, text: copy.policyUnder3 },
    { icon: Info, text: copy.policyReturn },
    { icon: Info, text: copy.policyUsd },
    { icon: Info, text: copy.policyValidity },
  ];

  return (
    <section
      aria-labelledby="prices-policies-heading"
      className={cn('rounded-2xl border border-border bg-white p-5 sm:p-7', className)}
    >
      <div className="mb-4 flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-teal" aria-hidden="true" />
        <h2
          id="prices-policies-heading"
          className="font-sans text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
        >
          {copy.policiesTitle}
        </h2>
        <span className="ml-auto rounded-full bg-warm px-3 py-1 font-sans text-[0.6875rem] font-semibold tracking-[0.08em] text-foreground">
          {PRICING_POLICY.year}
        </span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {policies.map(({ icon: Icon, text }) => (
          <li key={text} className="flex gap-2.5 font-sans text-sm leading-6 text-muted-foreground">
            <Icon className="mt-1 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
