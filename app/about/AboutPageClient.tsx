'use client';

import Image from 'next/image';
import {
  Compass,
  Heart,
  Sparkles,
  Home as HomeIcon,
  Languages,
  Users,
  Handshake,
  ShieldCheck,
  HeartHandshake,
  ListChecks,
  ChevronRight,
} from 'lucide-react';

import PageShell from '@/components/PageShell';
import { useLanguage } from '@/contexts/LanguageContext';

const values = [
  { icon: Compass, key: 'mission' },
  { icon: Sparkles, key: 'vision' },
  { icon: Heart, key: 'values' },
] as const;

const setsApart = [
  { icon: HomeIcon, key: 'kenyanOwned' },
  { icon: Compass, key: 'bornInWatamu' },
  { icon: Languages, key: 'multilingual' },
  { icon: Handshake, key: 'noMiddlemen' },
] as const;

const guideQualities = [
  { icon: HomeIcon, key: 'localRegion' },
  { icon: Languages, key: 'guideMultilingual' },
] as const;

const whyTravel = [
  { icon: Compass, titleKey: 'whyLocalTitle', bodyKey: 'whyLocalBody' },
  { icon: Sparkles, titleKey: 'whyTailorTitle', bodyKey: 'whyTailorBody' },
  { icon: ShieldCheck, titleKey: 'whyTrustedTitle', bodyKey: 'whyTrustedBody' },
  { icon: HeartHandshake, titleKey: 'whyAuthenticTitle', bodyKey: 'whyAuthenticBody' },
  { icon: ListChecks, titleKey: 'whyDetailTitle', bodyKey: 'whyDetailBody' },
] as const;

export default function AboutPageClient() {
  const { t } = useLanguage();
  const aboutPage = t.aboutPage;

  return (
    <PageShell>
      <section className="relative bg-teal overflow-hidden">
        <div className="absolute inset-0 bg-[url('/images/gallery/safari-gamedrive.png')] bg-cover bg-center opacity-25" aria-hidden="true" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-sans text-xs font-semibold tracking-widest text-white/80 backdrop-blur-sm mb-4">
            <Compass className="h-3 w-3" />
            {aboutPage.label}
          </span>
          <h1 className="font-sans font-semibold text-white leading-[1.05] mb-4">
            {aboutPage.heroTitle}
          </h1>
        </div>
      </section>

      <section className="border-t border-border pt-12 pb-16 bg-background">
        <div className="container-premium">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h2 className="font-sans font-semibold text-2xl sm:text-3xl text-foreground mb-5">{aboutPage.whoWeAreTitle}</h2>
            <p className="font-sans text-foreground text-base leading-relaxed">{aboutPage.whoWeAreBody}</p>
          </div>
        </div>
      </section>

      <section className="border-t border-border pt-12 pb-16 bg-white">
        <div className="container-premium">
          <div className="grid sm:grid-cols-3 gap-6">
            {values.map(({ icon: Icon, key }) => (
              <div key={key} className="p-7 rounded-xl border border-border bg-white flex flex-col items-center text-center transition-all duration-300 hover:border-primary hover:shadow-sm">
                <div className="w-12 h-12 rounded-full bg-teal/10 flex items-center justify-center mb-4"><Icon className="w-6 h-6 text-teal" /></div>
                <h3 className="font-sans font-semibold text-lg text-foreground mb-2">{aboutPage.values[key].title}</h3>
                <p className="font-sans text-sm text-foreground leading-relaxed">{aboutPage.values[key].body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border pt-12 pb-16 bg-background">
        <div className="container-premium">
          <h2 className="font-sans font-semibold text-2xl sm:text-3xl text-foreground text-center mb-10">{aboutPage.setsApartTitle}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {setsApart.map(({ icon: Icon, key }) => (
              <div key={key} className="p-6 rounded-xl border border-border bg-white flex flex-col items-start transition-all duration-300 hover:border-primary hover:shadow-sm">
                <Icon className="w-6 h-6 text-teal mb-3" />
                <h3 className="font-sans font-semibold text-base text-foreground mb-1.5">{aboutPage.setsApart[key].title}</h3>
                <p className="font-sans text-sm text-foreground leading-relaxed">{aboutPage.setsApart[key].body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border pt-12 pb-16 bg-white">
        <div className="container-premium">
          <div className="mx-auto mb-9 max-w-2xl text-center">
            <span className="mb-2 inline-flex items-center rounded-full bg-teal/10 px-4 py-1.5 font-sans text-xs font-semibold text-teal">{t.about.label}</span>
            <h2 className="font-sans text-2xl font-semibold text-foreground sm:text-4xl">{t.about.whyTitle}</h2>
            <p className="mt-2 font-sans text-sm leading-6 text-foreground/70 sm:text-base">{t.about.whySubtitle}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {whyTravel.map(({ icon: Icon, titleKey, bodyKey }) => (
              <article key={titleKey} className="p-6 rounded-xl border border-border bg-white flex flex-col items-start text-center transition-all duration-300 hover:border-primary hover:shadow-sm">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-teal text-white mx-auto"><Icon className="h-6 w-6" /></div>
                <h3 className="mb-2 font-sans text-lg font-semibold leading-snug text-foreground">{t.about[titleKey as keyof typeof t.about] as string}</h3>
                <p className="font-sans text-sm leading-6 text-foreground/75">{t.about[bodyKey as keyof typeof t.about] as string}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border pt-12 pb-16 bg-background">
        <div className="container-premium">
          <div className="flex items-center gap-2 justify-center mb-4"><Users className="w-5 h-5 text-teal" /><h2 className="font-sans font-semibold text-2xl sm:text-3xl text-foreground">{aboutPage.guidesTitle}</h2></div>
          <p className="font-sans text-muted-foreground text-sm text-center max-w-xl mx-auto mb-10">{aboutPage.guidesIntro}</p>
          <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {guideQualities.map(({ icon: Icon, key }) => (
              <div key={key} className="p-6 rounded-xl border border-border bg-white flex flex-col items-center text-center transition-all duration-300 hover:border-primary hover:shadow-sm"><Icon className="w-8 h-8 mx-auto text-teal mb-4" /><h3 className="font-sans font-semibold text-base text-foreground mb-1.5">{aboutPage.guides[key].title}</h3><p className="font-sans text-sm text-muted-foreground">{aboutPage.guides[key].body}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border pb-20 lg:pb-28 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-sans text-muted-foreground text-sm mb-2">{aboutPage.signatureIntro}</p>
          <p className="font-sans text-3xl font-semibold leading-tight text-foreground sm:text-4xl">— Shadrack</p>
        </div>
      </section>
    </PageShell>
  );
}
