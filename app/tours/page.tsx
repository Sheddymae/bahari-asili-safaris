import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import ToursPageClient from './ToursPageClient';
import { safaris, excursions } from '@/lib/safari-catalogue';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { isLocale } from '@/lib/i18n-routing';
import { hardcodedUiTranslations } from '@/lib/auto-translations';

export const metadata: Metadata = {
  title: 'Kenya Safaris & Day Excursions — Tsavo, Amboseli, Masai Mara',
  description:
    'Private and group safaris from Watamu to Tsavo, Amboseli, Masai Mara and Taita Hills, plus day excursions along the Kenya coast. Full itineraries, no fixed prices online — get a personalised quote.',
  openGraph: {
    title: 'Kenya Safaris & Excursions — Bahari Asili Safaris',
    description: 'Private and group safaris from Watamu to Tsavo, Amboseli, Masai Mara and Taita Hills, plus day excursions.',
    type: 'website',
    url: '/tours',
    images: [{ url: '/images/safaris/safari-experience-tsavo.jpg', alt: 'Tsavo East safari from Watamu' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kenya Safaris & Excursions — Bahari Asili Safaris',
    description: 'Private and group safaris from Watamu to Tsavo, Amboseli, Masai Mara and Taita Hills, plus day excursions.',
    images: ['/images/safaris/safari-experience-tsavo.jpg'],
  },
};

export default async function ToursPage() {
  const requestHeaders = await headers();
  const localeValue = requestHeaders.get('x-bahari-locale') || 'en';
  const locale = isLocale(localeValue) ? localeValue : 'en';
  const ui = { ...hardcodedUiTranslations.en, ...hardcodedUiTranslations[locale] };

  return (
    <>
      <ToursPageClient />
      <noscript>
        <section aria-label="Safari and excursion itineraries" className="mx-auto max-w-7xl px-4 py-10">
          <h2>{ui['Explore all safari itineraries']}</h2>
          <ul>
            {safaris.map((safari) => (
              <li key={safari.id}>
                <Link href={`/safaris/${encodeURIComponent(safariRouteSlug(safari))}`}>
                  {safari.name} — {safari.days} day safari
                </Link>
              </li>
            ))}
          </ul>
          <h2>{ui['Explore all day excursions']}</h2>
          <ul>
            {excursions.map((excursion) => (
              <li key={excursion.id}>
                <Link href={`/excursions/${encodeURIComponent(excursion.id)}`}>
                  {excursion.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </noscript>
    </>
  );
}
