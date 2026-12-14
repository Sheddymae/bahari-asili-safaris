'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Container, DestinationCard, Section, SectionHeader } from '@/components/design-system';
import { destinations } from '@/lib/destinations-data';
import { getLocalizedDestination } from '@/lib/destination-translations';
import { getExpandedLocalizedDestination } from '@/lib/expanded-destination-translations';
import { getTourCardI18n } from '@/lib/tour-card-i18n';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Locale } from '@/lib/i18n';

/**
 * Twelve-column editorial grid: one wide hero region, then three equal tiles and
 * a teal "all destinations" tile that closes the row. Only real catalogue entries
 * are rendered; a missing slug is skipped rather than replaced with filler.
 */
const LAYOUT = [
  { slug: 'tsavo', span: 'lg:col-span-3', height: 'h-60 lg:h-80' },
  { slug: 'amboseli', span: 'lg:col-span-6', height: 'h-60 lg:h-80' },
  { slug: 'mara', span: 'lg:col-span-3', height: 'h-60 lg:h-80' },
  { slug: 'taita', span: 'lg:col-span-3', height: 'h-56 lg:h-64' },
  { slug: 'lake-nakuru', span: 'lg:col-span-3', height: 'h-56 lg:h-64' },
  { slug: 'mount-kenya', span: 'lg:col-span-3', height: 'h-56 lg:h-64' },
];

export default function HomeDestinations() {
  const { locale } = useLanguage();
  const copy = getTourCardI18n(locale);
  const shortLocale = locale as Locale;

  const tiles = LAYOUT.map((slot) => {
    const destination = destinations.find((d) => d.slug === slot.slug);
    if (!destination) return null;
    const localized = getExpandedLocalizedDestination(
      getLocalizedDestination(destination, shortLocale),
      shortLocale,
    );
    return { ...slot, destination, name: localized.name, image: destination.heroImage };
  }).filter((tile): tile is NonNullable<typeof tile> => tile !== null);

  return (
    <Section aria-labelledby="home-destinations-title" className="border-t border-border">
      <Container>
        <SectionHeader
          as="h2"
          kicker={copy.destinationsKicker}
          title={<span id="home-destinations-title">{copy.destinationsTitle}</span>}
          description={copy.destinationsBody}
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
          {tiles.map((tile) => (
            <DestinationCard
              key={tile.slug}
              href={`/destinations/${tile.slug}`}
              image={tile.image}
              imageAlt={tile.name}
              name={tile.name}
              kicker={copy.travelTo}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className={`${tile.span} ${tile.height}`}
            />
          ))}

          <div className="flex flex-col justify-between rounded-2xl bg-teal p-6 lg:col-span-3">
            <div>
              <p className="font-sans text-lg font-semibold leading-tight text-white">
                {copy.readyTitle}
              </p>
              <p className="mt-2 font-sans text-sm leading-6 text-white/85">{copy.readyBody}</p>
            </div>
            <Link
              href="/destinations"
              className="mt-6 inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-white/60 px-5 py-2.5 font-sans text-sm font-semibold text-white transition-colors hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2"
            >
              {copy.allDestinations}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
