'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, MapPin, Building2, Sun, Sunset, MoonStar, Check, ArrowLeft, PawPrint, MessageCircle, Share2, ChevronRight } from 'lucide-react';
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
import ItineraryWithMap from '@/components/ItineraryWithMap';
import { LionWithJeepLoader } from '@/components/loading';
import { resolveStops } from '@/lib/kenya-safari-locations';
import { durationLabel, tourDuration } from '@/lib/format';
import { resolveSafariPrice, safariStartingPrice } from '@/lib/pricing-2027';
import { safariRouteSlug } from '@/lib/safari-slugs';
import { TourCard } from '@/components/design-system';
import { getPricingCopy } from '@/lib/pricing-i18n';
import { SafariPricingSection } from '@/components/pricing/SafariPricingSection';
import { PricesPolicies } from '@/components/pricing/PricesPolicies';

const WHATSAPP_NUMBER = '254101923355';

function QuoteSidebar({ safari, tt, detail, locale }: { safari: Safari; tt: any; detail: SafariDetailTranslation; locale: string }) {
  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi! I'm interested in the ${safari.name}`)}`;
  return (
    <aside className="rounded-xl border border-border bg-white p-6 shadow-sm lg:sticky lg:top-24">
      <div className="mb-6">
        <h2 className="font-sans font-semibold text-lg text-foreground leading-tight">{safari.name}</h2>
        <p className="font-sans text-sm text-muted-foreground mt-1">{safari.days} {durationLabel(safari.days, 'day', locale)} / {safari.nights} {durationLabel(safari.nights, 'night', locale)}</p>
      </div>
      <div className="space-y-3">
        <Link href={`/book?program=${encodeURIComponent(safari.id)}`} onClick={() => trackConversion('booking_started', { location: 'safari_detail_quote' })} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal px-5 py-4 font-sans font-semibold text-white shadow-sm hover:bg-primary-hover transition-all">
          {detail.quoteTitle}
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

export default function SafariDetailEnhanced({ safari: initialSafari, slug, guideSlot, answerCapsule }: { safari: Safari | null; slug?: string; guideSlot?: ReactNode; answerCapsule?: string }) {
  const { t, locale } = useLanguage();
  const [safari, setSafari] = useState<Safari | null>(initialSafari);
  const [localeLoading, setLocaleLoading] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'error'>('idle');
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
      description: [
        day.morning && `${labels.morning}: ${day.morning}`,
        day.afternoon && `${labels.afternoon}: ${day.afternoon}`,
        day.overnight && `${labels.overnight}: ${day.overnight}`,
      ].filter(Boolean).join(' · '),
    }));
    return resolveStops(rawDays);
  }, [safari, t.tours]);

  const relatedSafaris = useMemo(() => {
    if (!safari) return [];
    const currentParks = new Set(safari.parks);
    const others = safariCatalogue.filter(item => item.id !== safari.id);
    const overlap = others.filter(item => item.parks.some(park => currentParks.has(park)));
    const popular = others.filter(item => item.popular && !overlap.some(match => match.id === item.id));
    const remaining = others.filter(item => !overlap.some(match => match.id === item.id) && !popular.some(match => match.id === item.id));
    return [...overlap, ...popular, ...remaining].slice(0, 3);
  }, [safari]);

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
  const mappedDestinationSlugs = getRegionalSafariDestinationSlugs(safari.id);
  const safariDestinationSlugs: string[] = mappedDestinationSlugs.length > 0 ? mappedDestinationSlugs : safari.tabs;
  const relatedDestinations = destinations.filter(d => safariDestinationSlugs.includes(d.slug)).map(d => getLocalizedSafariDestination(d, locale));
  const wildlifeHighlights = Array.from(new Set(relatedDestinations.flatMap((destination) => {
    if (destination.slug !== 'tsavo') return destination.wildlifeHighlights;
    return safari.parks.flatMap((park) => destination.wildlifeByPark?.[park] || []);
  })));
  const firstPark = safari.parks[0] || '';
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
      <main className="overflow-x-hidden">
        {/* Hero image */}
        <div className="relative h-[55vh] min-h-[400px] overflow-hidden">
          <Image src={safari.image} alt={safari.name} fill priority className="object-cover" sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
            <nav aria-label="Breadcrumb" className="mb-4">
              <div className="flex flex-wrap items-center gap-1.5 text-sm font-sans">
                <Link href="/" className="text-white hover:text-white/90 transition-colors">{detail.home}</Link>
                <span className="text-white/50">/</span>
                <Link href="/tours" className="text-white hover:text-white/90 transition-colors">{detail.safaris}</Link>
                <span className="text-white/50">/</span>
                <Link href="/tours" className="text-white hover:text-white/90 transition-colors">{firstPark}</Link>
                <span className="text-white/50">/</span>
                <span className="text-white font-medium" aria-current="page">{safari.name}</span>
              </div>
            </nav>
            <h1 className="font-sans font-semibold text-3xl sm:text-4xl lg:text-5xl text-white leading-tight mb-2">{safari.name}</h1>
            <p className="font-sans text-sm text-white/90">{safari.tagline}</p>
          </div>
          <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <Link href="/tours" prefetch className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-white">
              <ArrowLeft className="w-4 h-4" /> {tt.backToAll}
            </Link>
            <button type="button" onClick={shareSafari} className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white px-3 py-3 font-sans text-sm font-semibold text-foreground backdrop-blur-sm hover:bg-primary hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-white" aria-label={detail.shareTitle}>
              <Share2 className="h-4 w-4" aria-hidden="true" />{detail.shareTitle}
            </button>
          </div>
        </div>

        <div className="container-premium section-lg">
          <div className="lg:grid lg:grid-cols-3 lg:gap-10">
            <div className="lg:col-span-2">
              {facts}
              <nav aria-label="Safari sections" className="sticky top-16 z-30 mb-8 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-white p-2 shadow-sm">
                <a href="#itinerary" className="rounded-lg px-3 py-2 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors">{tt.itinerary}</a>
                {priceRecord && (
                  <a href="#pricing" className="rounded-lg px-3 py-2 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors">{pricingCopy.safariPricingTitle}</a>
                )}
                <a href="#cost" className="rounded-lg px-3 py-2 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors">{tt.included}</a>
                <a href="#best-time" className="rounded-lg px-3 py-2 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors">{tt.bestTimeTitle}</a>
                <a href="#prepare" className="rounded-lg px-3 py-2 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors">{tt.packing}</a>
                <a href="#who-its-for" className="rounded-lg px-3 py-2 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors">{detail.whoItSuits}</a>
                <a href="#faq" className="rounded-lg px-3 py-2 font-sans text-sm font-semibold text-foreground hover:bg-primary hover:text-white transition-colors">{detail.faqs}</a>
              </nav>
              <div className="mb-8"><h2 className="font-sans font-semibold text-xl text-foreground mb-3">{tt.whyTitle}</h2><p className="font-sans text-foreground text-base leading-relaxed">{answerCapsule || safari.tagline}</p></div>
              <div className="flex flex-wrap gap-2 mb-8">{safari.highlights.map((h, i) => <span key={i} className="bg-warm text-foreground font-sans text-sm px-3 py-1.5 rounded-full border border-border">{h}</span>)}</div>

              {priceRecord && <SafariPricingSection record={priceRecord} locale={locale} className="mb-10" />}

              <section id="itinerary" className="mb-10 scroll-mt-28">
                <h2 className="mb-3 font-sans font-semibold text-xl text-foreground">{tt.itinerary}</h2>
                <p className="mb-4 font-sans text-sm text-muted-foreground">{detail.drivingDisclaimer}</p>
                <p className="mb-4 font-sans text-sm font-semibold text-foreground">Route: {safari.parks.join(' → ')}</p>
                {itineraryStops.length > 0 ? (
                  <ItineraryWithMap stops={itineraryStops} safariTitle={safari.name} />
                ) : (
                  <div className="space-y-4">
                    {safari.itinerary.map((day, i) => (
                      <div key={i} className="border border-border rounded-xl overflow-hidden">
                        <div className="bg-teal px-5 py-3"><span className="font-sans font-semibold text-white text-sm">{day.day}</span><span className="font-sans text-white text-sm ml-2">{day.title}</span></div>
                        <div className="p-4 space-y-3">
                          {day.morning && (
                            <div className="flex gap-3"><Sun className="w-4 h-4 text-teal flex-shrink-0 mt-0.5" /><div><div className="font-sans text-xs font-semibold text-muted-foreground mb-0.5">{tt.morning}</div><p className="font-sans text-sm text-foreground leading-relaxed">{day.morning}</p></div></div>
                          )}
                          {day.afternoon && (
                            <div className="flex gap-3"><Sunset className="w-4 h-4 text-foreground flex-shrink-0 mt-0.5" /><div><div className="font-sans text-xs font-semibold text-muted-foreground mb-0.5">{tt.afternoon}</div><p className="font-sans text-sm text-foreground leading-relaxed">{day.afternoon}</p></div></div>
                          )}
                          {day.overnight && (
                            <div className="flex gap-3"><MoonStar className="w-4 h-4 text-foreground flex-shrink-0 mt-0.5" /><div><div className="font-sans text-xs font-semibold text-muted-foreground mb-0.5">{tt.overnight}</div><div className="font-sans text-sm text-foreground">{day.overnight}</div></div></div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="sr-only">{safari.itinerary.map((day, i) => <p key={i}>{day.title}. {day.morning} {day.afternoon} {day.overnight}</p>)}</div>
              </section>

              {guideSlot}

              <div className="mt-10 bg-white rounded-xl border border-border shadow-sm p-6">
                <div className="flex items-center gap-1.5 mb-3"><Building2 className="w-4 h-4 text-teal" /><h2 className="font-sans font-semibold text-lg text-foreground">{tt.accommodationTitle}</h2></div>
                <div className="flex flex-wrap gap-1.5">{safari.lodges.map((lodge, i) => <span key={i} className="bg-warm text-foreground font-sans text-sm px-3 py-1.5 rounded-lg border border-border">{lodge}</span>)}</div>
              </div>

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
              <QuoteSidebar safari={safari} tt={tt} detail={detail} locale={locale} />
            </div>

            {/* Related safaris */}
            {relatedSafaris.length > 0 && (
              <section className="mt-12">
                <div className="flex items-end justify-between gap-4 mb-5">
                  <h2 className="font-sans font-semibold text-xl sm:text-2xl text-foreground">{detail.youMightAlsoLike}</h2>
                  <Link href="/tours" className="font-sans text-sm font-semibold text-teal hover:text-primary transition-colors">{tt.backToAll} →</Link>
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
            <QuoteSidebar safari={safari} tt={tt} detail={detail} locale={locale} />
          </div>

          {/* Bottom CTAs */}
          <PricesPolicies locale={locale} className="mt-12" />
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link href={`/book?program=${encodeURIComponent(safari.id)}`} onClick={() => trackConversion('booking_started', { location: 'safari_detail_book' })} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal px-5 py-4 font-sans font-semibold text-white shadow-sm hover:bg-primary-hover transition-all">
              {tt.bookNow} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/contact" className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 py-4 font-sans font-semibold text-foreground shadow-sm hover:bg-secondary transition-colors">
              {t.nav.contact} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
