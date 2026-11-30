'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { SafariTab } from '@/lib/tours-data';
import { Card, Container, Section, buttonVariants } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';
import { useSafariCatalogue } from './useSafariCatalogue';

const REGIONS: { key: SafariTab; fallback: string }[] = [
  { key: 'tsavo', fallback: 'Tsavo' }, { key: 'amboseli', fallback: 'Amboseli' },
  { key: 'mara', fallback: 'Maasai Mara' }, { key: 'taita', fallback: 'Taita Hills' },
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
    <Section aria-labelledby="home-watamu-title">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
        <div className="min-w-0">
          <h2 id="home-watamu-title" className="font-poppins text-3xl font-bold leading-tight tracking-tight text-[var(--brand-text)] sm:text-4xl lg:text-5xl">{c.watamu.title}</h2>
          <p className="mt-5 font-inter text-base leading-7 text-[var(--brand-text-muted)]">{c.watamu.body}</p>
          <p className="mt-4 font-inter text-sm leading-6 text-[var(--brand-text-muted)]">{c.watamu.note}</p>
          <Link href="/destinations" className={`${buttonVariants({ variant: 'primary', size: 'lg' })} mt-6`}>
            {c.watamu.cta} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <Card className="min-w-0">
          <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 bg-[var(--brand-sand)] px-4 py-3 font-inter text-[10px] font-bold uppercase tracking-wider text-[var(--brand-text-muted)] sm:gap-3 sm:px-5 sm:text-xs">
            <span className="min-w-0 break-words">{c.watamu.colDestination}</span>
            <span className="min-w-0 break-words">{c.watamu.colProgrammes}</span>
            <span className="min-w-0 break-words">{c.watamu.colLength}</span>
          </div>
          <ul className="divide-y divide-[var(--brand-border)]">
            {rows.map((row) => (
              <li key={row.key}>
                <Link href={`/destinations/${row.key}`} className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 px-4 py-4 transition-colors hover:bg-[var(--brand-surface-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)] focus-visible:ring-inset sm:gap-3 sm:px-5">
                  <span className="min-w-0 break-words font-poppins text-sm font-semibold leading-5 text-[var(--brand-text)]">{row.name}</span>
                  <span className="min-w-0 break-words font-inter text-xs leading-5 text-[var(--brand-text-muted)] sm:text-sm">{unit(row.count, row.count === 1 ? c.units.programme : c.units.programmes)}</span>
                  <span className="min-w-0 break-words font-inter text-xs leading-5 text-[var(--brand-text-muted)] sm:text-sm">{unit(row.min === row.max ? row.min : `${row.min}–${row.max}`, row.max === 1 ? c.units.day : c.units.days)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </Container>
    </Section>
  );
}
