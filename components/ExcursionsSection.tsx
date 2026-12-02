'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { excursions } from '@/lib/tours-data';
import { getLocalizedExcursion, type SupportedLocale } from '@/lib/excursion-content-i18n';
import { Container, ExcursionCard, Section, SectionHeader } from '@/components/design-system';

type ExcursionsVariant = 'home' | 'full';

export default function ExcursionsSection({ onBook, variant = 'full' }: { onBook: (name?: string) => void; variant?: ExcursionsVariant }) {
  const { t, locale } = useLanguage();
  const [managedExcursions, setManagedExcursions] = useState(excursions);
  useEffect(() => {
    let active = true;
    fetch('/api/excursions', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        if (active && data?.success && Array.isArray(data.excursions) && data.excursions.length > 0) setManagedExcursions(data.excursions);
      })
      .catch(() => { /* keep static catalogue as fallback */ });
    return () => { active = false; };
  }, []);
  const homeExcursions = variant === 'home' ? [...managedExcursions.filter(exc => exc.popular), ...managedExcursions.filter(exc => !exc.popular)].slice(0, 6) : managedExcursions;

  return (
    <Section id="excursions" tone="white">
      <Container>
        <SectionHeader
          title={
            <>
              {t.excursions.title}{' '}
              <span className="text-muted-foreground">{t.excursions.titleHighlight}</span>
            </>
          }
          description={t.excursions.subtitle}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {homeExcursions.map((exc) => {
            const localized = getLocalizedExcursion(exc, locale as SupportedLocale);
            return (
              <ExcursionCard
                key={exc.id}
                href={`/excursions/${exc.id}`}
                image={exc.image}
                imageAlt={localized.name}
                title={localized.name}
                description={localized.description}
                duration={localized.duration}
                highlights={variant === 'full' ? localized.highlights : undefined}
                ctaLabel={t.excursions.viewExcursion}
                bookLabel={t.excursions.bookNow}
                onBook={() => onBook(localized.name)}
                popular={exc.popular}
                popularLabel={t.excursions.popular}
              />
            );
          })}
        </div>
        {variant === 'home' && (
          <div className="mt-10 text-center">
            <Link href="/excursions" className="inline-flex min-h-11 items-center font-sans text-sm font-semibold text-foreground underline decoration-border decoration-2 underline-offset-4 hover:decoration-foreground">
              {t.nav.excursions} →
            </Link>
          </div>
        )}
      </Container>
    </Section>
  );
}
