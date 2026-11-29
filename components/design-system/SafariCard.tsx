import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system/Card';

export interface SafariCardProps {
  href: string;
  image: string;
  imageAlt: string;
  title: string;
  description?: string;
  ctaLabel: string;
  badge?: string;
  sizes?: string;
  className?: string;
}

export function SafariCard({
  href,
  image,
  imageAlt,
  title,
  description,
  ctaLabel,
  badge,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  className,
}: SafariCardProps) {
  return (
    <Card className={cn('group transition-shadow hover:shadow-card-hover', className)}>
      <Link
        href={href}
        prefetch
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)] focus-visible:ring-inset"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-[var(--brand-sand)]">
          <Image
            src={image}
            alt={imageAlt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {badge ? (
            <span className="absolute left-3 top-3 rounded-pill bg-[var(--brand-bg)] px-3 py-1 font-inter text-xs font-semibold text-[var(--brand-text)] shadow-sm">
              {badge}
            </span>
          ) : null}
        </div>
        <div className="p-5 sm:p-6">
          <h3 className="font-poppins text-lg font-bold leading-snug text-[var(--brand-text)]">
            {title}
          </h3>
          {description ? (
            <p className="mt-2 font-inter text-sm leading-relaxed text-[var(--brand-text-muted)]">
              {description}
            </p>
          ) : null}
          <span className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-inter text-sm font-semibold text-[var(--brand-primary-deep)] underline decoration-[var(--brand-primary)] decoration-2 underline-offset-4">
            {ctaLabel}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </Card>
  );
}
