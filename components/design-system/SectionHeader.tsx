import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface SectionHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Small uppercase teal line above the title. */
  kicker?: ReactNode;
  align?: 'start' | 'center';
  as?: 'h1' | 'h2' | 'h3';
  /** `none` drops the default bottom margin, for headers placed inside a row. */
  spacing?: 'default' | 'none';
  className?: string;
}

export function SectionHeader({
  title,
  description,
  kicker,
  align = 'start',
  as: Heading = 'h2',
  spacing = 'default',
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'max-w-3xl',
        align === 'center' && 'mx-auto text-center',
        spacing === 'default' && 'mb-10',
        className
      )}
    >
      {kicker ? (
        <p
          className={cn(
            'mb-3 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-primary',
            align === 'center' && 'mx-auto'
          )}
        >
          {kicker}
        </p>
      ) : null}
      <Heading
        className={cn(
          'font-sans text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl',
          align === 'center' && 'mx-auto'
        )}
      >
        {title}
      </Heading>
      {description ? (
        <p className="mt-4 font-sans text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
