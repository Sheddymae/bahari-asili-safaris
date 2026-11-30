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
          <h2 id="home-intro-title" className="max-w-2xl font-sans text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {c.intro.title}
          </h2>
          <p className="mt-5 max-w-xl font-sans text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {c.intro.body}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {c.intro.points.map((point) => (
            <li key={point} className="flex min-h-[104px] items-start gap-3 rounded-2xl border border-border bg-background p-5 shadow-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-foreground">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="pt-1.5 font-sans text-sm font-semibold leading-6 text-foreground">{point}</span>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
