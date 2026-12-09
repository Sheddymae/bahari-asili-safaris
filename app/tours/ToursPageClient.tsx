'use client';

import { useEffect, useState, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ArrowRight, CalendarDays, Clock3, MapPin, ChevronRight } from 'lucide-react';
import PageShell from '@/components/PageShell';
import AnimateOnScroll from '@/components/AnimateOnScroll';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { safaris, excursions } from '@/lib/safari-catalogue';
import { getGroupTours, type GroupTour } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { groupDepartureLabels } from '@/lib/group-departure-i18n';
import { getLocalizedSafari, type SafariLocale } from '@/lib/safari-content-i18n';
import { getLocalizedExcursion, type SupportedLocale } from '@/lib/excursion-content-i18n';
import { safariRouteSlug } from '@/lib/safari-slugs';
import {
  resolveSafariPrice,
  safariStartingPrice,
  getExcursionPriceById,
  excursionStartingPrice,
} from '@/lib/pricing-2027';
import { PriceFrom } from '@/components/pricing/PriceFrom';
import { LionWithJeepLoader, SafariJeepLoader } from '@/components/loading';

const BookingModal = dynamic(() => import('@/components/BookingModal'), { ssr: false });

function safariFromPrice(safari: { id: string }): number | null {
  return safariStartingPrice(resolveSafariPrice(safari));
}

function excursionFromPrice(excursion: { id: string }): number | null {
  return excursionStartingPrice(getExcursionPriceById(excursion.id));
}

function isDayTrip(duration: string): boolean {
  const d = duration.toLowerCase();
  if (d.includes('night')) return false;
  const multiDayMatch = d.match(/(\d+)\s*day/);
  if (multiDayMatch && parseInt(multiDayMatch[1], 10) > 1) return false;
  return true;
}

function formatDepartureDate(iso: string, locale: string) {
  const intl = locale === 'zh' ? 'zh-CN' : locale === 'ar' ? 'ar' : locale === 'sw' ? 'sw-KE' : `${locale}-${locale === 'de' ? 'DE' : locale === 'fr' ? 'FR' : locale === 'it' ? 'IT' : locale === 'es' ? 'ES' : 'GB'}`;
  return new Date(iso + 'T00:00:00').toLocaleDateString(intl, { month: 'short', day: 'numeric' });
}

function staggerDelay(index: number) {
  return Math.min(index * 70, 350);
}

