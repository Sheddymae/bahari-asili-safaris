'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Plane } from 'lucide-react';
import { excursions, type Excursion } from '@/lib/tours-data';
import { Card, CardBody, CardText, CardTitle, Container, Section, SectionHeader } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';

const FEATURED_IDS = ['safari-blu-mida', 'dolphin-turtle-swim', 'malindi-tour', 'gede-ruins'];
const STATIC_AVAILABLE = excursions.filter((e) => !e.id.startsWith('safari-blu-'));

export default function HomeCoast() {
  const { c, locale } = useHomeCopy();
  const [available, setAvailable] = useState<Excursion[]>(STATIC_AVAILABLE);

  useEffect(() => {
    let active = true;
    fetch('/api/excursions').then((r) => r.json()).then((data) => { if (active && data?.success && Array.isArray(data.excursions) && data.excursions.length) setAvailable(data.excursions as Excursion[]); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const byId = new Map(available.map((e) => [e.id, e]));
  const featured = [...FEATURED_IDS.map((id) => byId.get(id)).filter((e): e is Excursion => Boolean(e)), ...available.filter((e) => !FEATURED_IDS.includes(e.id))].slice(0, 4);

  return (
    <Section tone="sand" aria-label={c.coast.title}>
      <Container>
        <div className="mb-10 flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader title={c.coast.title} description={c.coast.sub} spacing="none" />
          <Link href="/excursions" className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 font-sans text-sm font-semibold text-foreground underline decoration-border decoration-2 underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {c.coast.seeAll} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((excursion) => {
            const name = locale === 'it' ? excursion.nameIt : excursion.name;
            return (
              <Card key={excursion.id} className="group flex min-w-0 flex-col transition-shadow duration-200 hover:shadow-card-hover">
                <Link href={`/excursions/${excursion.id}`} className="flex flex-1 flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                    <Image src={excursion.image} alt={name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                  </div>
                  <CardBody className="flex flex-1 flex-col">
                    <CardTitle>{name}</CardTitle>
                    <CardText className="mt-2">{excursion.duration}</CardText>
                  </CardBody>
                </Link>
              </Card>
            );
          })}
        </div>
        <Link href="/transfers" className="mt-6 flex min-w-0 items-center gap-4 rounded-2xl border border-border bg-background p-5 shadow-sm transition-colors hover:border-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Plane className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-sans text-sm font-semibold text-foreground">{c.coast.transfersTitle}</span>
            <span className="mt-1 block break-words font-sans text-sm leading-6 text-muted-foreground">{c.coast.transfersBody}</span>
          </span>
          <span className="hidden shrink-0 items-center gap-2 font-sans text-sm font-semibold text-foreground sm:inline-flex">
            {c.coast.seeTransfers} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </span>
        </Link>
      </Container>
    </Section>
  );
}
