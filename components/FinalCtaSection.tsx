'use client';

import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { trackConversion } from '@/components/Analytics';
import { getHomeLanding } from '@/lib/home-landing-i18n';
import { PHONE_TEL, whatsappHref } from '@/lib/contact-info';
import { Button, Container, Section } from '@/components/design-system';

const outlineAction =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-white/50 px-6 py-3 font-sans text-base font-semibold leading-none text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-foreground';

export default function FinalCtaSection({ onBook }: { onBook: () => void }) {
  const { locale } = useLanguage();
  const e = getHomeLanding(locale);

  return (
    <Section tone="dark" aria-label={e.final.title}>
      <Container>
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mx-auto max-w-3xl text-balance font-sans text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            {e.final.title}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl font-sans text-base leading-7 text-white/90 sm:text-lg sm:leading-8">
            {e.final.based}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
            <Button onClick={onBook} size="lg" variant="orange" className="focus-visible:ring-offset-foreground">
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              {e.final.plan}
            </Button>
            <a
              href={whatsappHref(e.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackConversion('whatsapp_clicked', { location: 'final_cta' })}
              className={outlineAction}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {e.final.whatsapp}
            </a>
            <a
              href={`tel:${PHONE_TEL}`}
              onClick={() => trackConversion('phone_clicked', { location: 'final_cta' })}
              className={outlineAction}
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {e.final.call}
            </a>
          </div>
        </div>
      </Container>
    </Section>
  );
}
