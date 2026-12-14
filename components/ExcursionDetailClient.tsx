'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Clock, MapPin, Check, X, Info, Sparkles, BookOpen, ChevronRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/contexts/LanguageContext';
import { type Excursion, excursions } from '@/lib/tours-data';
import { getLocalizedExcursion, type SupportedLocale } from '@/lib/excursion-content-i18n';
import { excursionExperienceContent } from '@/lib/excursion-experience-content';
import { getExcursionPriceById, excursionStartingPrice, formatUsd } from '@/lib/pricing-2027';
import { getPricingCopy } from '@/lib/pricing-i18n';
import { ExcursionPricingPanel } from '@/components/pricing/ExcursionPricingPanel';
import { PricesPolicies } from '@/components/pricing/PricesPolicies';
import { TourCard, ButtonLink } from '@/components/design-system';
import { trackConversion } from '@/components/Analytics';

const ctaCopy: Record<Exclude<SupportedLocale, 'en'>, { title: string; description: string }> = {
  it: { title: 'Richiedi informazioni su questa escursione', description: 'Indicaci le date e il numero di partecipanti: confermeremo la disponibilità e potremo suggerire un safari da abbinare.' },
  fr: { title: 'Demandez des informations sur cette excursion', description: 'Indiquez-nous vos dates et le nombre de voyageurs : nous confirmerons la disponibilité et pourrons proposer un safari complémentaire.' },
  es: { title: 'Solicita información sobre esta excursión', description: 'Díganos sus fechas y el número de viajeros: confirmaremos la disponibilidad y podremos sugerir un safari para combinar.' },
  de: { title: 'Informationen zu diesem Ausflug anfragen', description: 'Nennen Sie uns Ihre Reisedaten und Gruppengröße. Wir bestätigen die Verfügbarkeit und schlagen auf Wunsch eine passende Safari vor.' },
  ar: { title: 'اطلب معلومات عن هذه الرحلة', description: 'أخبرنا بتواريخ السفر وعدد المسافرين وسنؤكد التوفر ونقترح رحلة سفاري مناسبة عند الحاجة.' },
  zh: { title: '咨询这项体验', description: '告诉我们您的日期和人数，我们会确认可用性，并可为您推荐适合搭配的野生动物之旅。' },
  sw: { title: 'Uliza kuhusu safari hii', description: 'Tuambie tarehe zako na idadi ya wasafiri; tutathibitisha nafasi na tunaweza kupendekeza safari ya wanyamapori ya kuunganisha.' }
};

