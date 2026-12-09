'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Clock } from 'lucide-react';
import { trackConversion } from '@/components/Analytics';
import { getLocalizedSafari } from '@/lib/safari-content-i18n';
import { Container, Section, SectionHeader } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { useSafariCatalogue } from './useSafariCatalogue';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { resolveSafariPrice, safariStartingPrice } from '@/lib/pricing-2027';
import { PriceFrom } from '@/components/pricing/PriceFrom';

const fromPrice = (safari: { id: string }) => safariStartingPrice(resolveSafariPrice(safari));

export default function HomePopularSafaris({ onBook }: { onBook: (name?: string) => void }) {
  const { c, locale, unit } = useHomeCopy();
  const { safaris, safariLocale } = useSafariCatalogue(locale);
  const featured = useMemo(() => {
    const popular = safaris.filter((s) => s.popular && s.category !== 'long');
    const rest = safaris.filter((s) => !s.popular && s.category !== 'long');
    return [...popular, ...rest].slice(0, 4);
  }, [safaris]);

  return (
    <Section id="tours" aria-label={c.popular.title} className="border-t border-border pt-12">
      <Container>
        <div className="mb-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <SectionHeader title={c.popular.title} description={c.popular.sub} spacing="none" />
          <Link
            href="/tours"
            className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-teal"
          >
            {c.popular.seeAll} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        {/* Asymmetric grid: 1 featured large card (2/3) + 3 smaller supporting cards (1/3 each) */}
        <div className="grid gap-8 lg:grid-cols-4 lg:grid-rows-2">
          {/* Featured card - spans 2 columns x 2 rows */}
          {featured[0] && (
            <article
              key={featured[0].id}
              className="lg:col-span-2 lg:row-span-2 group relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary hover:shadow-lg"
            >
              <div className="relative h-[320px] lg:h-[520px] overflow-hidden">
                <Image
                  src={getLocalizedSafari(featured[0], safariLocale).image}
                  alt={getLocalizedSafari(featured[0], safariLocale).name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors" />
                <div className="absolute top-6 left-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3 py-1 font-sans text-[10px] font-semibold text-white">
                    <Clock className="h-3 w-3" />
                    {unit(
                      featured[0].days,
                      featured[0].days === 1 ? c.units.day : c.units.days,
                    )}
                    {featured[0].nights > 0 && (
                      <>
                        /{' '}
                        {unit(
                          featured[0].nights,
                          featured[0].nights === 1 ? c.units.night : c.units.nights,
                        )}
                      </>
                    )}
                  </span>
                </div>
                <div className="absolute bottom-6 left-6 right-6">
                  <h3 className="font-sans font-semibold text-xl text-white leading-tight mb-2">
                    {getLocalizedSafari(featured[0], safariLocale).name}
                  </h3>
                  <p className="font-sans text-sm text-white/90 leading-relaxed line-clamp-3">
                    {getLocalizedSafari(featured[0], safariLocale).parks.slice(0, 3).join(' · ')}
                  </p>
                </div>
              </div>
              <div className="p-6 pt-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-sans font-semibold text-lg text-foreground">{getLocalizedSafari(featured[0], safariLocale).name}</h3>
                  <Link
                    href={`/safaris/${safariRouteSlug(featured[0])}`}
                    className="text-sm font-semibold text-teal hover:text-primary transition-colors"
                  >
                    View details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6 line-clamp-2">
                  {getLocalizedSafari(featured[0], safariLocale).parks.slice(0, 3).join(' · ')}
                </p>
                <PriceFrom amount={fromPrice(featured[0])} locale={safariLocale} className="mb-4" />
                <div className="flex flex-col gap-3">
                  <Link
                    href={`/safaris/${safariRouteSlug(featured[0])}`}
                    className="btn-pill btn-pill-orange w-full flex items-center justify-center gap-2"
                  >
                    Book this safari <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => { trackConversion('booking_started', { location: 'popular_safari' }); onBook(getLocalizedSafari(featured[0], safariLocale).name); }}
                    className="btn-pill btn-pill-outline w-full flex items-center justify-center gap-2"
                  >
                    Request itinerary
                  </button>
                </div>
              </div>
            </article>
          )}

          {/* Supporting cards - 3 smaller cards */}
          {featured.slice(1, 4).map((safari) => {
            const s = getLocalizedSafari(safari, safariLocale);
            return (
              <article
                key={safari.id}
                className="group relative overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-md"
              >
                <div className="relative h-[200px] overflow-hidden">
                  <Image
                    src={s.image}
                    alt={s.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/15 group-hover:bg-black/25 transition-colors" />
                  <div className="absolute top-4 left-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground shadow-sm">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      {unit(
                        safari.days,
                        safari.days === 1 ? c.units.day : c.units.days,
                      )}
                      {safari.nights > 0 && (
                        <>
                          /{' '}
                          {unit(
                            safari.nights,
                            safari.nights === 1 ? c.units.night : c.units.nights,
                          )}
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-sans font-semibold text-base text-foreground mb-2">{s.name}</h3>
                  <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">
                    {safari.parks.slice(0, 3).join(' · ')}
                  </p>
                  <PriceFrom amount={fromPrice(safari)} locale={safariLocale} size="sm" className="mb-4" />
                  <div className="flex flex-col gap-2">
                    <Link
                      href={`/safaris/${safariRouteSlug(safari)}`}
                      className="btn-pill btn-pill-orange w-full flex items-center justify-center gap-2 text-xs"
                    >
                      Book this safari <ArrowRight className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => { trackConversion('booking_started', { location: 'popular_safari' }); onBook(s.name); }}
                      className="btn-pill btn-pill-outline w-full flex items-center justify-center gap-2 text-xs"
                    >
                      Request itinerary
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
