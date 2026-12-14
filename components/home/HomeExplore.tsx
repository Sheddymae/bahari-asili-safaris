'use client';

import { Container, DestinationCard, Section, SectionHeader } from '@/components/design-system';
import { getTourCardI18n } from '@/lib/tour-card-i18n';
import { useLanguage } from '@/contexts/LanguageContext';

/**
 * Four wayfinding tiles for the pages people actually need next. Labels come
 * from the existing navigation dictionary, so no new copy is invented here.
 */
const TILES = [
  { href: '/about', labelKey: 'about', image: '/images/gallery/coast-beach.png' },
  { href: '/tours', labelKey: 'tours', image: '/images/gallery/safari-gamedrive.png' },
  { href: '/destinations', labelKey: 'destinations', image: '/images/gallery/safari-sunset.png' },
  { href: '/contact', labelKey: 'contact', image: '/images/gallery/lodge-dining.png' },
] as const;

export default function HomeExplore() {
  const { t, locale } = useLanguage();
  const copy = getTourCardI18n(locale);

  return (
    <Section aria-labelledby="home-explore-title" className="border-t border-border">
      <Container>
        <SectionHeader
          as="h2"
          kicker={copy.exploreKicker}
          title={<span id="home-explore-title">{copy.exploreTitle}</span>}
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TILES.map((tile) => {
            const label = t.nav[tile.labelKey];
            return (
              <DestinationCard
                key={tile.href}
                href={tile.href}
                image={tile.image}
                imageAlt={label}
                name={label}
                kicker={copy.exploreKicker}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="h-52 sm:h-56"
              />
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
