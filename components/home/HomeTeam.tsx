'use client';

import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BUSINESS_EMAIL, PHONE_DISPLAY, PHONE_TEL, whatsappHref } from '@/lib/contact-info';
import { trackConversion } from '@/components/Analytics';
import { Card, Container, Section, SectionHeader } from '@/components/design-system';
import { useHomeCopy } from './useHomeCopy';

export default function HomeTeam() {
  const { c, t } = useHomeCopy();
  const address = (t as { footer?: { address?: string } }).footer?.address ?? 'Pinguili, Watamu';

  const rows = [
    { icon: MapPin, label: c.team.addressLabel, value: address, href: undefined as string | undefined, event: undefined as string | undefined },
    { icon: MessageCircle, label: c.final.whatsapp, value: PHONE_DISPLAY, href: whatsappHref(c.whatsappMessage), event: 'whatsapp_clicked' },
    { icon: Phone, label: c.final.call, value: PHONE_DISPLAY, href: `tel:${PHONE_TEL}`, event: 'phone_clicked' },
    { icon: Mail, label: 'Email', value: BUSINESS_EMAIL, href: `mailto:${BUSINESS_EMAIL}`, event: 'email_clicked' },
  ];

  return (
    <Section tone="sand" aria-label={c.team.title}>
      <Container className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
        <SectionHeader
          title={c.team.title}
          description={c.team.body}
          spacing="none"
        />
        <Card className="min-w-0">
          <ul className="divide-y divide-[var(--brand-border)]">
            {rows.map(({ icon: Icon, label, value, href, event }) => {
              const inner = (
                <>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--brand-sand)] text-[var(--brand-primary-deep)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-inter text-xs font-semibold uppercase tracking-wider text-[var(--brand-text-muted)]">
                      {label}
                    </span>
                    <span className="mt-0.5 block break-words font-inter text-sm font-medium leading-6 text-[var(--brand-text)]">
                      {value}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={label}>
                  {href ? (
                    <a
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      onClick={() => event && trackConversion(event, { location: 'home_team' })}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--brand-surface-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)] focus-visible:ring-inset"
                    >
                      {inner}
                    </a>
                  ) : (
                    <div className="flex items-center gap-4 px-5 py-4">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </Container>
    </Section>
  );
}
