'use client';

import { useEffect, useState, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ArrowRight, CalendarDays } from 'lucide-react';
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
import { ButtonLink, TourCard, safariCardMeta, excursionCardMeta } from '@/components/design-system';
import { groupSafarisByCountry, type SafariCountry } from '@/lib/safari-countries';
import { getTourCardI18n } from '@/lib/tour-card-i18n';
import { tourDuration } from '@/lib/format';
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
  const cardCopy = getTourCardI18n(locale);
  const [programs, setPrograms] = useState<typeof safaris>([]);
  const [managedExcursions, setManagedExcursions] = useState<typeof excursions>(excursions);
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'day' ? 'day' : searchParams.get('tab') === 'group' ? 'group' : 'private';
  const [activeTab, setActiveTab] = useState<'group' | 'private' | 'day'>(initialTab);
  const [groupTours, setGroupTours] = useState<GroupTour[] | null>(null);
  const [selectedTour, setSelectedTour] = useState<string | null>(null);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [countryFilter, setCountryFilter] = useState<'all' | SafariCountry | 'other'>('all');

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

  // Private safaris: grouped by the country of the parks each package visits.
  // The filter bar narrows to one country; 'All' keeps the grouped sections.
  const countryGroups = useMemo(() => groupSafarisByCountry(programs), [programs]);
  const visibleGroups = useMemo(
    () => (countryFilter === 'all' ? countryGroups : countryGroups.filter((g) => g.key === countryFilter)),
    [countryGroups, countryFilter],
  );
  const countryLabel = useCallback(
    (key: SafariCountry | 'other') => (key === 'other' ? cardCopy.otherCountry : cardCopy.countries[key]),
    [cardCopy],
  );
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
              <ButtonLink href="/contact" variant="orange" size="lg">
                {t.nav.contact} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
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

          {/* Private safaris */}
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
              <>
                <div role="group" aria-label={cardCopy.countryFilterLabel} className="mb-10 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={countryFilter === 'all'}
                    onClick={() => setCountryFilter('all')}
                    className={`inline-flex min-h-[2.75rem] items-center rounded-full border px-4 py-2 font-sans text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                      countryFilter === 'all'
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-white text-foreground hover:bg-warm'
                    }`}
                  >
                    {cardCopy.allCountries} ({programs.length})
                  </button>
                  {countryGroups.map((group) => (
                    <button
                      key={group.key}
                      type="button"
                      aria-pressed={countryFilter === group.key}
                      onClick={() => setCountryFilter(group.key)}
                      className={`inline-flex min-h-[2.75rem] items-center rounded-full border px-4 py-2 font-sans text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                        countryFilter === group.key
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-white text-foreground hover:bg-warm'
                      }`}
                    >
                      {countryLabel(group.key)} ({group.items.length})
                    </button>
                  ))}
                </div>

                {visibleGroups.map((group) => (
                  <section key={group.key} aria-label={countryLabel(group.key)} className="mb-14 last:mb-0">
                    <h2 className="font-sans text-2xl font-semibold text-foreground">
                      {countryLabel(group.key)}{' '}
                      <span className="text-base font-normal text-muted-foreground">({group.items.length})</span>
                    </h2>
                    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                      {group.items.map((s) => {
                        const content = getLocalizedSafari(s, locale as SafariLocale);
                        const { badge, meta } = safariCardMeta(s, locale);
                        return (
                          <TourCard
                            key={s.id}
                            href={`/safaris/${safariRouteSlug(s)}`}
                            image={s.image}
                            imageAlt={content.name}
                            kicker={content.parks.slice(0, 3).join(' · ')}
                            title={content.name}
                            subtitle={content.tagline}
                            rating={s.rating}
                            duration={tourDuration(locale, s.days, s.nights)}
                            meta={meta}
                            badge={badge}
                            priceAmount={safariFromPrice(s)}
                            locale={locale}
                          />
                        );
                      })}
                    </div>
                  </section>
                ))}
              </>
            )
          }
          </TabsContent>

          {/* Day trips */}
          <TabsContent value="day" className="mt-0 focus-visible:outline-none">
            {dayTrips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white px-5 py-16 text-center font-sans text-sm text-muted-foreground">{t.tours.noOpenDepartures}</div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {dayTrips.map((e) => {
                  const content = getLocalizedExcursion(e, locale as SupportedLocale);
                  const { badge, meta } = excursionCardMeta(e, locale);
                  return (
                    <TourCard
                      key={e.id}
                      href={`/excursions/${e.id}`}
                      image={e.image}
                      imageAlt={content.name}
                      kicker={content.startingLocation || content.duration}
                      title={content.name}
                      subtitle={content.description}
                      duration={content.duration}
                      meta={meta}
                      badge={badge}
                      priceAmount={excursionFromPrice(e)}
                      locale={locale}
                    />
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
