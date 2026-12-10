import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock, Star } from 'lucide-react';

import { cn } from '@/lib/utils';
import { getTourCardCopy } from '@/lib/i18n';
import { PriceFrom } from '@/components/pricing/PriceFrom';

export interface TourCardProps {
  /** Detail page of the safari, excursion or package. */
  href: string;
  image: string;
  imageAlt: string;
  title: string;
  /** Optional one-line context under the title (e.g. parks visited). */
  subtitle?: string;
  /** Real guest rating only. Cards never invent one; omit when unknown. */
  rating?: number;
  /** Pre-formatted, localised duration, e.g. "3 days / 2 nights". */
  duration?: string;
  priceAmount?: number | null;
  /** Show the small "From" prefix for starting prices. */
  priceIsFrom?: boolean;
  locale: string;
  sizes?: string;
  className?: string;
}

/**
 * The single card used for every safari, excursion and package on the site.
 *
 * The whole card is one link (one focus target); the round arrow is decorative
 * inside it. Pills and the arrow use logical properties so Arabic mirrors.
 */
export function TourCard({
  href,
  image,
  imageAlt,
  title,
  subtitle,
  rating,
  duration,
  priceAmount,
  priceIsFrom = true,
  locale,
  sizes = '(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 25vw',
  className,
}: TourCardProps) {
  const copy = getTourCardCopy(locale);
  const hasRating = typeof rating === 'number' && Number.isFinite(rating) && rating > 0;
  const ratingLabel = hasRating ? copy.rating.replace('{rating}', rating.toFixed(1)) : '';
  const linkLabel = copy.viewDetails.replace('{title}', title);

  return (
    <article className={cn('h-full', className)}>
      <Link
        href={href}
        prefetch
        aria-label={linkLabel}
        className="group flex h-full flex-col rounded-2xl border border-border bg-white p-2 transition-[border-color,box-shadow] duration-300 hover:border-foreground/20 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface">
          <Image
            src={image}
            alt={imageAlt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />

          {duration ? (
            <span className="absolute start-3 top-3 inline-flex max-w-[calc(100%-4.5rem)] items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 font-sans text-xs font-medium leading-none text-white backdrop-blur-sm">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{duration}</span>
            </span>
          ) : null}

          {hasRating ? (
            <span
              role="img"
              aria-label={ratingLabel}
              className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 font-sans text-xs font-semibold leading-none text-white backdrop-blur-sm"
            >
              <span className="tabular-nums" aria-hidden="true">
                {rating.toFixed(1)}
              </span>
              <Star className="h-3 w-3 fill-white text-white" aria-hidden="true" />
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 items-start justify-between gap-3 px-2 pb-1 pt-4">
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 font-sans text-base font-medium leading-snug text-foreground">
              {title}
            </h3>
            {subtitle ? (
              <p className="mt-1 line-clamp-1 font-sans text-xs leading-5 text-muted-foreground">
                {subtitle}
              </p>
            ) : null}
            <PriceFrom
              amount={priceAmount}
              locale={locale}
              variant="inline"
              showFrom={priceIsFrom}
              className="mt-2"
            />
          </div>

          <span
            aria-hidden="true"
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-colors duration-300 group-hover:bg-primary"
          >
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </span>
        </div>
      </Link>
    </article>
  );
}
