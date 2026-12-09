'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Clock, ArrowRight, Waves, Leaf, Landmark, Compass } from 'lucide-react';
import PageShell from '@/components/PageShell';
import AnimateOnScroll from '@/components/AnimateOnScroll';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Excursion } from '@/lib/tours-data';
import { getLocalizedExcursion, type SupportedLocale } from '@/lib/excursion-content-i18n';
import { getExcursionPriceById, excursionStartingPrice } from '@/lib/pricing-2027';
import { PriceFrom } from '@/components/pricing/PriceFrom';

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
              <div className="grid gap-8 lg:grid-cols-4 lg:grid-rows-2">
                {/* Featured excursion - spans 2 columns */}
                {excursions[0] && (
                  <article
                    key={excursions[0].id}
                    className="lg:col-span-2 lg:row-span-2 group relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary hover:shadow-lg"
                  >
                    <div className="relative h-[320px] lg:h-[520px] overflow-hidden">
                      <Link href={`/excursions/${excursions[0].id}`} prefetch className="block h-full w-full">
                        <Image
                          src={excursions[0].image}
                          alt={getLocalizedExcursion(excursions[0], locale as SupportedLocale).name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors" />
                        <div className="absolute top-6 left-6">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3 py-1 font-sans text-[10px] font-semibold text-white">
                            <Clock className="h-3 w-3" />
                            {getLocalizedExcursion(excursions[0], locale as SupportedLocale).duration}
                          </span>
                        </div>
                        <div className="absolute bottom-6 left-6 right-6">
                          <h3 className="font-sans font-semibold text-xl text-white leading-tight mb-2">
                            {getLocalizedExcursion(excursions[0], locale as SupportedLocale).name}
                          </h3>
                          <p className="font-sans text-sm text-white/90 leading-relaxed line-clamp-3">
                            {getLocalizedExcursion(excursions[0], locale as SupportedLocale).description}
                          </p>
                        </div>
                      </Link>
                    </div>
                    <div className="p-6 pt-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-sans font-semibold text-lg text-foreground">
                          {getLocalizedExcursion(excursions[0], locale as SupportedLocale).name}
                        </h3>
                        <Link
                          href={`/excursions/${excursions[0].id}`}
                          className="text-sm font-semibold text-teal hover:text-primary transition-colors"
                        >
                          Explore <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6 line-clamp-2">
                        {getLocalizedExcursion(excursions[0], locale as SupportedLocale).description}
                      </p>
                      <PriceFrom amount={fromPrice(excursions[0])} locale={locale} className="mb-4" />
                      <Link
                        href={`/excursions/${excursions[0].id}`}
                        className="btn-pill btn-pill-teal w-full flex items-center justify-center gap-2"
                      >
                        Explore excursion <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                )}

                {/* Supporting excursion cards */}
                {excursions.slice(1, 6).map((e, index) => {
                  const content = getLocalizedExcursion(e, locale as SupportedLocale);
                  const Icon = categoryIcon[e.category as keyof typeof categoryIcon] || Compass;
                  return (
                    <AnimateOnScroll key={e.id} direction="up" delay={Math.min(index * 60, 300)}>
                      <article className="group relative overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-md">
                        <div className="relative h-[200px] overflow-hidden">
                          <Link href={`/excursions/${e.id}`} prefetch className="block h-full w-full">
                            <Image src={e.image} alt={content.name} fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                            <div className="absolute inset-0 bg-black/15 group-hover:bg-black/25 transition-colors" />
                            <div className="absolute top-4 left-4">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground shadow-sm">
                                <Icon className="h-3 w-3 text-muted-foreground" />
                                {categoryLabel[e.category]}
                              </span>
                            </div>
                            <div className="absolute bottom-4 left-4">
                              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 font-sans text-xs font-semibold text-foreground backdrop-blur-sm shadow-sm">
                                <Clock className="h-3 w-3" />
                                {content.duration}
                              </span>
                            </div>
                          </Link>
                        </div>
                        <div className="p-5">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-sans font-semibold text-base text-foreground">{content.name}</h3>
                            <Link
                              href={`/excursions/${e.id}`}
                              className="text-xs font-semibold text-teal hover:text-primary transition-colors"
                            >
                              Explore <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                          <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">{content.description}</p>
                          <PriceFrom amount={fromPrice(e)} locale={locale} size="sm" className="mb-4" />
                          <Link
                            href={`/excursions/${e.id}`}
                            className="btn-pill btn-pill-teal w-full flex items-center justify-center gap-2 text-xs"
                          >
                            Explore excursion <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </article>
                    </AnimateOnScroll>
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
