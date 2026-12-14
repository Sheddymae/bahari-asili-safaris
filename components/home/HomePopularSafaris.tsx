'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { CardRail, Container, Section, SectionHeader, TourCard } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { useSafariCatalogue } from './useSafariCatalogue';
import { getLocalizedSafari } from '@/lib/safari-content-i18n';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { resolveSafariPrice, safariStartingPrice } from '@/lib/pricing-2027';
import { getTourCardCopy } from '@/lib/i18n';
import { tourDuration } from '@/lib/format';
import { safariCardMeta } from '@/components/design-system/tour-card-meta';

const fromPrice = (safari: { id: string }) => safariStartingPrice(resolveSafariPrice(safari));

const CARD_COUNT = 6;

export default function HomePopularSafaris() {
  const { c, locale } = useHomeCopy();
  const { safaris, safariLocale } = useSafariCatalogue(locale);
  const copy = getTourCardCopy(locale);

  const featured = useMemo(() => {
    const popular = safaris.filter((s) => s.popular && s.category !== 'long');
    const rest = safaris.filter((s) => !s.popular && s.category !== 'long');
    return [...popular, ...rest].slice(0, CARD_COUNT);
  }, [safaris]);

  return (
    <Section id="tours" aria-label={c.popular.title} className="border-t border-border">
      <Container>
        <SectionHeader title={c.popular.title} description={c.popular.sub} />

        <CardRail label={c.popular.title} locale={locale}>
          {featured.map((safari) => {
            const s = getLocalizedSafari(safari, safariLocale);
            const { badge, meta } = safariCardMeta(safari, locale);
            return (
              <TourCard
                key={safari.id}
                href={`/safaris/${safariRouteSlug(safari)}`}
                image={s.image}
                imageAlt={s.name}
                kicker={safari.parks.slice(0, 3).join(' · ')}
                title={s.name}
                subtitle={s.tagline}
                rating={safari.rating}
                duration={tourDuration(locale, safari.days, safari.nights)}
                meta={meta}
                badge={badge}
                priceAmount={fromPrice(safari)}
                locale={locale}
              />
            );
          })}
        </CardRail>

        <div className="mt-10 flex justify-center">
          <Link
            href="/tours"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-8 py-2.5 font-sans text-sm font-semibold text-foreground transition-colors hover:border-foreground hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {copy.seeAll}
          </Link>
        </div>
      </Container>
    </Section>
  );
}
