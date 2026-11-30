import * as React from 'react';

import { cn } from '@/lib/utils';

export type SectionTone = 'white' | 'sand' | 'soft' | 'dark';

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  tone?: SectionTone;
}

const toneClasses: Record<SectionTone, string> = {
  white: 'bg-[var(--brand-bg)] text-[var(--brand-text)]',
  sand: 'bg-[var(--brand-sand)] text-[var(--brand-text)]',
  soft: 'bg-[var(--brand-surface-soft)] text-[var(--brand-text)]',
  dark: 'bg-ink-950 text-white',
};

export function Section({ className, tone = 'white', ...props }: SectionProps) {
  return (
    <section
      className={cn('scroll-mt-24 py-20 md:py-28', toneClasses[tone], className)}
      {...props}
    />
  );
}
