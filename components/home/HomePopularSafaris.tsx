'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Clock } from 'lucide-react';
import { trackConversion } from '@/components/Analytics';
import { getLocalizedSafari } from '@/lib/safari-content-i18n';
import { Card, CardBody, CardText, CardTitle, Container, Section, SectionHeader, buttonVariants } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { useSafariCatalogue } from './useSafariCatalogue';
import { safariRouteSlug } from '@/lib/safari-slugs';

export default function HomePopularSafaris({ onBook }: { onBook: (name?: string) => void }) {
  const { c, locale, unit } = useHomeCopy();
  const { safaris, safariLocale } = useSafariCatalogue(locale);
  const featured = useMemo(() => {
    const popular = safaris.filter((s) => s.popular && s.category !== 'long');
    const rest = safaris.filter((s) => !s.popular && s.category !== 'long');
    return [...popular, ...rest].slice(0, 4);
  }, [safaris]);

  return (
    <Section id="tours" aria-label={c.popular.title}>
      <Container>
        <div className="mb-10 flex flex-col gap-5 border-b border-[var(--brand-border)] pb-7 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader title={c.popular.title} description={c.popular.sub} spacing="none" />
          <Link href="/tours" className="inline-flex min-h-11 shrink-0 items-center gap-2 font-inter text-sm font-bold text-[var(--brand-primary-deep)] underline decoration-[var(--brand-primary)] decoration-2 underline-offset-4 hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)]">
            {c.popular.seeAll} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((safari) => {
            const s = getLocalizedSafari(safari, safariLocale);
            return (
              <Card key={safari.id} className="group flex min-w-0 flex-col transition-shadow duration-200 hover:shadow-card-hover">
                <Link href={`/safaris/${safariRouteSlug(safari)}`} className="relative block aspect-[4/3] overflow-hidden bg-[var(--brand-sand)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)] focus-visible:ring-inset">
                  <Image src={safari.image} alt={s.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-pill bg-[var(--brand-bg)] px-3 py-1.5 font-inter text-xs font-bold text-[var(--brand-text)] shadow-sm">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />{unit(safari.days, safari.days === 1 ? c.units.day : c.units.days)}{safari.nights > 0 && <> / {unit(safari.nights, safari.nights === 1 ? c.units.night : c.units.nights)}</>}
                  </span>
                </Link>
                <CardBody className="flex flex-1 flex-col">
                  <CardTitle>{s.name}</CardTitle>
                  <CardText className="mt-2 min-h-10">{safari.parks.slice(0, 3).join(' · ')}</CardText>
                  <div className="mt-auto flex flex-col gap-2 border-t border-[var(--brand-border)] pt-4">
                    <Link href={`/safaris/${safariRouteSlug(safari)}`} className={buttonVariants({ variant: 'primary', size: 'md' })}>
                      {c.popular.viewSafari}<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                    <button type="button" onClick={() => { trackConversion('booking_started', { location: 'popular_safari' }); onBook(s.name); }} className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-sm)] px-3 py-2 font-inter text-sm font-semibold text-[var(--brand-primary-deep)] underline decoration-[var(--brand-primary)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)] focus-visible:ring-offset-2">
                      {c.popular.requestItinerary}
                    </button>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
