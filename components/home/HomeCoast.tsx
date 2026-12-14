'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plane } from 'lucide-react';
import { excursions, type Excursion } from '@/lib/tours-data';
import { CardRail, Container, Section, SectionHeader, TourCard } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { getExcursionPriceById, excursionStartingPrice } from '@/lib/pricing-2027';
import { getLocalizedExcursion, type SupportedLocale } from '@/lib/excursion-content-i18n';
import { getTourCardCopy } from '@/lib/i18n';
import { excursionCardMeta } from '@/components/design-system/tour-card-meta';

const fromPrice = (excursion: { id: string }) =>
  excursionStartingPrice(getExcursionPriceById(excursion.id));

const FEATURED_IDS = [
  'safari-blu-mida',
  'dolphin-turtle-swim',
  'malindi-tour',
  'gede-ruins',
  'isola-amore',
  'sunset-dhow-cruise',
];
const CARD_COUNT = 6;
const STATIC_AVAILABLE = excursions.filter((e) => !e.id.startsWith('safari-blu-'));

export default function HomeCoast() {
  const { c, locale } = useHomeCopy();
  const copy = getTourCardCopy(locale);
  const [available, setAvailable] = useState<Excursion[]>(STATIC_AVAILABLE);

  useEffect(() => {
    let active = true;
    fetch('/api/excursions')
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.excursions) && data.excursions.length) {
          setAvailable(data.excursions as Excursion[]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const byId = new Map(available.map((e) => [e.id, e]));
  const featured = [
    ...FEATURED_IDS.map((id) => byId.get(id)).filter((e): e is Excursion => Boolean(e)),
    ...available.filter((e) => !FEATURED_IDS.includes(e.id)),
  ].slice(0, CARD_COUNT);

  return (
    <Section id="excursions" className="border-t border-border">
      <Container>
        <SectionHeader title={c.coast.title} description={c.coast.sub} />

        <CardRail label={c.coast.title} locale={locale}>
          {featured.map((excursion) => {
            const content = getLocalizedExcursion(excursion, locale as SupportedLocale);
            const { badge, meta } = excursionCardMeta(excursion, locale);
            return (
              <TourCard
                key={excursion.id}
                href={`/excursions/${excursion.id}`}
                image={excursion.image}
                imageAlt={content.name}
                kicker={content.startingLocation || content.duration}
                title={content.name}
                subtitle={content.description}
                duration={content.duration}
                meta={meta}
                badge={badge}
                priceAmount={fromPrice(excursion)}
                locale={locale}
              />
            );
          })}
        </CardRail>

        <div className="mt-10 flex justify-center">
          <Link
            href="/excursions"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-8 py-2.5 font-sans text-sm font-semibold text-foreground transition-colors hover:border-foreground hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {copy.seeAll}
          </Link>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-6 rounded-2xl border border-border bg-white p-6 sm:p-8 lg:flex-row lg:items-center lg:p-10">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Plane className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block font-sans text-base font-semibold text-foreground">
                {c.coast.transfersTitle}
              </span>
              <span className="mt-1 block break-words font-sans text-sm leading-6 text-muted-foreground">
                {c.coast.transfersBody}
              </span>
            </div>
          </div>
          <Link
            href="/transfers"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-accent px-7 py-3 font-sans text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:self-auto"
          >
            {c.coast.seeTransfers}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </Section>
  );
}