export default function ExcursionDetailClient({ excursion }: { excursion: Excursion }) {
  const { t, locale } = useLanguage();
  const content = getLocalizedExcursion(excursion, locale as SupportedLocale);
  const ee = t.excursions;
  const rich = locale === 'en' ? excursionExperienceContent[excursion.id] : undefined;
  const whatToExpect = rich?.whatToExpect ?? content.whatToExpect;
  const goodToKnow = rich?.goodToKnow ?? content.goodToKnow;
  const cta = locale === 'en'
    ? { title: ee.askAboutExcursion.replace('this excursion', content.name), description: 'Tell us your dates and group size — we’ll confirm availability and, if useful, suggest a safari to pair it with.' }
    : ctaCopy[locale as Exclude<SupportedLocale, 'en'>];
  const related = excursions.filter((e) => e.category === excursion.category && e.id !== excursion.id).slice(0, 3);
  const priceRecord = getExcursionPriceById(excursion.id);
  const pricing = getPricingCopy(locale);
  const fromPrice = formatUsd(excursionStartingPrice(priceRecord));
  const bookingHref = `/booking?tour=${encodeURIComponent(excursion.id)}`;

  /*
    The sticky mobile bar only appears while no other booking action is on
    screen: the hero buttons, the pricing card (which carries its own CTA) and
    the closing CTA block all suppress it, so the page never shows two primary
    actions at once.
  */
  const [showStickyCta, setShowStickyCta] = useState(false);
  const heroCtasRef = useRef<HTMLDivElement>(null);
  const closingCtaRef = useRef<HTMLDivElement>(null);
  const stickyBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const targets: Element[] = [];
    if (heroCtasRef.current) targets.push(heroCtasRef.current);
    const pricingSection = document.getElementById('pricing');
    if (pricingSection) targets.push(pricingSection);
    if (closingCtaRef.current) targets.push(closingCtaRef.current);
    if (targets.length === 0) return;

    const onScreen = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => onScreen.set(entry.target, entry.isIntersecting));
      setShowStickyCta(!Array.from(onScreen.values()).some(Boolean));
    });

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  /*
    Publish the bar height so the WhatsApp button can clear it while it is on
    screen, and drop the offset the moment the bar goes away.
  */
  useEffect(() => {
    const root = document.documentElement;
    if (!showStickyCta) {
      root.style.removeProperty('--sticky-bar-offset');
      return;
    }
    const el = stickyBarRef.current;
    if (!el) return;
    const publish = () => root.style.setProperty('--sticky-bar-offset', `${Math.round(el.getBoundingClientRect().height)}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--sticky-bar-offset');
    };
  }, [showStickyCta]);

  return (
    <>
      <Navbar />
      <main id="main-content" className="overflow-x-hidden">
        {/* Hero */}
        <header className="relative isolate overflow-hidden bg-foreground">
          <Image
            src={excursion.image}
            alt={content.name}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          {/* Readability scrim: strongest where the copy sits (bottom). */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-foreground/95 via-foreground/50 to-foreground/25"
          />
          <div className="container-premium relative flex min-h-[26rem] flex-col justify-end pb-10 pt-28 sm:min-h-[30rem] sm:pb-12 lg:min-h-[34rem] lg:pb-16">
            <Link
              href="/excursions"
              prefetch
              className="mb-6 inline-flex min-h-[2.75rem] w-fit items-center gap-1.5 rounded-full font-sans text-sm text-white/90 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {ee.backToAll}
            </Link>

            <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {ee.heroLocation}
              </span>
              <span aria-hidden="true" className="text-white/50">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {content.duration}
              </span>
            </p>

            <h1 className="max-w-3xl font-sans text-[2rem] font-semibold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[3.5rem]">
              {content.name}
            </h1>
            <p className="mt-4 max-w-2xl font-sans text-base leading-relaxed text-white/90 sm:text-lg">
              {content.description}
            </p>

            <div ref={heroCtasRef} className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <ButtonLink
                href={bookingHref}
                variant="orange"
                size="lg"
                onClick={() => trackConversion('booking_started', { location: 'excursion_detail_hero' })}
              >
                {ee.bookNow}
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="#pricing" variant="onImage" size="lg">
                {ee.heroSeePrices}
              </ButtonLink>
            </div>
          </div>
        </header>

        <div className="container-premium pb-16 pt-10 sm:pt-12 lg:pb-20 lg:pt-14">
          {content.startingLocation && <div className="flex items-center gap-2 mb-8 text-muted-foreground font-sans text-sm"><MapPin className="w-4 h-4 text-muted-foreground" />{content.startingLocation}</div>}
          <div className="flex flex-wrap gap-2 mb-10">{content.highlights.map((h, i) => <span key={i} className="bg-warm text-foreground font-sans text-sm px-3 py-1.5 rounded-full border border-border">{h}</span>)}</div>

          {priceRecord && (
            <ExcursionPricingPanel
              record={priceRecord}
              locale={locale}
              duration={content.duration}
              bookingHref={bookingHref}
              ctaLabel={ee.bookNow}
              onBookingClick={() => trackConversion('booking_started', { location: 'excursion_detail_pricing' })}
            />
          )}

          {/*
            Body: one reading column plus a booking-facts sidebar. Sections are
            separated by hairline rules instead of five identical white cards, so
            the page reads as an article rather than a stack of panels.
          */}
          <div className="mt-12 grid grid-cols-1 gap-y-10 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-0">
            <div className="lg:col-span-7">
              <section aria-labelledby="what-to-expect-heading">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                  <h2 id="what-to-expect-heading" className="font-sans text-xl font-semibold tracking-tight text-foreground lg:text-2xl">
                    {ee.whatToExpect}
                  </h2>
                </div>
                <hr className="mt-4 border-border" />
                <ul className="mt-5 max-w-[68ch] space-y-3">
                  {whatToExpect.map((line, i) => (
                    <li key={i} className="flex gap-3 font-sans text-[0.9375rem] leading-7 text-foreground sm:text-base sm:leading-8">
                      <span className="mt-[0.6875rem] h-1.5 w-1.5 shrink-0 rounded-full bg-teal" aria-hidden="true" />
                      {line}
                    </li>
                  ))}
                </ul>
              </section>

              {rich?.story && (
                <section aria-labelledby="story-heading" className="mt-10 border-t border-border pt-10">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                    <h2 id="story-heading" className="font-sans text-xl font-semibold tracking-tight text-foreground lg:text-2xl">
                      The story behind the experience
                    </h2>
                  </div>
                  <p className="mt-5 max-w-[68ch] font-sans text-[0.9375rem] leading-8 text-foreground sm:text-base">
                    {rich.story}
                  </p>
                </section>
              )}

              <section aria-labelledby="good-to-know-heading" className="mt-10 border-t border-border pt-10">
                <div className="flex items-center gap-2">
                  <Info className="h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                  <h2 id="good-to-know-heading" className="font-sans text-xl font-semibold tracking-tight text-foreground lg:text-2xl">
                    {ee.goodToKnow}
                  </h2>
                </div>
                <ul className="mt-5 max-w-[68ch] space-y-2.5">
                  {goodToKnow.map((line, i) => (
                    <li key={i} className="flex gap-3 font-sans text-sm leading-6 text-muted-foreground sm:text-[0.9375rem] sm:leading-7">
                      <span className="mt-[0.625rem] h-1 w-1 shrink-0 rounded-full bg-muted-foreground" aria-hidden="true" />
                      {line}
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <aside className="lg:col-span-5">
              <div className="rounded-2xl border border-border bg-white p-6 sm:p-7">
                <h2 className="font-sans text-lg font-semibold tracking-tight text-foreground">{ee.includedTitle}</h2>
                <ul className="mt-4 space-y-3">
                  {content.included.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 font-sans text-sm leading-6 text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 rounded-2xl border border-border bg-warm/50 p-6 sm:p-7">
                <h2 className="font-sans text-lg font-semibold tracking-tight text-foreground">{ee.notIncludedTitle}</h2>
                <ul className="mt-4 space-y-3">
                  {content.notIncluded.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 font-sans text-sm leading-6 text-muted-foreground">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>

          <PricesPolicies locale={locale} className="mt-12" />

          <div ref={closingCtaRef} className="bg-teal rounded-xl p-8 sm:p-10 text-center shadow-sm"><h3 className="font-sans font-semibold text-2xl text-white mb-3">{cta.title}</h3><p className="font-sans text-white/90 text-sm mb-6 max-w-lg mx-auto">{cta.description}</p><ButtonLink href={bookingHref} variant="orange" size="lg" onClick={() => trackConversion('booking_started', { location: 'excursion_detail' })}>{ee.requestThisExcursion} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></ButtonLink></div>

          {related.length > 0 && <div className="mt-16"><h3 className="font-sans font-semibold text-xl text-foreground mb-6">{ee.moreLikeThis}</h3><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => { const rc = getLocalizedExcursion(r, locale as SupportedLocale); return <TourCard key={r.id} href={`/excursions/${r.id}`} image={r.image} imageAlt={rc.name} title={rc.name} duration={rc.duration} priceAmount={excursionStartingPrice(getExcursionPriceById(r.id))} locale={locale} />; })}</div></div>}
        </div>
      </main>
      <Footer />

      {showStickyCta && (
        <div
          ref={stickyBarRef}
          className="fixed inset-x-0 z-30 border-t border-border bg-white/95 px-4 pt-3 shadow-[0_-8px_28px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden"
          style={{
            bottom: 'var(--cookie-banner-offset, 0px)',
            paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                {pricing.fromPrice.split('{price}')[0].trim()}
              </p>
              <p className="truncate font-sans text-lg font-semibold leading-tight tabular-nums text-foreground">
                {fromPrice}
                <span className="ms-1 font-sans text-[0.6875rem] font-normal text-muted-foreground">
                  {pricing.fromPrice.split('{price}')[1]?.trim()}
                </span>
              </p>
            </div>
            <ButtonLink
              href={bookingHref}
              variant="orange"
              size="sm"
              className="shrink-0"
              onClick={() => trackConversion('booking_started', { location: 'excursion_detail_sticky' })}
            >
              {ee.requestThisExcursion}
            </ButtonLink>
          </div>
        </div>
      )}
    </>
  );
}
