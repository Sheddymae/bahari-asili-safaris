'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Plane } from 'lucide-react';
import { excursions, type Excursion } from '@/lib/tours-data';
import { Container, Section, SectionHeader } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { getExcursionPriceById, excursionStartingPrice } from '@/lib/pricing-2027';
import { PriceFrom } from '@/components/pricing/PriceFrom';

const fromPrice = (excursion: { id: string }) =>
  excursionStartingPrice(getExcursionPriceById(excursion.id));

const FEATURED_IDS = ['safari-blu-mida', 'dolphin-turtle-swim', 'malindi-tour', 'gede-ruins'];
const STATIC_AVAILABLE = excursions.filter((e) => !e.id.startsWith('safari-blu-'));

export default function HomeCoast() {
  const { c, locale } = useHomeCopy();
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
    return () => { active = false; };
  }, []);

  const byId = new Map(available.map((e) => [e.id, e]));
  const featured = [...FEATURED_IDS.map((id) => byId.get(id)).filter((e): e is Excursion => Boolean(e)), ...available.filter((e) => !FEATURED_IDS.includes(e.id))].slice(0, 4);

  return (
    <Section aria-label={c.coast.title} className="border-t border-border pt-12">
      <Container>
        <div className="mb-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <SectionHeader title={c.coast.title} description={c.coast.sub} spacing="none" />
          <Link
            href="/excursions"
            className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-teal"
          >
            {c.coast.seeAll} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        {/* Asymmetric grid: 1 featured excursion (2/3 width) + 3 smaller supporting cards */}
        <div className="grid gap-8 lg:grid-cols-4 lg:grid-rows-2">
          {/* Featured excursion card */}
          {featured[0] && (
            <article key={featured[0].id} className="lg:col-span-2 lg:row-span-2 group relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary hover:shadow-lg">
              <div className="relative h-[320px] lg:h-[520px] overflow-hidden">
                <Image
                  src={featured[0].image}
                  alt={locale === 'it' ? featured[0].nameIt : featured[0].name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors" />
                <div className="absolute bottom-6 left-6 right-6">
                  <h3 className="font-sans font-semibold text-xl text-white leading-tight mb-2">
                    {locale === 'it' ? featured[0].nameIt : featured[0].name}
                  </h3>
                  <p className="font-sans text-sm text-white/90 leading-relaxed line-clamp-3">
                    {featured[0].duration}
                  </p>
                </div>
              </div>
              <div className="p-6 pt-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-sans font-semibold text-lg text-foreground">
                    {locale === 'it' ? featured[0].nameIt : featured[0].name}
                  </h3>
                  <Link
                    href={`/excursions/${featured[0].id}`}
                    className="text-sm font-semibold text-teal hover:text-primary transition-colors"
                  >
                    View details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6 line-clamp-2">
                  {featured[0].duration}
                </p>
                <PriceFrom amount={fromPrice(featured[0])} locale={locale} className="mb-4" />
                <Link
                  href={`/excursions/${featured[0].id}`}
                  className="btn-pill btn-pill-orange w-full flex items-center justify-center gap-2"
                >
                  Book this excursion <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          )}

          {/* Supporting excursion cards */}
          {featured.slice(1, 4).map((excursion) => {
            const name = locale === 'it' ? excursion.nameIt : excursion.name;
            return (
              <article
                key={excursion.id}
                className="group relative overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-md"
              >
                <div className="relative h-[200px] overflow-hidden">
                  <Image
                    src={excursion.image}
                    alt={name}
                    fill
                    sizes="(max-width: 640px) 100vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/15 group-hover:bg-black/25 transition-colors" />
                </div>
                <div className="p-5">
                  <h3 className="font-sans font-semibold text-base text-foreground mb-2">{name}</h3>
                  <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">{excursion.duration}</p>
                  <PriceFrom amount={fromPrice(excursion)} locale={locale} size="sm" className="mb-4" />
                  <Link
                    href={`/excursions/${excursion.id}`}
                    className="btn-pill btn-pill-orange w-full flex items-center justify-center gap-2 text-xs"
                  >
                    Book this excursion <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Transfers strip - horizontal feature section */}
        <div className="mt-12 rounded-2xl border border-border bg-white p-8 lg:p-12 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-teal text-white">
              <Plane className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <span className="block font-sans text-sm font-semibold text-foreground">{c.coast.transfersTitle}</span>
              <span className="mt-0.5 block break-words font-sans text-sm leading-6 text-muted-foreground">{c.coast.transfersBody}</span>
            </div>
          </div>
          <Link
            href="/transfers"
            className="btn-pill btn-pill-orange flex items-center gap-2"
          >
            {c.coast.seeTransfers} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </Section>
  );
}
