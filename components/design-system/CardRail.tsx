'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { getTourCardI18n } from '@/lib/tour-card-i18n';

export interface CardRailProps {
  /** Cards, usually `<TourCard />`. Each child gets one rail slot. */
  children: React.ReactNode;
  /** Accessible name of the rail, e.g. the section title. */
  label: string;
  /** Active language, used for the arrow labels. */
  locale: string;
  className?: string;
}

/**
 * Scroll-snap rail used by the home sections.
 *
 * On phones each card takes 82% of the width so the next one peeks in; from `sm`
 * it becomes two cards and from `lg` three. Desktop gets prev/next buttons that
 * hide themselves at either end, and all scrolling is direction-aware so the
 * arrows do the right thing in Arabic.
 */
export function CardRail({ children, label, locale, className }: CardRailProps) {
  const copy = getTourCardI18n(locale);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState({ start: true, end: false });

  const measure = React.useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const offset = Math.abs(el.scrollLeft);
    setEdges({ start: offset <= 4, end: max <= 4 || offset >= max - 4 });
  }, []);

  React.useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [measure]);

  const scroll = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: direction * el.clientWidth * 0.85 * (rtl ? -1 : 1), behavior: 'smooth' });
  };

  const arrowClass =
    'absolute top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white text-foreground shadow-card transition-opacity hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:flex';

  return (
    <div role="group" aria-label={label} className={cn('relative', className)}>
      <div
        ref={scrollerRef}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {React.Children.map(children, (child) => (
          <div className="w-[82%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)]">
            {child}
          </div>
        ))}
      </div>

      <button
        type="button"
        data-no-glow
        onClick={() => scroll(-1)}
        aria-label={copy.railPrev}
        className={cn(
          arrowClass,
          '-start-4 2xl:-start-14',
          edges.start && 'pointer-events-none opacity-0',
        )}
      >
        <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
      </button>

      <button
        type="button"
        data-no-glow
        onClick={() => scroll(1)}
        aria-label={copy.railNext}
        className={cn(
          arrowClass,
          '-end-4 2xl:-end-14',
          edges.end && 'pointer-events-none opacity-0',
        )}
      >
        <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );
}
