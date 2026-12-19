'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MapPin, ChevronDown, ChevronUp, Sparkles, CalendarDays, ArrowLeft, Landmark, ChevronRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/contexts/LanguageContext';
import { type Destination, getSafarisForDestination } from '@/lib/destinations-data';
import { getLocalizedDestination } from '@/lib/destination-translations';
import { getExpandedLocalizedDestination } from '@/lib/expanded-destination-translations';
import { destinationPageLabels } from '@/lib/destination-page-i18n';
import { regionalSafaris } from '@/lib/regional-safaris';
import { getRegionalSafariDestinationSlugs } from '@/lib/regional-safari-destinations';
import { getActivitiesForDestination } from '@/lib/destination-activities';
import { tourDuration } from '@/lib/format';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { getLocalizedSafari, type SafariLocale } from '@/lib/safari-content-i18n';
import { resolveSafariPrice, safariStartingPrice } from '@/lib/pricing-2027';
import { TourCard, safariCardMeta, DetailTabs, type DetailTab } from '@/components/design-system';
import { getLocalizedDestinationActivity, destinationActivitiesLabels } from '@/lib/destination-activities-i18n';

export default function DestinationDetailClient({ destination }: { destination: Destination }) {
  const { t, locale } = useLanguage();
  const content = getExpandedLocalizedDestination(getLocalizedDestination(destination, locale), locale);
  const tt = t.tours;
  const ee = t.homeExtras;
  const pageLabels = destinationPageLabels[locale];
  const activityLabels = destinationActivitiesLabels[locale];
  const baseSafaris = getSafarisForDestination(destination.slug);
  const regionalForDestination = regionalSafaris.filter((safari) => getRegionalSafariDestinationSlugs(safari.id).includes(destination.slug));
  const relatedSafaris = [...baseSafaris, ...regionalForDestination].filter((safari, index, all) => all.findIndex((item) => item.id === safari.id) === index);
  const activities = getActivitiesForDestination(destination.slug);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const tabLabels: Record<string, { overview: string; activities: string; safaris: string }> = {
    en: { overview: 'Overview', activities: 'Activities', safaris: 'Safaris' },
    it: { overview: 'Panoramica', activities: 'Attività', safaris: 'Safari' },
    fr: { overview: 'Aperçu', activities: 'Activités', safaris: 'Safaris' },
    es: { overview: 'Resumen', activities: 'Actividades', safaris: 'Safaris' },
    de: { overview: 'Überblick', activities: 'Aktivitäten', safaris: 'Safaris' },
    ar: { overview: 'نظرة عامة', activities: 'الأنشطة', safaris: 'السفاري' },
    zh: { overview: '概览', activities: '活动', safaris: '野生动物之旅' },
    sw: { overview: 'Muhtasari', activities: 'Shughuli', safaris: 'Safari' },
  };
  const tl = tabLabels[locale] || tabLabels.en;

  const tabs: DetailTab[] = [
    {
      id: 'overview',
      label: tl.overview,
      content: (
        <>
          <p className="mb-8 max-w-3xl break-words font-sans text-base leading-relaxed text-foreground">{content.intro}</p>
          {content.history && <section className="mb-10 rounded-xl border border-border bg-white p-5 sm:p-7 shadow-sm">
            <div className="flex items-center gap-3 mb-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal/10 text-teal"><Landmark className="w-5 h-5" /></span><div><p className="font-sans text-xs font-semibold text-muted-foreground">{pageLabels.story}</p><h2 className="font-sans font-semibold text-xl sm:text-2xl text-foreground">{pageLabels.historyTitle} {content.name}</h2></div></div><p className="font-sans text-foreground leading-relaxed max-w-4xl">{content.history}</p></section>}
          <div className="mb-12 grid min-w-0 gap-5 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-border bg-white p-5 sm:p-6 shadow-sm"><div className="flex items-center gap-2 mb-4"><Sparkles className="w-5 h-5 text-teal" /><h2 className="font-sans font-semibold text-lg text-foreground">{tt.wildlifeTitle}</h2></div><ul className="space-y-2">{content.wildlifeHighlights.map((h, i) => <li key={i} className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-teal flex-shrink-0 mt-2" /><span className="font-sans text-sm text-foreground leading-relaxed">{h}</span></li>)}</ul></div>
            <div className="min-w-0 rounded-xl border border-border bg-white p-5 sm:p-6 shadow-sm"><div className="flex items-center gap-2 mb-4"><CalendarDays className="w-5 h-5 text-teal" /><h2 className="font-sans font-semibold text-lg text-foreground">{tt.bestTimeTitle}</h2></div><p className="font-sans text-foreground leading-relaxed">{content.bestSeason}</p></div>
          </div>
        </>
      ),
    },
    { id: 'activities', label: tl.activities, hidden: activities.length === 0, content: (
        <>
          {activities.length > 0 && <section className="mb-2"><div className="mb-5 flex min-w-0 flex-col items-start justify-between gap-3 sm:flex-row sm:items-end"><div><p className="font-sans text-xs font-semibold text-muted-foreground">{activityLabels.eyebrow}</p><h2 className="mt-1 break-words font-sans font-semibold text-2xl text-foreground">{activityLabels.title} {content.name}</h2></div></div><div className="grid min-w-0 gap-5 sm:grid-cols-2">{activities.map((activity) => { const localized = getLocalizedDestinationActivity(activity.id, locale); if (!localized) return null; return <article key={activity.id} className="min-w-0 overflow-hidden rounded-xl border border-border bg-white transition-all duration-300 hover:border-primary hover:shadow-sm"><div className="relative h-44"><Image src={activity.image} alt={localized.name} fill className="object-cover" sizes="(max-width: 640px) 100vw, 50vw" /><span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] break-words rounded-full bg-teal px-3 py-1 text-xs font-sans font-semibold text-white">{localized.level}</span></div><div className="p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-sans font-semibold text-base text-foreground">{localized.name}</h3><span className="shrink-0 font-sans text-xs text-muted-foreground">{localized.duration}</span></div><p className="font-sans text-sm text-foreground/70 leading-relaxed mt-2">{localized.description}</p></div></article>; })}</div></section>}
        </>
    ) },
    { id: 'safaris', label: tl.safaris, hidden: relatedSafaris.length === 0, content: (
        <>
          {relatedSafaris.length > 0 && <div className="mb-2"><h2 className="font-sans font-semibold text-2xl text-foreground mb-5">{ee.safarisToPrefix} {content.name}</h2><div className="grid min-w-0 gap-6 sm:grid-cols-2 lg:grid-cols-4">{relatedSafaris.map((safari) => { const localized = getLocalizedSafari(safari, locale as SafariLocale); const { badge, meta } = safariCardMeta(safari, locale); return <TourCard key={safari.id} href={`/safaris/${safariRouteSlug(safari)}`} image={safari.image} imageAlt={localized.name} kicker={localized.parks.slice(0, 3).join(' · ')} title={localized.name} subtitle={localized.tagline} rating={safari.rating} duration={tourDuration(locale, safari.days, safari.nights)} meta={meta} badge={badge} priceAmount={safariStartingPrice(resolveSafariPrice(safari))} locale={locale} />; })}</div></div>}
        </>
    ) },
    { id: 'faqs', label: tt.faqTitle, aliases: ['faq'], hidden: content.faqs.length === 0, content: (
        <>
          {content.faqs.length > 0 && <div className="mb-2"><h2 className="font-sans font-semibold text-2xl text-foreground mb-5">{tt.faqTitle}</h2><div className="space-y-3">{content.faqs.map((faq, i) => <div key={i} className="border border-border rounded-xl overflow-hidden"><button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)} className="flex min-h-11 w-full items-center justify-between gap-4 bg-white px-5 py-4 text-left transition-colors hover:bg-primary/5 hover:border-primary"><span className="min-w-0 break-words font-sans text-sm font-semibold text-foreground">{faq.q}</span>{openFaq === i ? <ChevronUp className="w-4 h-4 text-teal flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}</button>{openFaq === i && <div className="px-5 pb-4 bg-white"><p className="font-sans text-sm text-foreground leading-relaxed">{faq.a}</p></div>}</div>)}</div></div>}
        </>
    ) },
  ];

  return (
    <>
      <Navbar />
      <main className="overflow-x-clip">
        {/* Hero */}
        <div className="relative bg-teal overflow-hidden">
          <div className="absolute inset-0 bg-[url('/images/safaris/safari-experience-tsavo.jpg')] bg-cover bg-center opacity-20" aria-hidden="true" />
          <div className="relative container-premium section-lg">
            <div className="mx-auto w-full max-w-5xl min-w-0">
              <Link href="/destinations" prefetch className="inline-flex items-center gap-1.5 text-white/80 hover:text-white text-sm font-sans mb-4 transition-colors"><ArrowLeft className="w-4 h-4" /> {tt.backToAll}</Link>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-white/80" /><span className="font-sans text-xs font-semibold text-white/80">{ee.destGuideLabel}</span></div>
                {destination.country && <span className="text-white/70 text-xs font-sans">• {destination.country}</span>}
                {destination.region && <span className="text-white/60 text-xs font-sans">• {destination.region}</span>}
              </div>
              <h1 className="max-w-full break-words font-sans font-semibold text-3xl sm:text-4xl lg:text-5xl leading-tight text-white">{content.name}</h1>
              <p className="mt-2 max-w-2xl break-words font-sans text-base leading-relaxed text-white/90">{content.tagline}</p>
            </div>
          </div>
        </div>

        <div className="container-premium section-lg">
          <DetailTabs tabs={tabs} label={content.name} className="mb-10" />
          <div className="flex min-w-0 flex-col items-start justify-between gap-4 rounded-xl bg-teal p-5 sm:flex-row sm:items-center sm:p-8"><div className="min-w-0"><p className="break-words font-sans font-semibold text-lg text-white">{ee.readyToExplore} {content.name}?</p><p className="font-sans text-white/80 text-sm mt-1">{tt.noPricesNote}</p></div><Link href="/tours" prefetch className="btn-pill btn-pill-orange flex items-center justify-center gap-2">{tt.bookNow} <ChevronRight className="h-4 w-4" aria-hidden="true" /></Link></div>
        </div>
      </main>
      <Footer />
    </>
  );
}
