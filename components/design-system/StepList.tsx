import * as React from 'react';

import { cn } from '@/lib/utils';

export interface Step {
  title: string;
  body: string;
}

export interface StepListProps {
  steps: Step[];
  /** Accessible name for the ordered list. */
  ariaLabel?: string;
  className?: string;
}

/**
 * Numbered, ordered process steps. Renders a real `<ol>` so the sequence is
 * conveyed to assistive technology, with large visible step numbers.
 */
export function StepList({ steps, ariaLabel, className }: StepListProps) {
  return (
    <ol
      role="list"
      aria-label={ariaLabel}
      className={cn('grid list-none gap-5 md:grid-cols-2 lg:grid-cols-4', className)}
    >
      {steps.map((step, index) => (
        <li
          key={`${index}-${step.title}`}
          className="flex h-full flex-col rounded-2xl border border-border bg-background p-6 shadow-card"
        >
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary font-sans text-base font-semibold text-primary-foreground"
          >
            {index + 1}
          </span>
          <h3 className="mt-5 font-sans text-lg font-semibold leading-snug text-foreground">
            <span className="sr-only">{`Step ${index + 1}: `}</span>
            {step.title}
          </h3>
          <p className="mt-2 font-sans text-sm leading-relaxed text-muted-foreground">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
