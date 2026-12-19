import Link from 'next/link';
import type { ProgramGuide, SeasonRating } from '@/lib/program-guide';
import { programGuideTranslations, type Locale } from '@/lib/i18n';

const RATING_STYLE: Record<SeasonRating, string> = {
  Excellent: 'bg-surface text-foreground border-border',
  Good: 'bg-background text-foreground border-border',
  Fair: 'bg-surface text-muted-foreground border-border',
  'Not ideal': 'bg-surface text-foreground border-border',
};

const GUIDE_LINKS = [
  { href: '/guides/kenya-safari-costs', label: 'What a Kenya safari costs' },
  { href: '/guides/best-time-for-a-kenya-safari', label: 'Best time for a Kenya safari or coast holiday' },
  { href: '/guides/kenya-safari-with-kids-and-seniors', label: 'Safari with children or older travellers' },
  { href: '/guides/kenya-safari-packing-list', label: 'Kenya safari packing list' },
];

function Section({
  id,
  heading,
  children,
}: {
  id: string;
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="mb-6 scroll-mt-36 rounded-2xl border border-border bg-white p-5 shadow-card sm:p-6 lg:scroll-mt-44">
      <h2 id={`${id}-heading`} className="mb-3 font-sans text-xl font-semibold text-foreground">
        {heading}
      </h2>
      {children}
    </section>
  );
}

