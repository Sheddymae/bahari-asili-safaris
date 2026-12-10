'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Container, Section, SectionHeader, TourCard } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { useSafariCatalogue } from './useSafariCatalogue';
import { getLocalizedSafari } from '@/lib/safari-content-i18n';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { resolveSafariPrice, safariStartingPrice } from '@/lib/pricing-2027';
import { getTourCardCopy } from '@/lib/i18n';
import { tourDuration } from '@/lib/format';

const fromPrice = (safari: { id: string }) => safariStartingPrice(resolveSafariPrice(safari));

export default function HomePopularSafaris() {
  const { c, locale } = useHomeCopy();
  const { safaris, safariLocale } = useSafariCatalogue(locale);
  const copy = getTourCardCopy(locale);

  const featured = useMemo(() => {
    const popular = safaris.filter((s) => s.popular && s.category !== 'long');
    const rest = safaris.filter((s) => !s.popular && s.category !== 'long');
    return [...popular, ...rest].slice(0, 4);
  }, [safaris]);

  return (
    <Section id="tours" aria-label={c.popular.title} className="border-t border-border">
      <Container>
        <SectionHeader title={c.popular.title} description={c.popular.sub} />

        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {featured.map((safari) => {
            const s = getLocalizedSafari(safari, safariLocale);
            return (
              <div key={safari.id} className="w-[78%] shrink-0 snap-start sm:w-auto">
                <TourCard
                  href={`/safaris/${safariRouteSlug(safari)}`}
                  image={s.image}
                  imageAlt={s.name}
                  title={s.name}
                  subtitle={s.parks.slice(0, 3).join(' · ')}
                  rating={safari.rating}
                  duration={tourDuration(locale, safari.days, safari.nights)}
                  priceAmount={fromPrice(safari)}
                  locale={locale}
                />
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href="/tours"
            className="inline-flex items-center justify-center rounded-full border border-border bg-white px-8 py-2.5 font-sans text-sm font-semibold text-foreground transition-colors hover:border-foreground hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {copy.seeAll}
          </Link>
        </div>
      </Container>
    </Section>
  );
}
