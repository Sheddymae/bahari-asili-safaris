'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Container, Section, buttonVariants } from '@/components/design-system';

export default function BuildSafariPromo() {
  const { t } = useLanguage();
  const e = t.homeExtras;

  return (
    <Section tone="dark" className="relative isolate overflow-hidden" aria-label={e.buildTitle}>
      <div aria-hidden="true" className="absolute inset-0">
        <Image
          src="/images/safaris/safari-inside-tsavo-amboseli.jpg"
          alt=""
          fill
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/30" />
      </div>

      <Container className="relative">
        <div className="max-w-2xl">
          <h2 className="font-poppins text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            {e.buildTitle}
          </h2>
          <p className="mt-5 max-w-xl font-inter text-base leading-7 text-white/90">
            {e.buildSubtitle}
          </p>
          <Link href="/build-your-safari" prefetch className={`${buttonVariants({ variant: 'primary', size: 'lg' })} mt-8`}>
            {e.buildCta}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </Section>
  );
}
