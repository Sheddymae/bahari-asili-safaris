'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import { usePathname } from 'next/navigation';
import { isLocale } from '@/lib/i18n-routing';
import { getHomeLanding } from '@/lib/home-landing-i18n';
import { whatsappHref } from '@/lib/contact-info';

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.099-.497.099-.198.05-.371.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12 0C5.373 0 0 5.373 0 12c0 2.121.553 4.113 1.523 5.845L0 24l6.335-1.652A11.937 11.937 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75c-1.868 0-3.706-.502-5.312-1.454l-.381-.226-3.94 1.027 1.05-3.844-.248-.396A9.72 9.72 0 012.25 12C2.25 6.624 6.624 2.25 12 2.25S21.75 6.624 21.75 12 17.376 21.75 12 21.75z" />
    </svg>
  );
}

export default function WhatsAppButton() {
  const { locale, t } = useLanguage();
  const pathname = usePathname();
  /*
    Detail pages carry a sticky booking bar at the bottom, so the button has to
    sit above it. The locale prefix is stripped first: on /it/safaris/… the old
    check never matched and the button covered the bar.
  */
  const segments = pathname.split('/').filter(Boolean);
  const route = isLocale(segments[0]) ? `/${segments.slice(1).join('/')}` : pathname;
  const safariDetail = /^\/safaris\/[^/]+/.test(route);
  const label = t.homeExtras.finalCta2;
  const href = whatsappHref(getHomeLanding(locale).whatsappMessage);

  /*
    Safari pages render a permanent bar (fixed height), excursion pages publish
    --sticky-bar-offset only while their bar is mounted, and every page has to
    clear the cookie banner when it is open.
  */
  const bottom = safariDetail
    ? 'calc(var(--cookie-banner-offset, 0px) + 5.75rem)'
    : 'calc(var(--cookie-banner-offset, 0px) + var(--sticky-bar-offset, 0px) + 1.25rem)';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      style={{ bottom }}
      className="fixed end-5 z-[9999] flex h-14 w-14 items-center justify-center rounded-full bg-foreground text-background shadow-[0_8px_24px_rgba(0,0,0,0.22)] transition-colors hover:bg-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <WhatsAppIcon />
    </a>
  );
}
