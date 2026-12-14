'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Activity, ArrowRight, Clock, Heart, MapPin, ShieldCheck, Star, Users } from 'lucide-react';

import { cn } from '@/lib/utils';
import { getTourCardCopy } from '@/lib/i18n';
import { getTourCardI18n } from '@/lib/tour-card-i18n';
import { useWishlist } from '@/hooks/useWishlist';
import { PriceFrom } from '@/components/pricing/PriceFrom';
import type { TourCardMetaIcon, TourCardMetaItem } from './tour-card-meta';

export type { TourCardMetaIcon, TourCardMetaItem };

export interface TourCardProps {
  /** Detail page of the safari, excursion or package. */
  href: string;
  image: string;
  imageAlt: string;
  title: string;
  /** Small teal line above the title, e.g. the parks visited. */
  kicker?: string;
  /** Optional two-line context under the title. */
  subtitle?: string;
  /** Real guest rating only. Cards never invent one; omit when unknown. */
  rating?: number;
  /** Pre-formatted, localised duration, e.g. "3 days / 2 nights". */
  duration?: string;
  /** Real catalogue facts (activity level, minimum age, privacy, group size). */
  meta?: TourCardMetaItem[];
  /** Catalogue badge, e.g. "Popular". Never invented by the card. */
  badge?: string;
  /** Hide the wishlist heart where saving does not make sense. */
  hideSave?: boolean;
  priceAmount?: number | null;
  /** Show the small "From" prefix for starting prices. */
  priceIsFrom?: boolean;
  locale: string;
  sizes?: string;
  className?: string;
}

const META_ICONS: Record<TourCardMetaIcon, typeof Clock> = {
  clock: Clock,
  activity: Activity,
  age: Users,
  group: Users,
  private: ShieldCheck,
};

/**
 * The single card used for every safari, excursion and package on the site.
 *
 * One clear link per card: the title link stretches across the white panel and a
 * twin link covers the photo, so the whole card is clickable without nesting any
 * interactive element. The wishlist button sits above both at z-20.
 */
export function TourCard({
  href,
  image,
  imageAlt,
  title,
  kicker,
  subtitle,
  rating,
  duration,
  meta,
  badge,
  hideSave = false,
  priceAmount,
  priceIsFrom = true,
  locale,
  sizes = '(max-width: 640px) 82vw, (max-width: 1024px) 50vw, 33vw',
  className,
}: TourCardProps) {
  const copy = getTourCardCopy(locale);
  const i18n = getTourCardI18n(locale);
  const { isSaved, toggle } = useWishlist();

  const hasRating = typeof rating === 'number' && Number.isFinite(rating) && rating > 0;
  const ratingLabel = hasRating ? copy.rating.replace('{rating}', rating.toFixed(1)) : '';
  const linkLabel = copy.viewDetails.replace('{title}', title);
  const saved = isSaved(href);
  const facts = (meta ?? []).slice(0, 2);

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col rounded-2xl focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
        className,
      )}
    >
      <div className="relative aspect-[4/4.2] overflow-hidden rounded-2xl bg-surface">
        <Image
          src={image}
          alt={imageAlt}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.03]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"
        />

        {badge ? (
          <span className="absolute start-3 top-3 inline-flex max-w-[calc(100%-4.5rem)] items-center rounded-full bg-primary px-3 py-1.5 font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.08em] leading-none text-primary-foreground shadow-sm">
            <span className="truncate">{badge}</span>
          </span>
        ) : null}

        {/* Twin link: makes the photo open the same page without nesting links. */}
        <Link
          href={href}
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 z-10 outline-none"
        />
      </div>

      <div className="relative z-10 -mt-14 flex flex-1 flex-col rounded-2xl border border-border bg-white p-4 shadow-card sm:p-5">
        {hasRating ? (
          <span
            role="img"
            aria-label={ratingLabel}
            className="absolute -top-3.5 end-4 inline-flex items-center gap-1 rounded-full border border-border bg-white px-2.5 py-1 font-sans text-xs font-semibold leading-none text-foreground shadow-sm"
          >
            <Star className="h-3 w-3 fill-primary text-primary" aria-hidden="true" />
            <span className="tabular-nums" aria-hidden="true">
              {rating.toFixed(1)}
            </span>
          </span>
        ) : null}

        {kicker ? (
          <p className="flex items-center gap-1.5 text-primary">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.1em]">
              {kicker}
            </span>
          </p>
        ) : null}

        <h3
          className={cn(
            'min-h-[2.75rem] font-sans text-base font-semibold leading-snug text-foreground sm:text-[1.0625rem]',
            kicker ? 'mt-2' : 'mt-0',
          )}
        >
          <Link
            href={href}
            prefetch
            aria-label={linkLabel}
            className="line-clamp-2 rounded-sm outline-none after:absolute after:inset-0 after:content-['']"
          >
            {title}
          </Link>
        </h3>

        {subtitle ? (
          <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] font-sans text-sm leading-5 text-muted-foreground">
            {subtitle}
          </p>
        ) : null}

        <PriceFrom
          amount={priceAmount}
          locale={locale}
          variant="card"
          showFrom={priceIsFrom}
          className="mt-3"
        />

        {/* mt-auto keeps the hairline footer on the same line across a row of cards */}
        <div className="mt-auto pt-3">
          {/* At lg the cards are ~285px, so the longest facts wrap to a second line.
              A reserved two-line band keeps the hairline on the same line in every
              card of a row instead of letting each footer size to its own content. */}
          <div className="flex flex-wrap content-start items-center gap-x-3 gap-y-1.5 border-t border-border pt-3 font-sans text-xs text-muted-foreground lg:min-h-[52px]">
            {duration ? (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{duration}</span>
              </span>
            ) : null}

            {facts.map((fact) => {
              const Icon = META_ICONS[fact.icon] ?? Activity;
              return (
                <span key={`${fact.icon}-${fact.label}`} className="inline-flex min-w-0 items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{fact.label}</span>
                </span>
              );
            })}

            {/* Own line at lg: at ~285px the facts plus this CTA exceed the footer
                width on longer labels, so an inline CTA wrapped unpredictably.
                Giving it its own right-aligned line keeps every card identical
                without truncating the facts. Inline below lg, where cards are wide. */}
            <span className="ms-auto inline-flex shrink-0 items-center gap-1 font-semibold text-primary lg:basis-full lg:justify-end">
              {i18n.explore}
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>

      {/* Kept after the panel in the DOM so Tab reaches the title link first. */}
      {hideSave ? null : (
        <button
          type="button"
          data-no-glow
          onClick={() => toggle(href)}
          aria-pressed={saved}
          aria-label={(saved ? i18n.saved : i18n.save).replace('{title}', title)}
          className="absolute end-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-border/60 bg-white/95 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Heart className={cn('h-4 w-4', saved ? 'fill-primary text-primary' : 'text-foreground')} aria-hidden="true" />
        </button>
      )}
    </article>
  );
}
