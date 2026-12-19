'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, MapPin, Sun, Sunset, MoonStar, Check, ArrowLeft, PawPrint, MessageCircle, Share2, ChevronRight, ChevronDown } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { trackConversion } from '@/components/Analytics';
import { useLanguage } from '@/contexts/LanguageContext';
import { type Safari } from '@/lib/tours-data';
import { safaris as safariCatalogue } from '@/lib/safari-catalogue';
import { destinations } from '@/lib/destinations-data';
import { getRegionalSafariDestinationSlugs } from '@/lib/regional-safari-destinations';
import { getLocalizedSafari, type SafariLocale } from '@/lib/safari-content-i18n';
import { getLocalizedSafariDestination } from '@/lib/safari-destination-content-i18n';
import { safariDetailTranslations, type SafariDetailTranslation } from '@/lib/safari-detail-i18n';
import type { Stop } from '@/lib/kenya-safari-locations';
const SafariRouteMap = dynamic(() => import('@/components/SafariRouteMap'), { ssr: false, loading: () => <div className="h-[280px] w-full animate-pulse rounded-xl bg-surface" aria-label="Loading safari map" /> });
import { LionWithJeepLoader } from '@/components/loading';
import { locationByKey, resolveStops } from '@/lib/kenya-safari-locations';
import { durationLabel, tourDuration } from '@/lib/format';
import { resolveSafariPrice, safariStartingPrice } from '@/lib/pricing-2027';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { TourCard } from '@/components/design-system';
import { getPricingCopy } from '@/lib/pricing-i18n';
import { SafariPricingSection } from '@/components/pricing/SafariPricingSection';
import { PricesPolicies } from '@/components/pricing/PricesPolicies';
import SafariAccommodationSection from '@/components/SafariAccommodationSection';
import type { SafariAccommodation } from '@/lib/accommodation-types';

const WHATSAPP_NUMBER = '254101923355';
const NO_ACCOMMODATIONS: SafariAccommodation[] = [];
const BOOKING_BUTTON_CLASS = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

function QuoteSidebar({ safari, tt, detail, locale, bookingHref }: { safari: Safari; tt: any; detail: SafariDetailTranslation; locale: string; bookingHref: string }) {
  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi! I'm interested in the ${safari.name}`)}`;
  return (
    <aside className="rounded-xl border border-border bg-white p-6 shadow-sm lg:sticky lg:top-24">
      <div className="mb-6">
        <h2 className="font-sans font-semibold text-lg text-foreground leading-tight">{safari.name}</h2>
        <p className="font-sans text-sm text-muted-foreground mt-1">{safari.days} {durationLabel(safari.days, 'day', locale)} / {safari.nights} {durationLabel(safari.nights, 'night', locale)}</p>
      </div>
      <div className="space-y-3">
        <Link href={bookingHref} onClick={() => trackConversion('booking_started', { location: 'safari_detail_quote' })} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal px-5 py-4 font-sans font-semibold text-white shadow-sm hover:bg-primary-hover transition-all">
          {detail.bookNow}
        </Link>
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 py-4 font-sans font-semibold text-foreground shadow-sm hover:bg-secondary transition-colors">
          <MessageCircle className="w-4 h-4" />{detail.whatsappTitle}
        </a>
      </div>
      <ul className="mt-6 space-y-3 border-t border-border pt-6">
        {detail.reassurance.map((item, i) => (
          <li key={i} className="flex items-start gap-3"><Check className="w-4 h-4 text-teal flex-shrink-0 mt-0.5" /><span className="font-sans text-sm leading-relaxed text-foreground">{item}</span></li>
        ))}
      </ul>
    </aside>
  );
}