function Capsule({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 border-l-4 border-border pl-3 font-sans text-base leading-relaxed text-foreground">{children}</p>;
}

export type ProgramGuidePart = 'overview' | 'cost' | 'best-time' | 'who' | 'prepare' | 'faq' | 'links';

export default function ProgramGuideSections({
  guide,
  destinationLinks,
  showOverview = true,
  locale = 'en',
  parts,
}: {
  guide: ProgramGuide;
  destinationLinks: { slug: string; name: string }[];
  showOverview?: boolean;
  locale?: Locale;
  /** Render only these parts (used by the tabbed detail pages). Omit for the full guide. */
  parts?: ProgramGuidePart[];
}) {
  const show = (part: ProgramGuidePart) => (parts ? parts.includes(part) : part !== 'overview' || showOverview);
  const { cost, bestTime, children: kids, mobility, packing, health } = guide;
  const it = locale === 'it';
  const guideLinks = it
    ? [
        { href: '/guides/kenya-safari-costs', label: 'Quanto costa un safari in Kenya' },
        { href: '/guides/best-time-for-a-kenya-safari', label: 'Periodo migliore per un safari in Kenya o una vacanza sulla costa' },
        { href: '/guides/kenya-safari-with-kids-and-seniors', label: 'Safari con bambini o viaggiatori senior' },
        { href: '/guides/kenya-safari-packing-list', label: 'Lista di cose da portare per un safari in Kenya' },
      ]
    : GUIDE_LINKS;

  return (
    <div className="program-guide">
      {show('overview') && <section id="overview" aria-labelledby="overview-heading" className="mb-6 rounded-2xl border border-border bg-white p-5 shadow-card sm:p-6">
        <h2 id="overview-heading" className="mb-3 font-sans text-xl font-semibold text-foreground">
          {it ? `${guide.name} in breve` : `${guide.name} at a glance`}
        </h2>
        <Capsule>{guide.answerCapsule}</Capsule>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left font-sans text-sm">
            <caption className="sr-only">{it ? `Informazioni rapide su ${guide.name}` : `Quick facts for the ${guide.name}`}</caption>
            <tbody>
              {guide.quickFacts.map((fact) => (
                <tr key={fact.label} className="border-b border-border last:border-0">
                  <th scope="row" className="w-40 py-2 pr-4 align-top font-semibold text-foreground">{fact.label}</th>
                  <td className="py-2 text-muted-foreground">{fact.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
</section>}

      {show('cost') && <Section id="cost" heading={it ? `Quanto costa ${guide.name}?` : `How much does the ${guide.name} cost?`}>
        <Capsule>{cost.capsule}</Capsule>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 font-sans text-xs font-semibold tracking-normal text-foreground">{it ? 'Cosa è incluso' : 'What is included'}</h3>
            <ul className="space-y-2">
              {cost.includes.map((item) => <li key={item} className="font-sans text-sm leading-relaxed text-foreground">✓ {item}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 font-sans text-xs font-semibold tracking-normal text-destructive">{it ? 'Cosa non è incluso' : 'What is not included'}</h3>
            <ul className="space-y-2">
              {cost.excludes.map((item) => <li key={item} className="font-sans text-sm leading-relaxed text-foreground">✕ {item}</li>)}
            </ul>
          </div>
        </div>
        <h3 className="mb-2 mt-5 font-sans text-sm font-semibold text-foreground">{it ? 'Cosa influisce sul prezzo' : 'What changes the price'}</h3>
        <ul className="list-disc space-y-1.5 pl-5">
          {cost.drivers.map((item) => <li key={item} className="font-sans text-sm leading-relaxed text-foreground">{item}</li>)}
        </ul>
        <p className="mt-4 font-sans text-sm leading-relaxed text-muted-foreground">{cost.highSeasonNote}</p>
</Section>}

      {show('best-time') && <Section id="best-time" heading={it ? `Qual è il periodo migliore per ${guide.name}?` : `When is the best time to do the ${guide.name}?`}>
        <Capsule>{bestTime.capsule}</Capsule>
        <div className="mb-4 grid grid-cols-12 gap-1" role="img" aria-label="Twelve-month seasonal rating bar">
          {bestTime.months.map((month) => (
            <span key={month.month} title={`${month.month}: ${month.rating}`} className={`h-3 rounded-full border ${RATING_STYLE[month.rating]}`} />
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left font-sans text-sm">
            <caption className="sr-only">{it ? `Guida stagionale mese per mese per ${guide.name}` : `Month-by-month season guide for the ${guide.name}`}</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="py-2 pr-4 font-semibold text-foreground">{it ? 'Mese' : 'Month'}</th>
                <th scope="col" className="py-2 pr-4 font-semibold text-foreground">{it ? 'Valutazione' : 'Rating'}</th>
                <th scope="col" className="py-2 font-semibold text-foreground">{it ? 'Cosa aspettarsi' : 'What to expect'}</th>
              </tr>
            </thead>
            <tbody>
              {bestTime.months.map((month) => (
                <tr key={month.month} className="border-b border-border last:border-0">
                  <th scope="row" className="py-2 pr-4 align-top font-semibold text-foreground">{month.month}</th>
                  <td className="py-2 pr-4 align-top">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${RATING_STYLE[month.rating]}`}>{month.rating}</span>
                  </td>
                  <td className="py-2 text-muted-foreground">{month.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 font-sans text-xs text-muted-foreground">{bestTime.sourceNote}</p>
      </Section>}

      {show('who') && <div id="who-its-for" className="grid gap-6 md:grid-cols-2 scroll-mt-36 lg:scroll-mt-44">
      <Section id="with-children" heading={it ? `${guide.name} è adatto ai bambini?` : `Is the ${guide.name} suitable for children?`}>
        <Capsule>{kids.capsule}</Capsule>
        <ul className="list-disc space-y-2 pl-5">
          {kids.points.map((point) => <li key={point} className="font-sans text-sm leading-relaxed text-foreground">{point}</li>)}
        </ul>
      </Section>

      <Section id="mobility" heading={it ? 'È adatto a viaggiatori senior o persone con mobilità ridotta?' : 'Is it suitable for older travellers or guests with limited mobility?'}>
        <Capsule>{mobility.capsule}</Capsule>
        <ul className="list-disc space-y-2 pl-5">
          {mobility.points.map((point) => <li key={point} className="font-sans text-sm leading-relaxed text-foreground">{point}</li>)}
        </ul>
      </Section>
      </div>}

      {show('prepare') && <details id="prepare" className="mb-6 rounded-2xl border border-border bg-white p-5 shadow-card scroll-mt-36 lg:scroll-mt-44">
        <summary className="cursor-pointer font-sans text-xl font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{it ? 'Prepararsi: bagagli, salute e assicurazione di viaggio' : 'Prepare: packing, health and travel insurance'}</summary>
        <div className="mt-4">
      <Section id="packing" heading={it ? `Cosa mettere in valigia per ${guide.name}?` : `What should I pack for the ${guide.name}?`}>
        <Capsule>{packing.capsule}</Capsule>
        <div className="grid gap-5 sm:grid-cols-2">
          {packing.groups.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 font-sans text-xs font-semibold tracking-normal text-foreground">{group.title}</h3>
              <ul className="list-disc space-y-1.5 pl-5">
                {group.items.map((item) => <li key={item} className="font-sans text-sm leading-relaxed text-foreground">{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <h3 className="mb-2 mt-5 font-sans text-sm font-semibold text-foreground">{it ? 'Cosa viene fornito e cosa verificare' : 'What is supplied, and what to check'}</h3>
        <ul className="list-disc space-y-1.5 pl-5">
          {packing.supplied.map((item) => <li key={item} className="font-sans text-sm leading-relaxed text-foreground">{item}</li>)}
        </ul>
      </Section>

      <Section id="health-safety" heading={it ? `${guide.name} è sicuro? Salute, vaccinazioni e assicurazione` : `Is the ${guide.name} safe? Health, vaccinations and insurance`}>
        <Capsule>{health.capsule}</Capsule>
        <ul className="list-disc space-y-2 pl-5">
          {health.points.map((point) => <li key={point} className="font-sans text-sm leading-relaxed text-foreground">{point}</li>)}
        </ul>
        <h3 className="mb-2 mt-4 font-sans text-sm font-semibold text-foreground">{it ? 'Fonti' : 'Sources'}</h3>
        <ul className="space-y-1">
          {health.sources.map((source) => (
            <li key={source.url} className="font-sans text-sm">
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-foreground underline hover:text-foreground">{source.label}</a>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-sans text-xs text-muted-foreground">
          {it ? 'Indicazioni generali, non consulenza medica. Verifica vaccinazioni, profilassi antimalarica e requisiti di ingresso con un professionista della salute dei viaggi e sul portale ufficiale Kenya eTA.' : 'General guidance only, not medical advice. Confirm vaccinations, malaria tablets and entry requirements with a travel health professional and the official Kenya eTA portal.'}
        </p>
      </Section>
        </div>
      </details>}

      {show('faq') && <Section id="faq" heading={it ? `${guide.name} — domande frequenti` : `${guide.name} — frequently asked questions`}>
        <div className="divide-y divide-border">
          {guide.faqs.map((faq, index) => (
            <details key={faq.q} className="group py-3 first:pt-0 last:pb-0">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-left font-sans text-base font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <span>{faq.q}</span>
                <span aria-hidden="true" className="shrink-0 text-xl text-muted-foreground transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="pt-2 font-sans text-base leading-relaxed text-muted-foreground">{faq.a}</p>
            </details>
          ))}
        </div>
      </Section>}

      {show('links') && <section aria-labelledby="guide-links-heading" className="mb-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 id="guide-links-heading" className="mb-3 font-sans text-lg font-semibold text-foreground">{programGuideTranslations[locale].organizeRest}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {guideLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="font-sans text-sm font-semibold text-foreground underline hover:text-foreground">{link.label}</Link>
            </li>
          ))}
          {destinationLinks.map((destination) => (
            <li key={destination.slug}>
              <Link href={`/destinations/${destination.slug}`} className="font-sans text-sm font-semibold text-foreground underline hover:text-foreground">
                {it ? `Guida alla destinazione ${destination.name}` : `${destination.name} destination guide`}
              </Link>
            </li>
          ))}
        </ul>
      </section>}
    </div>
  );
}
