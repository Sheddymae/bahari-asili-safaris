import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { safaris } from '@/lib/safari-catalogue';
import { getPublicSafaris } from '@/lib/public-content';
import { buildProgramGuide, assertProgramGuide } from '@/lib/program-guide';
import { getRegionalSafariDestinationSlugs } from '@/lib/regional-safari-destinations';
import { destinations } from '@/lib/destinations-data';
import SafariDetailClient from '@/components/SafariDetailEnhanced';
import ProgramGuideSections from '@/components/ProgramGuideSections';
import ProgramStructuredData from '@/components/ProgramStructuredData';
import { cleanMetaDescription, pluralize } from '@/lib/format';
import { headers } from 'next/headers';
import { isLocale } from '@/lib/i18n-routing';
import { findSafariByRouteSlug, safariRouteSlug } from '@/lib/safari-slugs';
import { getSafariAccommodations } from '@/lib/accommodation-service';

export function generateStaticParams() {
  return safaris.map((s) => {
    // Fails the build if any program is missing a required answer section.
    assertProgramGuide(buildProgramGuide(s));
    return { slug: safariRouteSlug(s) };
  });
}

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const managed = await getPublicSafaris('en');
  const safari = findSafariByRouteSlug([...managed, ...safaris], slug);
  if (!safari) return { title: 'Safari not found', robots: { index: false, follow: false } };

  const routeSlug = safariRouteSlug(safari);
  const title = `${safari.name} | ${safari.days} ${pluralize(safari.days, 'day')} Safari`;
  const description = cleanMetaDescription(`${safari.tagline}. ${safari.days} ${pluralize(safari.days, 'day')} / ${safari.nights} ${pluralize(safari.nights, 'night')} visiting ${safari.parks.join(', ')}. Explore the itinerary, inclusions, best travel months and practical planning advice.`);
  const image = safari.image ? [{ url: safari.image, alt: safari.name }] : undefined;

  return {
    title,
    description,
    openGraph: { title, description, type: 'website', url: `/safaris/${encodeURIComponent(routeSlug)}`, images: image },
    twitter: { card: 'summary_large_image', title, description, images: safari.image ? [safari.image] : undefined },
  };
}

export const dynamicParams = true;

export default async function SafariDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const requestHeaders = await headers();
  const localeHeader = requestHeaders.get('x-bahari-locale') || 'en';
  const locale = isLocale(localeHeader) ? localeHeader : 'en';
  const managed = await getPublicSafaris('en');
  const safari = findSafariByRouteSlug([...managed, ...safaris], slug);
  if (!safari) notFound();

  const guide = { ...buildProgramGuide(safari), slug: safariRouteSlug(safari) };
  assertProgramGuide(guide);

  const mappedSlugs = getRegionalSafariDestinationSlugs(safari.id);
  const destinationSlugs = mappedSlugs.length > 0 ? mappedSlugs : safari.tabs;
  const destinationLinks = destinations
    .filter((d) => destinationSlugs.includes(d.slug))
    .map((d) => ({ slug: d.slug, name: d.name }));
  const accommodations = await getSafariAccommodations(safari.id, locale);

  return (
    <>
      <ProgramStructuredData guide={guide} safari={safari} />
      <SafariDetailClient
        safari={safari}
        slug={safari.id}
        answerCapsule={guide.answerCapsule}
        initialAccommodations={accommodations}
        initialLocale={locale}
        guideSlots={{
          cost: <ProgramGuideSections guide={guide} destinationLinks={destinationLinks} locale={locale} parts={['cost']} />,
          plan: <ProgramGuideSections guide={guide} destinationLinks={destinationLinks} locale={locale} parts={['best-time', 'who', 'prepare', 'links']} />,
          faq: <ProgramGuideSections guide={guide} destinationLinks={destinationLinks} locale={locale} parts={['faq']} />,
        }}
      />
    </>
  );
}