export default function SafariDetailEnhanced({ safari: initialSafari, slug, guideSlot, answerCapsule, initialAccommodations = NO_ACCOMMODATIONS, initialLocale = 'en' }: { safari: Safari | null; slug?: string; guideSlot?: ReactNode; answerCapsule?: string; initialAccommodations?: SafariAccommodation[]; initialLocale?: string }) {
  const { t, locale } = useLanguage();
  const [safari, setSafari] = useState<Safari | null>(initialSafari);
  const [localeLoading, setLocaleLoading] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [selectedSeason, setSelectedSeason] = useState<'low' | 'high'>('low');
  const [activeSection, setActiveSection] = useState('overview');
  const [activeMapDay, setActiveMapDay] = useState<number | null>(null);
  const [mapVisible, setMapVisible] = useState(false);
  const detail = safariDetailTranslations[locale] || safariDetailTranslations.en;
  const safariLocale: SafariLocale = (['en', 'it', 'fr', 'es', 'de', 'ar', 'zh', 'sw'].includes(locale) ? locale : 'en') as SafariLocale;

  useEffect(() => {
    if (!slug) return;
    let active = true;
    if (locale !== 'en') setLocaleLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    fetch(`/api/programs/${slug}?locale=${locale}`, { signal: controller.signal }).then(r => r.json()).then(d => {
      if (!active || !d.success || !d.program) return;
      setSafari(d.staticLocalization ? getLocalizedSafari(d.program as Safari, locale as SafariLocale) : d.program as Safari);
    }).catch(() => {}).finally(() => { clearTimeout(timeout); if (active) setLocaleLoading(false); });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [slug, locale, initialSafari]);

  const itineraryStops = useMemo(() => {
    if (!safari) return [];
    const labels = t.tours;
    const rawDays = safari.itinerary.map((day, i) => ({
      day: i + 1,
      title: day.title,
      location: day.title,
      // Locale-independent location: resolution must never depend on the
      // (possibly translated) display title.
      locationKey: day.locationKey,
      transfer: day.transfer,
      description: [
        day.morning && `${labels.morning}: ${day.morning}`,
        day.afternoon && `${labels.afternoon}: ${day.afternoon}`,
        day.overnight && `${labels.overnight}: ${day.overnight}`,
      ].filter(Boolean).join(' · '),
    }));
    return resolveStops(rawDays, { parks: safari.parks });
  }, [safari, t.tours]);

  // Map stops = day stops plus a start base pin (and an explicit end base
  // when the program defines one), so the route always begins at pickup.
  const mapStops = useMemo(() => {
    if (!safari || itineraryStops.length === 0) return itineraryStops;
    const result: Stop[] = [];
    const start = locationByKey(safari.startKey ?? 'watamu');
    const first = itineraryStops[0];
    if (start && first.locationKey !== start.key) {
      result.push({ day: 0, kind: 'start', title: start.name, location: start.name, coords: start.coords, locationKey: start.key });
    }
    result.push(...itineraryStops);
    const last = itineraryStops[itineraryStops.length - 1];
    const end = locationByKey(safari.endKey ?? null);
    if (end && end.key !== last.locationKey) {
      result.push({ day: last.day + 1, kind: 'end', title: end.name, location: end.name, coords: end.coords, locationKey: end.key });
    }
    return result;
  }, [safari, itineraryStops]);

  const relatedSafaris = useMemo(() => {
    if (!safari) return [];
    const currentParks = new Set(safari.parks);
    const others = safariCatalogue.filter(item => item.id !== safari.id);
    const overlap = others.filter(item => item.parks.some(park => currentParks.has(park)));
    const popular = others.filter(item => item.popular && !overlap.some(match => match.id === item.id));
    const remaining = others.filter(item => !overlap.some(match => match.id === item.id) && !popular.some(match => match.id === item.id));
    return [...overlap, ...popular, ...remaining].slice(0, 3);
  }, [safari]);

  useEffect(() => {
    if (!safari) return;
    const mapSection = document.getElementById('route-map');
    if (!mapSection || typeof IntersectionObserver === 'undefined') { setMapVisible(true); return; }
    const mapObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setMapVisible(true); mapObserver.disconnect(); }
    }, { rootMargin: '250px 0px' });
    mapObserver.observe(mapSection);
    return () => mapObserver.disconnect();
  }, [safari]);

  useEffect(() => {
    if (!safari || typeof IntersectionObserver === 'undefined') return;
    const sectionIds = ['overview', 'pricing', 'itinerary', 'cost', 'best-time', 'prepare', 'faq', 'route-map'];
    const nodes = sectionIds.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: '-120px 0px -65% 0px', threshold: [0, 0.2, 0.5] });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [safari, locale]);

  if (!safari && localeLoading) {
    return (
      <>
        <Navbar />
        <main className="min-h-[70vh] flex flex-col items-center justify-center pt-20">
          <LionWithJeepLoader />
          <p className="font-sans text-sm text-muted-foreground">{t.tours.loadingDepartures}</p>
        </main>
        <Footer />
      </>
    );
  }
  if (!safari) {
    return (
      <>
        <Navbar />
        <main className="min-h-[70vh] flex flex-col items-center justify-center pt-20 text-center">
          <h1 className="font-sans font-semibold text-2xl text-foreground">{t.tours.notFound}</h1>
          <Link href="/tours" className="mt-6 inline-flex items-center gap-2 bg-teal px-5 py-3 font-sans text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            {t.tours.backToAll} <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const tt = t.tours;
  const pricingCopy = getPricingCopy(locale);
  const priceRecord = resolveSafariPrice(safari);
  const startingPrice = safariStartingPrice(priceRecord);
  const bookingHref = `/booking?program=${encodeURIComponent(safari.id)}&programName=${encodeURIComponent(safari.name)}&season=${selectedSeason}`;
  const mappedDestinationSlugs = getRegionalSafariDestinationSlugs(safari.id);
  const safariDestinationSlugs: string[] = mappedDestinationSlugs.length > 0 ? mappedDestinationSlugs : safari.tabs;
  const relatedDestinations = destinations.filter(d => safariDestinationSlugs.includes(d.slug)).map(d => getLocalizedSafariDestination(d, locale));
  const wildlifeHighlights = Array.from(new Set(relatedDestinations.flatMap((destination) => {
    if (destination.slug !== 'tsavo') return destination.wildlifeHighlights;
    return safari.parks.flatMap((park) => destination.wildlifeByPark?.[park] || []);
  })));
  const firstPark = safari.parks[0] || '';
  const sectionLinks = [
    { id: 'overview', label: detail.overviewTitle },
    ...(priceRecord ? [{ id: 'pricing', label: pricingCopy.safariPricingTitle }] : []),
    { id: 'itinerary', label: tt.itinerary },
    { id: 'cost', label: tt.included },
    { id: 'best-time', label: tt.bestTimeTitle },
    { id: 'prepare', label: tt.packing },
    { id: 'faq', label: detail.faqs },
    { id: 'route-map', label: detail.routeTitle },
  ];
  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi! I'm interested in the ${safari.name}`)}`;
  const shareSafari = async () => {
    const url = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: safari.name, text: safari.tagline, url });
        setShareStatus('idle');
      } else {
        await navigator.clipboard.writeText(url);
        setShareStatus('copied');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setShareStatus('error');
    }
  };



  const facts = (
    <div className="flex flex-wrap items-center gap-3 mb-8">
      <div className="flex items-center gap-1.5 bg-warm rounded-full px-4 py-2 border border-border"><Clock className="w-4 h-4 text-foreground" /><span className="font-sans text-sm text-foreground font-semibold">{safari.days} {durationLabel(safari.days, 'day', locale)} / {safari.nights} {durationLabel(safari.nights, 'night', locale)}</span></div>
      <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-muted-foreground" /><div className="flex flex-wrap gap-1.5">{safari.parks.map((park, i) => <span key={i} className="bg-warm text-foreground font-sans text-xs px-2.5 py-1 rounded-full border border-border">{park}</span>)}</div></div>
    </div>
  );

  return (
    <>
      <Navbar />
      <main className="safari-detail-page overflow-x-hidden pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-8">
        <div className="relative min-h-[520px] h-[68vh] max-h-[760px] overflow-hidden sm:min-h-[520px]">
          <Image src={safari.image} alt={safari.name} fill priority className="object-cover" sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20" />
          <div className="absolute left-4 right-4 top-4 z-10 flex items-center justify-between sm:left-8 sm:right-8 sm:top-6">
            <Link href="/tours" prefetch aria-label={tt.backToAll} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
            <button type="button" onClick={shareSafari} aria-label={detail.shareTitle} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <Share2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-5 pb-8 pt-24 sm:px-8 sm:pb-12">
            <nav aria-label={detail.breadcrumbLabel} className="mb-4 flex flex-wrap items-center gap-2 text-sm text-white/90">
              <Link href="/" className="min-h-11 inline-flex items-center">{detail.home}</Link><span aria-hidden="true">/</span>
              <Link href="/tours" className="min-h-11 inline-flex items-center">{detail.safaris}</Link><span aria-hidden="true">/</span>
              <span>{firstPark}</span>
            </nav>
            <h1 className="max-w-4xl text-balance font-sans text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-5xl">{safari.name}</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/95">{safari.tagline}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-base text-white">
              <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-black/35 px-4"><Clock className="h-4 w-4" aria-hidden="true" />{safari.days} {durationLabel(safari.days, 'day', locale)} / {safari.nights} {durationLabel(safari.nights, 'night', locale)}</span>
              <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-black/35 px-4"><MapPin className="h-4 w-4" aria-hidden="true" />{safari.parks.join(' · ')}</span>
            </div>
          </div>
        </div>

        <div className="container-premium section-lg">
          <div className="lg:grid lg:grid-cols-3 lg:gap-10">
            <div className="lg:col-span-2">
              {facts}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{detail.fromPriceLabel}</p>
                  <p className="text-xl font-bold tabular-nums text-foreground">{startingPrice !== null ? `${startingPrice.toLocaleString('en-US')}` : detail.priceOnRequest}<span className="ml-1 text-sm font-normal text-muted-foreground">{detail.perPersonLabel}</span></p>
                </div>
                <Link href={bookingHref} onClick={() => trackConversion('booking_started', { location: 'safari_detail_intro' })} className={BOOKING_BUTTON_CLASS}>{detail.bookNow}</Link>
              </div>
              <nav aria-label={detail.sectionNavigationLabel} className="sticky top-16 z-30 -mx-4 mb-8 lg:top-20 flex gap-2 overflow-x-auto border-y border-border bg-white/95 px-4 py-2 shadow-sm backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
                {sectionLinks.map((item) => <a key={item.id} href={`#${item.id}`} aria-current={activeSection === item.id ? 'location' : undefined} onClick={() => setActiveSection(item.id)} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${activeSection === item.id ? 'bg-primary text-primary-foreground' : 'bg-surface text-foreground hover:bg-secondary'}`}>{item.label}</a>)}
              </nav>
              <section id="overview" className="mb-8 scroll-mt-32">
                <h2 className="mb-3 font-sans text-xl font-semibold text-foreground">{tt.whyTitle}</h2>
                <p className="text-base leading-relaxed text-foreground">{safari.tagline || answerCapsule || ''}</p>
                <div className="mt-5 flex flex-wrap gap-2">{safari.highlights.map((h, i) => <span key={i} className="rounded-full border border-border bg-warm px-3 py-2 text-base text-foreground">{h}</span>)}</div>
              </section>
              {priceRecord && <SafariPricingSection record={priceRecord} locale={locale} className="mb-8" bookHref={bookingHref} bookLabel={detail.bookNow} selectedSeason={selectedSeason} onSeasonChange={setSelectedSeason} seasonLabel={detail.seasonLabel} />}

              <section id="itinerary" className="mb-10 scroll-mt-36 lg:scroll-mt-44">
                <h2 className="mb-3 font-sans text-xl font-semibold text-foreground">{tt.itinerary}</h2>
                {detail.drivingDisclaimer && <p className="mb-4 rounded-lg bg-surface px-3 py-2 text-sm leading-relaxed text-muted-foreground">{detail.drivingDisclaimer}</p>}
                <p className="mb-4 text-base font-semibold text-foreground">{detail.routeLabel}: {safari.parks.join(' → ')}</p>
                {safari.itinerary.length > 0 ? (
                  <div className="space-y-3">
                    {safari.itinerary.map((day, index) => (
                      <details key={day.day || index} className="overflow-hidden rounded-xl border border-border bg-white" open={index === 0}>
                        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 text-base font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-sm">{index + 1}</span>
                          <span className="min-w-0 flex-1">{day.title}</span>
                          <ChevronDown className="h-5 w-5 shrink-0 transition-transform" aria-hidden="true" />
                        </summary>
                        <div className="space-y-4 border-t border-border p-4">
                          {day.morning && <div className="flex gap-3"><Sun className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" /><div><h3 className="font-semibold text-foreground">{tt.morning}</h3><p className="text-base leading-relaxed text-foreground">{day.morning}</p></div></div>}
                          {day.afternoon && <div className="flex gap-3"><Sunset className="mt-1 h-5 w-5 shrink-0 text-foreground" aria-hidden="true" /><div><h3 className="font-semibold text-foreground">{tt.afternoon}</h3><p className="text-base leading-relaxed text-foreground">{day.afternoon}</p></div></div>}
                          {day.overnight && <div className="flex gap-3"><MoonStar className="mt-1 h-5 w-5 shrink-0 text-foreground" aria-hidden="true" /><div><h3 className="font-semibold text-foreground">{tt.overnight}</h3><p className="text-base leading-relaxed text-foreground">{day.overnight}</p></div></div>}
                        </div>
                      </details>
                    ))}
                  </div>
                ) : <p className="rounded-xl border border-border bg-white p-5 text-base text-muted-foreground">{detail.noItinerary}</p>}
              </section>

              {guideSlot}

              <section id="route-map" className="mb-8 scroll-mt-36 lg:scroll-mt-44">
                <h2 className="mb-3 font-sans text-xl font-semibold text-foreground">{detail.routeTitle}</h2>
                <p className="mb-4 text-base leading-relaxed text-muted-foreground">{detail.routeDescription}</p>
                {itineraryStops.length ? (mapVisible ? <SafariRouteMap stops={mapStops} safariTitle={safari.name} activeDay={activeMapDay} onSelectDay={setActiveMapDay} /> : <div className="h-[360px] w-full animate-pulse rounded-2xl bg-surface sm:h-[480px]" aria-label={detail.mapLoading} />) : <div className="flex h-[280px] items-center justify-center rounded-xl border border-border bg-surface text-base text-muted-foreground">{detail.mapUnavailable}</div>}
              </section>



              <SafariAccommodationSection
                safariSlug={slug ?? safari.id}
                lodges={safari.lodges}
                initialAccommodations={initialAccommodations}
                initialLocale={initialLocale}
              />

              {wildlifeHighlights.length > 0 && (
                <div className="mt-6 bg-white rounded-xl border border-border shadow-sm p-6">
                  <div className="flex items-center gap-1.5 mb-3"><PawPrint className="w-4 h-4 text-teal" /><h2 className="font-sans font-semibold text-lg text-foreground">{tt.wildlifeTitle}</h2></div>
                  <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2">{wildlifeHighlights.map((w, i) => (
                    <li key={i} className="flex items-start gap-2"><span className="w-1.5 h-1.5 bg-teal rounded-full flex-shrink-0 mt-2" /><span className="font-sans text-sm text-foreground leading-relaxed">{w}</span></li>
                  ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Quote sidebar - desktop */}
            <div className="hidden lg:block">
              <QuoteSidebar safari={safari} tt={tt} detail={detail} locale={locale} bookingHref={bookingHref} />
            </div>

            {/* Related safaris - spans all three columns of the page grid */}
            {relatedSafaris.length > 0 && (
              <section className="mt-12 lg:col-span-3">
                <div className="flex items-end justify-between gap-4 mb-5">
                  <h2 className="font-sans font-semibold text-xl sm:text-2xl text-foreground">{detail.youMightAlsoLike}</h2>
                  <Link href="/tours" className="font-sans text-sm font-semibold text-teal hover:text-primary transition-colors">{tt.backToAll} →</Link>
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {relatedSafaris.map((item) => {
                    const localized = getLocalizedSafari(item, safariLocale);
                    return (
                      <TourCard
                        key={item.id}
                        href={`/safaris/${safariRouteSlug(item)}`}
                        image={item.image}
                        imageAlt={localized.name}
                        title={localized.name}
                        subtitle={item.parks.slice(0, 2).join(' · ')}
                        rating={item.rating}
                        duration={tourDuration(locale, item.days, item.nights)}
                        priceAmount={safariStartingPrice(resolveSafariPrice(item))}
                        locale={locale}
                      />
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Quote sidebar - mobile */}
          <div className="lg:hidden mt-10">
            <QuoteSidebar safari={safari} tt={tt} detail={detail} locale={locale} bookingHref={bookingHref} />
          </div>

          {/* Bottom CTAs */}
          <PricesPolicies locale={locale} className="mt-12" />
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={bookingHref} onClick={() => trackConversion('booking_started', { location: 'safari_detail_book' })} className={`${BOOKING_BUTTON_CLASS} flex-1`}>
              {detail.bookNow} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/contact" className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 py-4 font-sans font-semibold text-foreground shadow-sm hover:bg-secondary transition-colors">
              {t.nav.contact} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-white/95 px-4 pt-3 shadow-[0_-8px_28px_rgba(0,0,0,0.12)] backdrop-blur" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">{detail.fromPriceLabel}</p>
            <p className="truncate text-lg font-bold tabular-nums text-foreground">{startingPrice !== null ? `${startingPrice.toLocaleString('en-US')}` : detail.priceOnRequest}<span className="ml-1 text-xs font-normal text-muted-foreground">{detail.perPersonLabel}</span></p>
          </div>
          <Link href={bookingHref} onClick={() => trackConversion('booking_started', { location: 'safari_detail_sticky' })} className={`${BOOKING_BUTTON_CLASS} shrink-0`}>{detail.bookNow}</Link>
        </div>
      </div>
    </>
  );
}
