import { cn } from '@/lib/utils';

export interface SectionHeaderProps {
  title: string;
  description?: string;
  align?: 'start' | 'center';
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}

export function SectionHeader({
  title,
  description,
  align = 'start',
  as: Heading = 'h2',
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'mb-10 max-w-3xl',
        align === 'center' && 'mx-auto text-center',
        className
      )}
    >
      <Heading
        className={cn(
          'font-poppins text-3xl font-bold leading-tight tracking-tight text-[var(--brand-text)] sm:text-4xl lg:text-5xl',
          align === 'center' && 'mx-auto'
        )}
      >
        {title}
      </Heading>
      {description ? (
        <p className="mt-4 font-inter text-base leading-relaxed text-[var(--brand-text-muted)]">
          {description}
        </p>
      ) : null}
    </div>
  );
}
