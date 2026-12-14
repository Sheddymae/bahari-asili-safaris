'use client';

import { MapPin, ArrowRight, Compass, Globe2 } from 'lucide-react';

import PageShell from '@/components/PageShell';
import { destinations } from '@/lib/destinations-data';
import { getLocalizedDestination } from '@/lib/destination-translations';
import { getExpandedLocalizedDestination } from '@/lib/expanded-destination-translations';
import { destinationPageLabels } from '@/lib/destination-page-i18n';
import { useLanguage } from '@/contexts/LanguageContext';
import { DestinationCard, SectionHeader } from '@/components/design-system';
import { getTourCardI18n } from '@/lib/tour-card-i18n';

export default function DestinationsPage() {
  const { t, locale } = useLanguage();
  const pageLabels = destinationPageLabels[locale];
  const cardCopy = getTourCardI18n(locale);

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

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {destinations.map((d) => {
                const content = getExpandedLocalizedDestination(getLocalizedDestination(d, locale), locale);
                return (
                  <DestinationCard
                    key={d.slug}
                    href={`/destinations/${d.slug}`}
                    image={d.heroImage}
                    imageAlt={content.name}
                    name={content.name}
                    kicker={cardCopy.travelTo}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="h-56 lg:h-64"
                  />
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
