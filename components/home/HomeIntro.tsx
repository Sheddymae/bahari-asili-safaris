'use client';

import { Check } from 'lucide-react';
import { Container, Section } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';

export default function HomeIntro() {
  const { c } = useHomeCopy();

  return (
    <Section tone="sand" aria-labelledby="home-intro-title">
      <Container className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16">
        <div>
          <h2 id="home-intro-title" className="max-w-2xl font-poppins text-3xl font-bold leading-[1.12] tracking-tight text-[var(--brand-text)] sm:text-4xl lg:text-5xl">
            {c.intro.title}
          </h2>
          <p className="mt-5 max-w-xl font-inter text-base leading-7 text-[var(--brand-text-muted)] sm:text-lg sm:leading-8">
            {c.intro.body}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {c.intro.points.map((point) => (
            <li key={point} className="flex min-h-[104px] items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--brand-border)] bg-[var(--brand-bg)] p-5 shadow-[var(--shadow-sm)]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)]/10 text-[var(--brand-primary-deep)]">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="pt-1.5 font-inter text-sm font-semibold leading-6 text-[var(--brand-text)]">{point}</span>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
