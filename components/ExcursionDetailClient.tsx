'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Clock, MapPin, Check, X, Info, Sparkles, BookOpen, ChevronRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useLanguage } from '@/contexts/LanguageContext';
import { type Excursion, excursions } from '@/lib/tours-data';
import { getLocalizedExcursion, type SupportedLocale } from '@/lib/excursion-content-i18n';
import { excursionExperienceContent } from '@/lib/excursion-experience-content';
import { getExcursionPriceById } from '@/lib/pricing-2027';
import { ExcursionPricingPanel } from '@/components/pricing/ExcursionPricingPanel';
import { PricesPolicies } from '@/components/pricing/PricesPolicies';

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

  return (
    <>
      <Navbar />
      <main className="overflow-x-hidden">
        {/* Hero */}
        <div className="relative bg-teal overflow-hidden">
          <div className="absolute inset-0 bg-[url('/images/excursions/blue-safari-mida-creek.jpg')] bg-cover bg-center opacity-20" aria-hidden="true" />
          <div className="relative container-premium section-lg">
            <div className="max-w-4xl">
              <Link href="/excursions" prefetch className="inline-flex items-center gap-1.5 text-white/80 hover:text-white text-sm font-sans mb-4 transition-colors"><ArrowLeft className="w-4 h-4" /> {ee.backToAll}</Link>
              <div className="flex items-center gap-3 mb-2"><span className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-sm rounded-full px-3 py-1 text-white text-xs font-sans font-semibold"><Clock className="w-3.5 h-3.5" /> {content.duration}</span></div>
              <h1 className="font-sans font-semibold text-3xl sm:text-4xl lg:text-5xl text-white leading-tight">{content.name}</h1>
              <p className="font-sans text-white/85 text-base mt-2 max-w-2xl">{content.description}</p>
            </div>
          </div>
        </div>

        <div className="container-premium section-lg">
          {content.startingLocation && <div className="flex items-center gap-2 mb-8 text-muted-foreground font-sans text-sm"><MapPin className="w-4 h-4 text-muted-foreground" />{content.startingLocation}</div>}
          <div className="flex flex-wrap gap-2 mb-10">{content.highlights.map((h, i) => <span key={i} className="bg-warm text-foreground font-sans text-sm px-3 py-1.5 rounded-full border border-border">{h}</span>)}</div>

          {priceRecord && <ExcursionPricingPanel record={priceRecord} locale={locale} duration={content.duration} className="mb-10" />}

          {rich?.story && <div className="mb-12 rounded-xl border border-border bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 mb-4"><BookOpen className="w-5 h-5 text-teal" /><h2 className="font-sans font-semibold text-xl text-foreground">The story behind the experience</h2></div>
            <p className="font-sans text-foreground text-base leading-8">{rich.story}</p>
          </div>}

          <div className="mb-12">
            <div className="flex items-center gap-2 mb-4"><Sparkles className="w-5 h-5 text-teal" /><h2 className="font-sans font-semibold text-xl text-foreground">{ee.whatToExpect}</h2></div>
            <ul className="space-y-3">{whatToExpect.map((line, i) => <li key={i} className="font-sans text-foreground text-base leading-relaxed flex gap-3"><span className="w-1.5 h-1.5 mt-2.5 bg-teal rounded-full flex-shrink-0" />{line}</li>)}</ul>
          </div>

          <div className="grid sm:grid-cols-2 gap-5 mb-12">
            <div className="p-6 rounded-xl border border-border bg-white flex flex-col items-start transition-all duration-300 hover:border-primary hover:shadow-sm">
              <h3 className="font-sans font-semibold text-base text-foreground mb-4">{ee.includedTitle}</h3>
              <ul className="space-y-2.5">{content.included.map((item, i) => <li key={i} className="flex items-start gap-2.5 font-sans text-sm text-foreground"><Check className="w-4 h-4 text-teal mt-0.5 flex-shrink-0" />{item}</li>)}</ul>
            </div>
            <div className="p-6 rounded-xl border border-border bg-white flex flex-col items-start transition-all duration-300 hover:border-primary hover:shadow-sm">
              <h3 className="font-sans font-semibold text-base text-foreground mb-4">{ee.notIncludedTitle}</h3>
              <ul className="space-y-2.5">{content.notIncluded.map((item, i) => <li key={i} className="flex items-start gap-2.5 font-sans text-sm text-muted-foreground"><X className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />{item}</li>)}</ul>
            </div>
          </div>

          <div className="mb-12 p-6 rounded-xl border border-border bg-white shadow-sm"><div className="flex items-center gap-2 mb-3"><Info className="w-5 h-5 text-teal" /><h3 className="font-sans font-semibold text-base text-foreground">{ee.goodToKnow}</h3></div><ul className="space-y-2">{goodToKnow.map((line, i) => <li key={i} className="font-sans text-sm text-foreground leading-relaxed">{line}</li>)}</ul></div>

          <PricesPolicies locale={locale} className="mb-12" />

          <div className="bg-teal rounded-xl p-8 sm:p-10 text-center shadow-sm"><h3 className="font-sans font-semibold text-2xl text-white mb-3">{cta.title}</h3><p className="font-sans text-white/90 text-sm mb-6 max-w-lg mx-auto">{cta.description}</p><Link href={`/booking?tour=${encodeURIComponent(excursion.id)}`} className="btn-pill btn-pill-orange flex items-center justify-center gap-2">{ee.requestThisExcursion} <ChevronRight className="h-4 w-4" aria-hidden="true" /></Link></div>

          {related.length > 0 && <div className="mt-16"><h3 className="font-sans font-semibold text-xl text-foreground mb-6">{ee.moreLikeThis}</h3><div className="grid sm:grid-cols-3 gap-6">{related.map((r) => { const rc = getLocalizedExcursion(r, locale as SupportedLocale); return <Link key={r.id} href={`/excursions/${r.id}`} prefetch className="group rounded-xl overflow-hidden border border-border bg-white shadow-sm transition-all duration-300 hover:border-primary hover:shadow-md"><div className="relative h-32 w-full overflow-hidden"><Image src={r.image} alt={rc.name} fill sizes="33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" /></div><div className="p-4"><p className="font-sans font-semibold text-sm text-foreground">{rc.name}</p><p className="font-sans text-xs text-muted-foreground mt-1">{rc.duration}</p></div></Link>; })}</div></div>}
        </div>
      </main>
      <Footer />
    </>
  );
}
