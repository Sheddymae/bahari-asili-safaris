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
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-surface">
          <Image
            src={image}
            alt={imageAlt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {badge ? (
            <span className="absolute left-3 top-3 rounded-pill bg-background px-3 py-1 font-sans text-xs font-semibold text-foreground shadow-sm">
              {badge}
            </span>
          ) : null}
        </div>
        <div className="p-5 sm:p-6">
          <h3 className="font-sans text-lg font-semibold leading-snug text-foreground">
            {title}
          </h3>
          {description ? (
            <p className="mt-2 font-sans text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
          <span className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-sans text-sm font-semibold text-foreground underline decoration-border decoration-2 underline-offset-4 transition-colors group-hover:decoration-foreground">
            {ctaLabel}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </Card>
  );
}
