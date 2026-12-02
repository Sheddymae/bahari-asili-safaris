import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card } from '@/components/design-system/Card';

export interface ExcursionCardProps {
  href: string;
  image: string;
  imageAlt: string;
  title: string;
  description?: string;
  duration?: string;
  ctaLabel: string;
  /** Optional secondary action rendered as a filled button (e.g. Book). */
  onBook?: () => void;
  bookLabel?: string;
  popular?: boolean;
  popularLabel?: string;
  highlights?: string[];
  sizes?: string;
  className?: string;
}

/**
 * Shared excursion/day-trip card: image + title link to the detail page, one
 * primary CTA (view) and at most one secondary action. Replaces the duplicated
 * markup in the excursions catalogue and the tours page.
 */
export function ExcursionCard({
  href,
  image,
  imageAlt,
  title,
  description,
  duration,
  ctaLabel,
  onBook,
  bookLabel,
  popular,
  popularLabel,
  highlights,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  className,
}: ExcursionCardProps) {
  return (
    <Card className={cn('group flex h-full flex-col transition-shadow hover:shadow-card-hover', className)}>
      <Link
        href={href}
        prefetch
        aria-label={`${ctaLabel}: ${title}`}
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
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" aria-hidden="true" />
          <h3 className="absolute bottom-3 left-4 right-4 font-sans text-base font-semibold leading-snug text-white">
            {title}
          </h3>
          {duration ? (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-pill bg-background/95 px-2.5 py-1 font-sans text-xs font-semibold text-foreground backdrop-blur-sm">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {duration}
            </span>
          ) : null}
          {popular ? (
            <span className="absolute left-3 top-3 rounded-pill bg-primary px-3 py-1 font-sans text-[10px] font-semibold text-primary-foreground shadow-sm">
              {popularLabel}
            </span>
          ) : null}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        {description ? (
          <p className="font-sans text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
        {highlights?.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {highlights.map((highlight) => (
              <li
                key={highlight}
                className="rounded-pill border border-border bg-surface px-2.5 py-0.5 font-sans text-xs text-foreground"
              >
                {highlight}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row">
          <Link
            href={href}
            prefetch
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border px-4 font-sans text-sm font-semibold text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {onBook ? (
            <button
              type="button"
              onClick={onBook}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {bookLabel}
            </button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