function ToursPageInner() {
  const { t, locale } = useLanguage();
  const groupLabels = groupDepartureLabels[locale];
  const [programs, setPrograms] = useState<typeof safaris>([]);
  const [managedExcursions, setManagedExcursions] = useState<typeof excursions>(excursions);
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'day' ? 'day' : searchParams.get('tab') === 'group' ? 'group' : 'private';
  const [activeTab, setActiveTab] = useState<'group' | 'private' | 'day'>(initialTab);
  const [groupTours, setGroupTours] = useState<GroupTour[] | null>(null);
  const [selectedTour, setSelectedTour] = useState<string | null>(null);
  const [programsLoading, setProgramsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getGroupTours()
      .then((tours) => { if (active) setGroupTours(tours); })
      .catch(() => { if (active) setGroupTours([]); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    fetch('/api/excursions', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (active && d.success && Array.isArray(d.excursions)) setManagedExcursions(d.excursions); })
      .catch(() => { /* static catalogue remains available */ });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    setProgramsLoading(true);
    fetch(`/api/programs?locale=${locale}`)
      .then((r) => r.json())
      .then((d) => { if (active) setPrograms(d.success && Array.isArray(d.programs) ? d.programs : []); })
      .catch(() => { if (active) setPrograms([]); })
      .finally(() => { if (active) setProgramsLoading(false); });
    return () => { active = false; };
  }, [locale]);

  const dayTrips = useMemo(() => managedExcursions.filter((e) => isDayTrip(e.duration)), [managedExcursions]);
  const openBooking = useCallback((name: string) => setSelectedTour(name), []);
  const closeBooking = useCallback(() => setSelectedTour(null), []);

  const tabClass = 'min-h-12 min-w-0 flex-1 rounded-xl px-2 py-3 font-sans text-xs font-semibold leading-tight text-muted-foreground transition-colors data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

  return (
    <PageShell>
      {/* ===== HERO SECTION ===== */}
      <section aria-labelledby="tours-heading" className="relative bg-teal overflow-hidden">
        <div className="absolute inset-0 bg-[url('/images/safaris/safari-experience-tsavo.jpg')] bg-cover bg-center opacity-25" aria-hidden="true" />
        <div className="relative container-premium section-lg">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-sans text-xs font-semibold tracking-widest text-white/80 backdrop-blur-sm mb-4">
              {t.nav.tours}
            </span>
            <h1 id="tours-heading" className="font-sans font-semibold text-white leading-[1.05] mb-4">
              {t.tours.title} <span className="block text-white/90">{t.tours.titleHighlight}</span>
            </h1>
            <p className="font-sans text-white/80 text-lg leading-relaxed mb-8 max-w-lg">
              {t.tours.noPricesNote}
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a href="#tour-options" onClick={() => setActiveTab('private')} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/70 px-7 py-3.5 font-sans text-[0.9375rem] font-semibold text-white transition-colors hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2">
                {t.tours.private} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link href="/contact" className="btn-pill btn-pill-orange flex items-center justify-center gap-2">
                {t.nav.contact} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== TOUR OPTIONS ===== */}
      <div id="tour-options" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'group' | 'private' | 'day')} className="w-full">
          <div className="mb-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <TabsList aria-label={t.nav.tours} className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl border border-border bg-white p-1 sm:max-w-xl">
              <TabsTrigger value="group" className={tabClass}>{t.tours.groupJoining}</TabsTrigger>
              <TabsTrigger value="private" className={tabClass}>{t.tours.private}</TabsTrigger>
              <TabsTrigger value="day" className={tabClass}>{t.tours.dayTrips}</TabsTrigger>
            </TabsList>
          </div>

          {/* Group joining tours */}
          <TabsContent value="group" className="mt-0 focus-visible:outline-none">
            {groupTours === null ? (
              <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 pt-20">
                <SafariJeepLoader />
                <p className="font-sans text-sm text-muted-foreground">Loading group departures…</p>
              </div>
            ) : groupTours.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white px-5 py-16 text-center sm:py-20">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-warm text-foreground"><CalendarDays className="h-5 w-5" aria-hidden="true" /></span>
                <p className="font-sans text-sm leading-6 text-muted-foreground">{t.tours.noOpenDepartures}</p>
                <Link href="/contact" className="mt-6 inline-flex items-center justify-center gap-2 bg-teal px-5 py-3 font-sans text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  {t.nav.contact} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-3">
                {groupTours.map((gt, i) => {
                  const date = formatDepartureDate(gt.departure_date, locale);
                  const seats = gt.seats_left;
                  const summary = gt.joined_names.length > 0 && gt.joined_nationality
                    ? groupLabels.joining.replace('{count}', String(gt.joined_names.length)).replace('{nationality}', gt.joined_nationality).replace('{date}', date).replace('{seats}', String(seats)).replace('{seatWord}', seats === 1 ? groupLabels.seat : groupLabels.seats)
                    : `${groupLabels.seatsLeft.replace('{seats}', String(seats))} — ${groupLabels.firstToJoin}`;
                  return (
                    <AnimateOnScroll key={gt.id} direction="up" delay={staggerDelay(i)}>
                      <article className="flex h-full flex-col border border-border bg-white rounded-xl shadow-sm transition-all duration-300 hover:border-primary hover:shadow-lg">
                        <div className="mb-4 flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-warm text-foreground"><CalendarDays className="h-5 w-5" aria-hidden="true" /></span>
                          <div><p className="font-sans text-xs text-muted-foreground">{t.tours.groupJoining}</p><p className="font-sans text-sm font-semibold text-foreground">{date}</p></div>
                        </div>
                        <h3 className="font-sans font-semibold text-lg leading-snug text-foreground">{gt.safari_name}</h3>
                        <p className="mt-3 flex-1 font-sans text-sm leading-6 text-muted-foreground">{summary}</p>
                        <button type="button" onClick={() => openBooking(gt.safari_name)} className="mt-auto inline-flex items-center justify-center gap-2 bg-teal px-4 py-3 font-sans text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-all">
                          {t.inquiryStatus.requestToJoin} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </article>
                    </AnimateOnScroll>
                  );
                })}
              </div>
            )
          }
          </TabsContent>

          {/* Private safaris - Featured first card + supporting cards */}
          <TabsContent value="private" className="mt-0 focus-visible:outline-none">
            {programsLoading ? (
              <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 pt-20">
                <SafariJeepLoader />
                <p className="font-sans text-sm text-muted-foreground">Loading safari itineraries…</p>
              </div>
            ) : programs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white px-5 py-16 text-center sm:py-20">
                <p className="font-sans text-sm leading-6 text-muted-foreground">{t.tours.noOpenDepartures}</p>
                <Link href="/contact" className="mt-6 inline-flex items-center justify-center gap-2 bg-teal px-5 py-3 font-sans text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  {t.nav.contact} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="grid gap-8 lg:grid-cols-4 lg:grid-rows-2">
                {/* Featured safari - spans 2 columns */}
                {programs[0] && (
                  <article
                    key={programs[0].id}
                    className="lg:col-span-2 lg:row-span-2 group relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary hover:shadow-lg"
                  >
                    <div className="relative h-[320px] lg:h-[520px] overflow-hidden">
                      <Link href={`/safaris/${safariRouteSlug(programs[0])}`} className="block h-full w-full">
                        <Image
                          src={programs[0].image}
                          alt={getLocalizedSafari(programs[0], locale as SafariLocale).name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors" />
                        <div className="absolute top-6 left-6">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3 py-1 font-sans text-[10px] font-semibold text-white">
                            <Clock3 className="h-3 w-3" />
                            {programs[0].days}D{programs[0].nights > 0 && ` / ${programs[0].nights}N`}
                          </span>
                        </div>
                        <div className="absolute bottom-6 left-6 right-6">
                          <h3 className="font-sans font-semibold text-xl text-white leading-tight mb-2">{getLocalizedSafari(programs[0], locale as SafariLocale).name}</h3>
                          <p className="font-sans text-sm text-white/90 leading-relaxed line-clamp-3">{getLocalizedSafari(programs[0], locale as SafariLocale).parks.slice(0, 3).join(' · ')}</p>
                        </div>
                      </Link>
                    </div>
                    <div className="p-6 pt-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-sans font-semibold text-lg text-foreground">{getLocalizedSafari(programs[0], locale as SafariLocale).name}</h3>
                        <Link
                          href={`/safaris/${safariRouteSlug(programs[0])}`}
                          className="text-sm font-semibold text-teal hover:text-primary transition-colors"
                        >
                          View details <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-6 line-clamp-2">{getLocalizedSafari(programs[0], locale as SafariLocale).parks.slice(0, 3).join(' · ')}</p>
                      <PriceFrom amount={safariFromPrice(programs[0])} locale={locale} className="mb-4" />
                      <button
                        type="button"
                        onClick={() => openBooking(getLocalizedSafari(programs[0], locale as SafariLocale).name)}
                        className="btn-pill btn-pill-orange w-full flex items-center justify-center gap-2"
                      >
                        Book this safari <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                )}
                {/* Supporting safari cards */}
                {programs.slice(1, 6).map((s, i) => {
                  const content = getLocalizedSafari(s, locale as SafariLocale);
                  return (
                    <AnimateOnScroll key={s.id} direction="up" delay={staggerDelay(i)}>
                      <article className="group relative overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-md">
                        <div className="relative h-[200px] overflow-hidden">
                          <Link href={`/safaris/${safariRouteSlug(s)}`} className="block h-full w-full">
                            <Image
                              src={s.image}
                              alt={content.name}
                              fill
                              sizes="(max-width: 640px) 100vw, 25vw"
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-black/15 group-hover:bg-black/25 transition-colors" />
                            <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 bg-white/95 px-3 py-2 font-sans text-xs font-semibold text-foreground shadow-sm">
                              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{s.days}D / {s.nights}N
                            </span>
                          </Link>
                        </div>
                        <div className="p-5">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-sans font-semibold text-base text-foreground">{content.name}</h3>
                            <Link
                              href={`/safaris/${safariRouteSlug(s)}`}
                              className="text-xs font-semibold text-teal hover:text-primary transition-colors"
                            >
                              View <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                          <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">{content.parks.slice(0, 3).join(' · ')}</p>
                          <PriceFrom amount={safariFromPrice(s)} locale={locale} size="sm" className="mb-4" />
                          <button
                            type="button"
                            onClick={() => openBooking(content.name)}
                            className="btn-pill btn-pill-orange w-full flex items-center justify-center gap-2 text-xs"
                          >
                            Book this safari <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </article>
                    </AnimateOnScroll>
                  );
                })}
              </div>
            )
          }
          </TabsContent>

          {/* Day trips */}
          <TabsContent value="day" className="mt-0 focus-visible:outline-none">
            {dayTrips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white px-5 py-16 text-center font-sans text-sm text-muted-foreground">{t.tours.noOpenDepartures}</div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-4">
                {dayTrips.map((e, i) => {
                  const content = getLocalizedExcursion(e, locale as SupportedLocale);
                  return (
                    <AnimateOnScroll key={e.id} direction="up" delay={staggerDelay(i)}>
                      <article className="group relative overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary hover:shadow-md">
                        <div className="relative h-[200px] overflow-hidden">
                          <Link href={`/excursions/${e.id}`} prefetch aria-label={`${t.excursions.viewExcursion}: ${content.name}`} className="block h-full w-full">
                            <Image src={e.image} alt={content.name} fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                            <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-2 bg-white/95 px-3 py-2 font-sans text-xs font-semibold text-foreground shadow-sm"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{content.duration}</span>
                          </Link>
                        </div>
                        <div className="p-5">
                          <h3 className="font-sans font-semibold text-base text-foreground mb-2">
                            <Link href={`/excursions/${e.id}`} prefetch className="hover:text-primary transition-colors">{content.name}</Link>
                          </h3>
                          <PriceFrom amount={excursionFromPrice(e)} locale={locale} size="sm" className="mb-3" />
                          <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                            <Link href={`/excursions/${e.id}`} prefetch className="inline-flex min-h-11 items-center gap-1.5 font-sans text-sm font-semibold text-foreground underline decoration-border decoration-2 underline-offset-4 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                              {t.excursions.viewExcursion}
                            </Link>
                            <button type="button" onClick={() => openBooking(content.name)} className="inline-flex min-h-11 items-center gap-2 font-sans text-sm font-semibold text-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                              {t.common.bookNow} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    </AnimateOnScroll>
                  );
                })}
              </div>
            )
          }
          </TabsContent>
        </Tabs>
      </div>
      {selectedTour && <BookingModal isOpen={!!selectedTour} onClose={closeBooking} selectedTour={selectedTour} />}
    </PageShell>
  );
}

export default function ToursPageClient() {
  return <Suspense fallback={<><div className="min-h-screen bg-warm" /><LionWithJeepLoader /></>}><ToursPageInner /></Suspense>;
}
