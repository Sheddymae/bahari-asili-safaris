'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MapPin } from 'lucide-react';
import type { SafariTab } from '@/lib/tours-data';
import { Container, Section, SectionHeader } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { useSafariCatalogue } from './useSafariCatalogue';

const REGIONS: { key: SafariTab; fallback: string }[] = [
  { key: 'tsavo', fallback: 'Tsavo' },
  { key: 'amboseli', fallback: 'Amboseli' },
  { key: 'mara', fallback: 'Maasai Mara' },
  { key: 'taita', fallback: 'Taita Hills' },
];

export default function HomeFromWatamu() {
  const { c, t, locale, unit } = useHomeCopy();
  const { safaris } = useSafariCatalogue(locale);
  const tabLabels = t.tours?.tabLabels;
  const rows = useMemo(() => REGIONS.map(({ key, fallback }) => {
    const list = safaris.filter((s) => s.tabs.includes(key));
    if (!list.length) return null;
    const days = list.map((s) => s.days);
    const labels = (tabLabels ?? {}) as Record<string, string>;
    return { key, name: labels[key] || fallback, count: list.length, min: Math.min(...days), max: Math.max(...days) };
  }).filter((row): row is NonNullable<typeof row> => row !== null), [safaris, tabLabels]);

  return (
    <Section aria-labelledby="home-watamu-title" className="bg-warm">
      <Container>
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="min-w-0">
            <SectionHeader
              title={c.watamu.title}
              description={c.watamu.body}
              align="start"
              spacing="none"
            />
            <p className="mt-6 font-sans text-sm leading-7 text-muted-foreground">{c.watamu.note}</p>
            <Link
              href="/destinations"
              className="btn-pill btn-pill-teal inline-flex items-center gap-2"
            >
              {c.watamu.cta} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <div className="relative h-[500px] lg:h-[600px] overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
            <Image
              src="/images/safaris/safari-2day-tsavo-east.jpg"
              alt="Tsavo East safari landscape from Watamu"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-black/25" />
            <div className="absolute bottom-6 left-6 right-6">
              <div className="bg-white p-6 rounded-xl shadow-md">
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="h-4 w-4 text-teal" />
                  <span className="font-sans font-semibold text-base text-foreground">{c.watamu.colDestination}</span>
                </div>
                <ul className="space-y-3">
                  {rows.map((row) => (
                    <li key={row.key}>
                      <Link
                        href={`/destinations/${row.key}`}
                        className="flex items-center justify-between py-2 text-sm font-medium text-foreground hover:text-teal transition-colors border-b border-border/50 last:border-0"
                      >
                        <span>{row.name}</span>
                        <span className="text-muted-foreground">
                          {unit(row.min === row.max ? row.min : `${row.min}–${row.max}`, row.max === 1 ? c.units.day : c.units.days)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
