import * as React from 'react';

import { cn } from '@/lib/utils';

export type SectionTone = 'white' | 'sand' | 'soft' | 'dark';

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  tone?: SectionTone;
}

const toneClasses: Record<SectionTone, string> = {
  white: 'bg-background text-foreground',
  sand: 'bg-surface text-foreground',
  soft: 'bg-surface text-foreground',
  dark: 'bg-foreground text-background',
};

export function Section({ className, tone = 'white', ...props }: SectionProps) {
  return (
    <section
      className={cn('scroll-mt-24 py-16 md:py-24', toneClasses[tone], className)}
      {...props}
    />
  );
}
