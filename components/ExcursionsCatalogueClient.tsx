'use client';

import Image from 'next/image';
import { ArrowRight, Waves, Leaf, Landmark, Compass } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Excursion } from '@/lib/tours-data';
import { getLocalizedExcursion, type SupportedLocale } from '@/lib/excursion-content-i18n';
import { getExcursionPriceById, excursionStartingPrice } from '@/lib/pricing-2027';
import { TourCard, excursionCardMeta } from '@/components/design-system';

function fromPrice(excursion: { id: string }): number | null {
  return excursionStartingPrice(getExcursionPriceById(excursion.id));
}

export default function ExcursionsCatalogueClient({ excursions }: { excursions: Excursion[] }) {
  const { t, locale } = useLanguage();
  const categoryLabel: Record<string, string> = {
    marine: t.excursions.marineCategory,
    nature: t.excursions.natureCategory,
    culture: t.excursions.cultureCategory,
  };
  const categoryIcon = {
    marine: Waves,
    nature: Leaf,
    culture: Landmark,
  } as const;
  const featured = excursions[0];

  return (
    <PageShell>
      <main className="min-h-screen bg-background">
        {/* ===== HERO SECTION ===== */}
        <section className="relative bg-teal overflow-hidden">
          {featured && (
            <div className="absolute inset-0 -z-10">
              <Image
                src={featured.image}
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover opacity-20"
              />
            </div>
          )}
          <div className="relative container-premium section-lg">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-sans text-xs font-semibold tracking-widest text-white/80 backdrop-blur-sm mb-4">
                <Compass className="h-4 w-4 text-white/70" />
                {t.nav.excursions}
              </span>
              <h1 className="font-sans font-semibold text-white leading-[1.05] mb-4">
                {t.excursions.title}
              </h1>
              <p className="font-sans text-white/80 text-lg leading-relaxed mb-8 max-w-lg">
                {t.excursions.subtitle}
              </p>
              <a href="#excursion-grid" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 px-7 py-3.5 font-sans text-[0.9375rem] font-semibold text-white transition-colors hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2">
                {t.nav.excursions} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-4 sm:gap-6 lg:max-w-md lg:justify-self-end">
              {(['marine', 'nature', 'culture'] as const).map((category) => {
                const Icon = categoryIcon[category];
                return (
                  <div key={category} className="bg-warm p-6 rounded-xl border border-border shadow-sm flex flex-col items-start">
                    <Icon className="mb-3 h-5 w-5 text-teal" />
                    <p className="font-sans text-xs font-semibold leading-5 text-foreground">{categoryLabel[category]}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== EXCURSION GRID ===== */}
        <section id="excursion-grid" className="section-lg border-t border-border">
          <div className="container-premium">
            {excursions.length === 0 ? (
              <div className="rounded-xl border border-border bg-white p-12 text-center shadow-sm">
                <Compass className="mx-auto h-8 w-8 text-teal mb-4" />
                <p className="font-sans text-lg font-semibold text-foreground">{t.excursions.title}</p>
                <p className="mt-2 font-sans text-sm text-muted-foreground">{t.excursions.subtitle}</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {excursions.map((e) => {
                  const content = getLocalizedExcursion(e, locale as SupportedLocale);
                  const { badge, meta } = excursionCardMeta(e, locale);
                  return (
                    <TourCard
                      key={e.id}
                      href={`/excursions/${e.id}`}
                      image={e.image}
                      imageAlt={content.name}
                      kicker={content.startingLocation || content.duration}
                      title={content.name}
                      subtitle={content.description}
                      duration={content.duration}
                      meta={meta}
                      badge={badge}
                      priceAmount={fromPrice(e)}
                      locale={locale}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </PageShell>
  );
}
