'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MapPin, ArrowRight, Compass, Globe2 } from 'lucide-react';

import PageShell from '@/components/PageShell';
import AnimateOnScroll from '@/components/AnimateOnScroll';
import { destinations } from '@/lib/destinations-data';
import { getLocalizedDestination } from '@/lib/destination-translations';
import { getExpandedLocalizedDestination } from '@/lib/expanded-destination-translations';
import { destinationPageLabels } from '@/lib/destination-page-i18n';
import { useLanguage } from '@/contexts/LanguageContext';
import { SectionHeader } from '@/components/design-system';

function staggerDelay(index: number) {
  return Math.min(index * 60, 360);
}

export default function DestinationsPage() {
  const { t, locale } = useLanguage();
  const pageLabels = destinationPageLabels[locale];
  const featured = destinations[0];

  return (
    <PageShell>
      <main className="min-h-screen bg-background">
        {/* ===== HERO SECTION ===== */}
        <section className="relative bg-teal overflow-hidden">
          <div className="absolute inset-0 bg-[url('/images/safaris/safari-experience-tsavo.jpg')] bg-cover bg-center opacity-20" aria-hidden="true" />
          <div className="relative container-premium section-lg">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-sans text-xs font-semibold tracking-widest text-white/80 backdrop-blur-sm mb-4">
                <Compass className="h-4 w-4 text-white/70" />
                {t.destinationsPage.label}
              </span>
              <h1 className="font-sans font-semibold text-white leading-[1.05] mb-4">
                {t.destinationsPage.title}
              </h1>
              <p className="font-sans text-white/80 text-lg leading-relaxed mb-8 max-w-lg">
                {t.destinationsPage.description}
              </p>
              <a
                href="#destination-grid"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 px-7 py-3.5 font-sans text-[0.9375rem] font-semibold text-white transition-colors hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2"
              >
                {t.destinationsPage.explore} <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:max-w-md lg:justify-self-end">
              <div className="bg-warm p-6 rounded-xl border border-border shadow-sm">
                <Globe2 className="mb-3 h-5 w-5 text-teal" />
                <p className="font-sans text-2xl font-semibold text-foreground">{destinations.length}</p>
                <p className="mt-1 font-sans text-xs text-muted-foreground">{t.destinationsPage.label}</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-border shadow-sm">
                <MapPin className="mb-3 h-5 w-5 text-teal" />
                <p className="font-sans text-xl font-semibold leading-tight text-foreground">{pageLabels.regionFallback}</p>
                <p className="mt-1 font-sans text-xs text-muted-foreground">{t.destinationsPage.description}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ===== DESTINATION GRID ===== */}
        <section id="destination-grid" className="section-lg border-t border-border">
          <div className="container-premium">
            <SectionHeader title={t.destinationsPage.title} description={t.destinationsPage.description} />

            <div className="grid gap-8 lg:grid-cols-4 lg:grid-rows-2">
              {/* Featured destination - spans 2 columns */}
              {destinations[0] && (
                <article
                  key={destinations[0].slug}
                  className="lg:col-span-2 lg:row-span-2 group relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary hover:shadow-lg"
                >
                  <div className="relative h-[320px] lg:h-[520px] overflow-hidden">
                    <Link href={`/destinations/${destinations[0].slug}`} prefetch className="block h-full w-full">
                      <Image
                        src={destinations[0].heroImage}
                        alt={destinations[0].name}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors" />
                      <div className="absolute top-6 left-6">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3 py-1 font-sans text-[10px] font-semibold text-white">
                          <Globe2 className="h-3 w-3" />
                          {destinations[0].country || pageLabels.regionFallback}
                        </span>
                      </div>
                      <div className="absolute bottom-6 left-6 right-6">
                        <h3 className="font-sans font-semibold text-xl text-white leading-tight mb-2">{destinations[0].name}</h3>
                        <p className="font-sans text-sm text-white/90 leading-relaxed line-clamp-3">{destinations[0].region || ''}</p>
                      </div>
                    </Link>
                  </div>
                  <div className="p-6 pt-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-sans font-semibold text-lg text-foreground">{destinations[0].name}</h3>
                      <Link
                        href={`/destinations/${destinations[0].slug}`}
                        className="text-sm font-semibold text-teal hover:text-primary transition-colors"
                      >
                        Explore <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6 line-clamp-2">{destinations[0].region || ''}</p>
                    <Link
                      href={`/destinations/${destinations[0].slug}`}
                      className="btn-pill btn-pill-teal w-full flex items-center justify-center gap-2"
                    >
                      Explore destination <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              )}

              {/* Supporting destination cards */}
              {destinations.slice(1, 6).map((d, i) => {
                const content = getExpandedLocalizedDestination(getLocalizedDestination(d, locale), locale);
                return (
                  <AnimateOnScroll key={d.slug} direction="up" delay={staggerDelay(i)}>
                    <article className="group relative overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-md">
                      <div className="relative h-[200px] overflow-hidden">
                        <Link href={`/destinations/${d.slug}`} prefetch className="block h-full w-full">
                          <Image
                            src={d.heroImage}
                            alt={content.name}
                            fill
                            sizes="(max-width: 640px) 100vw, 25vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black/15 group-hover:bg-black/25 transition-colors" />
                          <div className="absolute top-4 left-4">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground shadow-sm">
                              <Globe2 className="h-3 w-3 text-muted-foreground" />
                              {d.country || pageLabels.regionFallback}
                            </span>
                          </div>
                        </Link>
                      </div>
                      <div className="p-5">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-sans font-semibold text-base text-foreground">{content.name}</h3>
                          <Link
                            href={`/destinations/${d.slug}`}
                            className="text-xs font-semibold text-teal hover:text-primary transition-colors"
                          >
                            Explore <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                        <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">{content.tagline}</p>
                        <Link
                          href={`/destinations/${d.slug}`}
                          className="btn-pill btn-pill-teal w-full flex items-center justify-center gap-2 text-xs"
                        >
                          Explore destination <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </article>
                  </AnimateOnScroll>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
