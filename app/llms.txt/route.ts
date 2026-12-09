import { safaris } from '@/lib/safari-catalogue';
import { hubGuides } from '@/lib/guides';
import { destinations } from '@/lib/destinations-data';
import { excursions } from '@/lib/tours-data';
import { SITE_URL } from '@/lib/site';
import { pluralize } from '@/lib/format';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { resolveSafariPrice, formatUsd, getExcursionPriceById } from '@/lib/pricing-2027';


export const dynamic = 'force-static';

/**
 * llms.txt is an optional, low-risk machine-readable index. It is generated
 * from the same catalogue as the site so it cannot drift. Google has stated it
 * is not required for AI Overviews; it is offered because some assistants use
 * it and because it costs nothing to keep accurate.
 */
export function GET() {
  const site = SITE_URL;
  const lines: string[] = [];

  lines.push('# Bahari Asili Safaris');
  lines.push('');
  lines.push(
    '> Kenya safari and coast travel company based in Watamu, Kenya. Private safaris from the coast to Tsavo, Amboseli, Taita Hills, the Masai Mara and the Rift Valley, plus day excursions and airport transfers. 2027 prices are published per person sharing, with low-season (January–June) and high-season (July–December) rates.',
  );
  lines.push('');
  lines.push('Contact: +254 101 923 355 (call or WhatsApp) · info@bahariasilisafaris.co.ke · Watamu, Kenya');
  lines.push('');
  lines.push('Every program page below has an answer-first HTML page and a Markdown version at /programs/{slug}.');
  lines.push('');

  lines.push('## Programs');
  lines.push('');
  safaris.forEach((safari) => {
    const record = resolveSafariPrice(safari);
    const from = record ? formatUsd(record.low.p6) : null;
    const priceNote = from ? `From ${from} per person sharing (low season, 6 guests).` : 'Price on request.';
    const description = `${safari.days} ${pluralize(safari.days, 'day')} / ${safari.nights} ${pluralize(safari.nights, 'night')} from ${safari.itinerary[0]?.title.split('→')[0].trim() || 'Watamu'} to ${safari.parks.join(', ')}. ${priceNote}`;
    const slug = safariRouteSlug(safari);
    lines.push(`- [${safari.name}](${site}/safaris/${slug}): ${description} Markdown: ${site}/programs/${slug}.md`);
  });
  lines.push('');

  lines.push('## Travel guides');
  lines.push('');
  hubGuides.forEach((guide) => {
    lines.push(`- [${guide.h1}](${site}/guides/${guide.slug}): ${guide.description}`);
  });
  lines.push('');

  lines.push('## Destinations');
  lines.push('');
  destinations.forEach((destination) => {
    lines.push(`- [${destination.name}](${site}/destinations/${destination.slug}): ${destination.tagline}`);
  });
  lines.push('');

  lines.push('## Day excursions');
  lines.push('');
  excursions
    .forEach((excursion) => {
      const record = getExcursionPriceById(excursion.id);
      const from = record ? formatUsd(record.p6) : null;
      const priceNote = from ? ` From ${from} per person (6 guests); Watamu hotel pickup included.` : '';
      lines.push(`- [${excursion.name}](${site}/excursions/${excursion.id}): ${excursion.description}${priceNote}`);
    });
  lines.push('');

  lines.push('## Company');
  lines.push('');
  lines.push(`- [About Bahari Asili Safaris](${site}/about): Kenyan-owned safari company based in Watamu.`);
  lines.push(`- [Contact](${site}/contact): WhatsApp, telephone, email and inquiry form.`);
  lines.push('');

  return new Response(lines.join('\n'), {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
