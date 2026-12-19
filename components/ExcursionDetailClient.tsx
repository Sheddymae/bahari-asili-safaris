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
import { TourCard, ButtonLink, DetailTabs, type DetailTab } from '@/components/design-system';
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

  const tabLabels: Record<string, { overview: string; pricing: string; included: string; know: string }> = {
    en: { overview: 'Overview', pricing: 'Pricing', included: 'Included', know: 'Good to know' },
    it: { overview: 'Panoramica', pricing: 'Prezzi', included: 'Incluso', know: 'Da sapere' },
    fr: { overview: 'Aperçu', pricing: 'Tarifs', included: 'Inclus', know: 'Bon à savoir' },
    es: { overview: 'Resumen', pricing: 'Precios', included: 'Incluido', know: 'Conviene saber' },
    de: { overview: 'Überblick', pricing: 'Preise', included: 'Inklusive', know: 'Gut zu wissen' },
    ar: { overview: 'نظرة عامة', pricing: 'الأسعار', included: 'ما يشمله', know: 'معلومات مفيدة' },
    zh: { overview: '概览', pricing: '价格', included: '包含内容', know: '须知' },
    sw: { overview: 'Muhtasari', pricing: 'Bei', included: 'Vilivyojumuishwa', know: 'Mambo ya kujua' },
  };
  const tl = tabLabels[locale] || tabLabels.en;

  const tabs: DetailTab[] = [
    {
      id: 'overview',
      label: tl.overview,
      content: (
        <div className="max-w-[68ch] space-y-8">
          {content.startingLocation && <p className="flex items-center gap-2 font-sans text-sm text-muted-foreground"><MapPin className="h-4 w-4" aria-hidden="true" />{content.startingLocation}</p>}
          <div className="flex flex-wrap gap-2">{content.highlights.map((h, i) => <span key={i} className="rounded-full border border-border bg-warm px-3 py-1.5 font-sans text-sm text-foreground">{h}</span>)}</div>
          <section aria-labelledby="what-to-expect-heading">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
              <h2 id="what-to-expect-heading" className="font-sans text-xl font-semibold tracking-tight text-foreground">{ee.whatToExpect}</h2>
            </div>
            <ul className="mt-4 space-y-3">
              {whatToExpect.map((line, i) => (
                <li key={i} className="flex gap-3 font-sans text-[0.9375rem] leading-7 text-foreground sm:text-base"><span className="mt-[0.6875rem] h-1.5 w-1.5 shrink-0 rounded-full bg-teal" aria-hidden="true" />{line}</li>
              ))}
            </ul>
          </section>
          {rich?.story && (
            <section aria-labelledby="story-heading" className="border-t border-border pt-8">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
                <h2 id="story-heading" className="font-sans text-xl font-semibold tracking-tight text-foreground">The story behind the experience</h2>
              </div>
              <p className="mt-4 font-sans text-[0.9375rem] leading-8 text-foreground sm:text-base">{rich.story}</p>
            </section>
          )}
        </div>
      ),
    },
    {
      id: 'pricing',
      label: tl.pricing,
      content: (
        <div className="space-y-6">
          {priceRecord && (
            <ExcursionPricingPanel record={priceRecord} locale={locale} duration={content.duration} bookingHref={bookingHref} ctaLabel={ee.bookNow} onBookingClick={() => trackConversion('booking_started', { location: 'excursion_detail_pricing' })} />
          )}
          <PricesPolicies locale={locale} />
        </div>
      ),
    },
    {
      id: 'included',
      label: tl.included,
      content: (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-white p-6">
            <h2 className="font-sans text-lg font-semibold tracking-tight text-foreground">{ee.includedTitle}</h2>
            <ul className="mt-4 space-y-3">
              {content.included.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 font-sans text-sm leading-6 text-foreground"><Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-warm/50 p-6">
            <h2 className="font-sans text-lg font-semibold tracking-tight text-foreground">{ee.notIncludedTitle}</h2>
            <ul className="mt-4 space-y-3">
              {content.notIncluded.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 font-sans text-sm leading-6 text-muted-foreground"><X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />{item}</li>
              ))}
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'good-to-know',
      label: tl.know,
      content: (
        <section aria-labelledby="good-to-know-heading" className="max-w-[68ch]">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 shrink-0 text-teal" aria-hidden="true" />
            <h2 id="good-to-know-heading" className="font-sans text-xl font-semibold tracking-tight text-foreground">{ee.goodToKnow}</h2>
          </div>
          <ul className="mt-4 space-y-2.5">
            {goodToKnow.map((line, i) => (
              <li key={i} className="flex gap-3 font-sans text-sm leading-6 text-muted-foreground sm:text-[0.9375rem] sm:leading-7"><span className="mt-[0.625rem] h-1 w-1 shrink-0 rounded-full bg-muted-foreground" aria-hidden="true" />{line}</li>
            ))}
          </ul>
        </section>
      ),
    },
  ];

  return (
    <>
      <Navbar />
      <main id="main-content" className="overflow-x-clip">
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
          <div className="container-premium relative flex min-h-[22rem] flex-col justify-end pb-8 pt-24 sm:min-h-[26rem] sm:pb-10 lg:min-h-[28rem]">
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
          <DetailTabs tabs={tabs} label={content.name} />

          <div ref={closingCtaRef} className="mt-12 bg-teal rounded-xl p-8 sm:p-10 text-center shadow-sm"><h3 className="font-sans font-semibold text-2xl text-white mb-3">{cta.title}</h3><p className="font-sans text-white/90 text-sm mb-6 max-w-lg mx-auto">{cta.description}</p><ButtonLink href={bookingHref} variant="orange" size="lg" onClick={() => trackConversion('booking_started', { location: 'excursion_detail' })}>{ee.requestThisExcursion} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></ButtonLink></div>

          {related.length > 0 && <div className="mt-16"><h3 className="font-sans font-semibold text-xl text-foreground mb-6">{ee.moreLikeThis}</h3><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{related.map((r) => { const rc = getLocalizedExcursion(r, locale as SupportedLocale); return <TourCard key={r.id} href={`/excursions/${r.id}`} image={r.image} imageAlt={rc.name} title={rc.name} duration={rc.duration} priceAmount={excursionStartingPrice(getExcursionPriceById(r.id))} locale={locale} />; })}</div></div>}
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
