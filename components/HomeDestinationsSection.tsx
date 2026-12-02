'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { destinations } from '@/lib/destinations-data';
import { getLocalizedDestination } from '@/lib/destination-translations';
import { Container, Section, SectionHeader } from '@/components/design-system';

export default function HomeDestinationsSection() {
  const { t, locale } = useLanguage();
  const e = t.homeExtras;
  const featuredDestinations = destinations.slice(0, 8);

  return (
    <Section tone="sand">
      <Container>
        <SectionHeader title={e.destTitle} description={e.destSubtitle} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {featuredDestinations.map((d) => {
            const localized = getLocalizedDestination(d, locale);
            return <Link key={d.slug} href={`/destinations/${d.slug}`} prefetch className="group relative h-56 overflow-hidden rounded-2xl border border-white/20 shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(14,95,107,0.18)] sm:h-72">
              <Image src={d.heroImage} alt={`${localized.name} ${e.destGuideLabel}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" /><div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent/15 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              <div className="absolute top-4 left-4 rounded-full border border-white/25 bg-black/20 px-3 py-1 backdrop-blur-md"><span className="font-sans text-[10px] sm:text-xs font-semibold tracking-normal text-white/90">{localized.country || e.destGuideLabel}</span></div>
              <div className="absolute bottom-0 left-0 right-0 p-3.5 sm:p-4"><h3 className="font-sans font-semibold text-lg sm:text-xl text-white leading-tight">{localized.name}</h3><span className="block mt-1.5 font-sans text-xs text-white/80 group-hover:text-white transition-colors line-clamp-2">{localized.tagline}</span></div>
            </Link>;
          })}
        </div>

        <div className="text-center mt-10"><Link href="/destinations" prefetch className="inline-flex min-h-11 items-center gap-2 font-sans font-semibold text-sm text-foreground underline decoration-border decoration-2 underline-offset-4 hover:decoration-foreground transition-colors">{e.destCta}<ArrowRight className="w-4 h-4" aria-hidden="true" /></Link></div>
      </Container>
    </Section>
  );
}
