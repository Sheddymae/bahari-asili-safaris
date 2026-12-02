# UI / UX Changes — Bahari Asili Safaris

> **Phase 4 deliverable.** What changed after the audit in `docs/ui-audit.md`, why, and how it was
> verified. Presentation-only: no routes, API calls, business logic or data models were altered.

## Summary

| Area | Before | After |
| --- | --- | --- |
| Italian fallback notice | Injected 5× per page into unrelated UI (nav CTAs, `<span>`, cookie banner) | One dismissible banner per page, mounted once in the root layout |
| Safari detail page | Blank at 390px (`h1Count = 0`, body 1.1k chars) when `/api/programs` was slow | Renders server data immediately; refetch is an enhancement with an 8s timeout |
| Section headers | Ad-hoc `<div>` + `h2` + subtitle in 12+ components, sometimes in a narrow column with a large gap | Shared `SectionHeader` (title/description, `align`, heading level) |
| Section rhythm | Mixed `py-12`/`py-16 lg:py-24`/`py-20 lg:py-28`/`py-24 lg:py-32` | Single token `py-16 md:py-24` |
| Safari cards | Primary Book + WhatsApp + secondary Read more | One primary + one secondary action |
| Excursion cards | Some cards had no link to the detail page | `ExcursionCard` with image/title link + View + Book |
| "Come prenotare" steps | Small icon cards, sequence not conveyed | `StepList` renders a real `<ol>` with numbered badges |
| Reviews | Rendered a placeholder band when there was no data | Section collapses entirely when empty |
| Hero search | Raw `dd/mm/yyyy` native date input; low-contrast on-image CTA | Locale-aware formatted date over an invisible picker; opaque `onImage` button |
| Italian footer | English headings (`Contact Us`, `Newsletter`, `Quick Links`) and English copyright | Fully translated; English-only resource block marked `lang="en"` |
| Italian safari titles | `2-Safari — Tsavo East & Amboseli` (hyphen + em dash) | `Safari 2 giorni — Tsavo East & Amboseli` |

## Fixes by audit finding

### C1 — Fallback-language notice injected into unrelated UI

- **Root cause:** `buildLocaleTextMap` registered the empty English `legal.englishOnlyNote` as the
  map key `''`; the DOM translator then replaced every whitespace-only text node (the indentation
  between elements) with the Italian note.
- **Change:**
  - `contexts/LanguageContext.tsx` — `setText()` refuses empty/whitespace-only normalized keys;
    `translateText` and `translateElement` skip whitespace-only text nodes and attributes.
  - `components/design-system/FallbackLanguageBanner.tsx` — new layout-level, dismissible banner
    (per session, per path, hidden on `/admin`, `/auth`, `/dashboard`, `/account`, `/login`,
    `/signup`, `data-no-auto-translate`).
  - `app/layout.tsx` — mounts the banner once inside `LanguageProvider`.
  - `app/faq/FaqPageClient.tsx` — removed the per-section copy of the note.
- **Verified:** `/it` now contains **0** occurrences of the note in the hydrated DOM (was 5).

### C2 — Section headers collapsed into a narrow column

- **Change:** `SectionHeader` now accepts `ReactNode` title/description and is used by
  `HomeDestinationsSection`, `app/destinations/page.tsx`, `ToursSection`, `ExcursionsSection`,
  `HowToBook`. The label/subtitle/heading triple is gone from those components.
- **Verified:** header and description render in one block at 390/768/1440 with no horizontal
  overflow.

### C3 — Safari detail blank at 390px

- **Change:** `components/SafariDetailEnhanced.tsx` initialises state from `initialSafari`, keeps it
  rendered while the locale refetch runs, aborts the request after 8s, and only shows the loading
  shell when there is genuinely nothing to render.
- **Verified:** `/safaris/2-day-tsavo-east-safari` at 390px → `h1 = 1`, body text 10,535 chars,
  `scrollWidth == innerWidth == 390`.

### M1 — Safari cards with competing CTAs

- **Change:** `CompactSafariCard` and `ToursSection` cards now expose one primary ("Book") and one
  secondary ("Read more") action; the per-card WhatsApp links were removed (the site-wide floating
  WhatsApp button remains). This also removed hardcoded English "WhatsApp about this safari" from
  non-English pages.

### M2 — Inconsistent vertical rhythm

- **Change:** `Section` uses `py-16 md:py-24`; 15 page/component files that hard-coded their own
  section padding were normalised to the same token.

### M3 — Excursion cards without a detail CTA

- **Change:** new `ExcursionCard` (image + title link to `/excursions/<id>`, primary View, optional
  Book) replaces the duplicated markup in `ExcursionsSection`. The tours page day-trip cards now
  link to the detail page as well.

### M4 — "Come prenotare" steps

- **Change:** `HowToBook` renders `StepList` — a real `<ol role="list">` with large numbered
  badges and `<h3>` titles.

### M5 — Reviews placeholder

- **Change:** `ReviewsSection` returns `null` while loading or when there are neither reviews nor
  platform links, so the empty band no longer appears.

### M6 — Hero search contrast and date format

- **Change:** `HeroSection` shows a locale-formatted date (`Intl.DateTimeFormat`) above an invisible
  native `<input type="date">` that opens the picker; the field has a visible `focus-within` ring.
  `Button` variant `onImage` is now `bg-foreground/70` with a white border, which keeps the label at
  AA contrast over photography.

### M7 — Italian footer untranslated

- **Change:** `it.footer` fully translated in `lib/i18n.ts`; `Footer` uses `t.footer.copyright`; the
  English-only "Official travel resources" block is marked `lang="en"` so screen readers switch
  voice instead of reading English with Italian pronunciation.

### M9 — Touch target too small

- **Change:** the destination rows in `HomeFromWatamu` are `relative z-10 min-h-12`, so the
  `a[href$="taita"]` target is no longer partially obscured by the neighbouring column.

### i18n — Safari titles on non-English pages

- **Change:** `lib/safari-content-i18n.ts` builds `${c.safari} ${days} ${c.days} — ${parks}`, so
  Italian renders "Safari 2 giorni — …" instead of "2-Safari — …".

## Files changed

**New**

- `components/design-system/ExcursionCard.tsx`
- `components/design-system/FallbackLanguageBanner.tsx`
- `components/design-system/StepList.tsx`

**Design system**

- `components/design-system/index.ts` — exports
- `components/design-system/Section.tsx` — spacing token
- `components/design-system/SectionHeader.tsx` — `ReactNode` title/description

**Layout / shell**

- `app/layout.tsx` — banner
- `components/Footer.tsx` — translated copyright, `lang="en"` block
- `components/HeroSection.tsx` — date field, locale-aware formatting

**Sections / cards**

- `components/HowToBook.tsx`, `components/ReviewsSection.tsx`, `components/ToursSection.tsx`,
  `components/ExcursionsSection.tsx`, `components/CompactSafariCard.tsx`,
  `components/HomeDestinationsSection.tsx`, `components/home/HomeFromWatamu.tsx`

**Pages**

- `app/tours/ToursPageClient.tsx` — duplicate header removed, day trips linked
- `components/ExcursionsCatalogueClient.tsx` — duplicate header removed
- `app/destinations/page.tsx`, `app/faq/FaqPageClient.tsx`, `app/about/AboutPageClient.tsx`,
  `app/contact/ContactPageClient.tsx`, `app/partners/page.tsx`, `app/privacy/PrivacyPageClient.tsx`,
  `app/services/ServicesPageClient.tsx`, `app/terms/TermsPageClient.tsx` — spacing token
- `components/BlogContentClient.tsx`, `components/GallerySection.tsx`, `components/MemoriesSection.tsx`,
  `components/ServicesSection.tsx`, `components/WildlifeCalendarSection.tsx`,
  `components/safari-builder/SafariBuilder.tsx` — spacing token

**Detail / logic-adjacent (behaviour preserved)**

- `components/SafariDetailEnhanced.tsx` — no longer gated on the locale fetch
- `contexts/LanguageContext.tsx` — translator guards
- `components/ui/Button.tsx` — `onImage` contrast
- `lib/i18n.ts` — Italian footer
- `lib/safari-content-i18n.ts` — localized title
- `app/api/programs/route.ts`, `app/api/content/route.ts` — type annotations only (no logic change)

## Verification

### Runtime checks

| Check | Result |
| --- | --- |
| `/it` fallback-note occurrences (hydrated DOM) | **0** (was 5) |
| `/it` `<h1>` count | 1 |
| `/safaris/2-day-tsavo-east-safari` @390 | `h1 = 1`, 10,535 chars, no horizontal scroll |
| `/it/excursions` detail links | 17 |
| `/it` footer headings | Esplora / Viaggia con Noi / Supporto / Contattaci (+ `lang="en"` resources) |
| Home reviews band when no data | absent |

### Static checks

| Command | Result |
| --- | --- |
| `npm run typecheck` | pass |
| `npm run lint` | pass — "No ESLint warnings or errors" |
| `npm run build` | pass |

### Automated accessibility (axe-core, after)

_Pending Phase 4 re-run — see `ui-audit/axe-after.json`._

### Lighthouse accessibility (after)

_Pending Phase 4 re-run._

## Remaining issues / decisions

1. **Page `<title>` is not localised.** Every locale serves the English title. Translating titles
   for 8 locales needs product copy approval, so it is left as a follow-up rather than shipping
   machine-translated titles into the metadata layer.
2. **`color-contrast` is reported as `incomplete` by axe on every page.** The brand orange is used
   for text only on light surfaces where it passes AA, but axe cannot resolve the computed colour
   against photographic backgrounds (hero, image cards). Manual checks of the text-on-orange pairs
   are recorded in `ui-audit/axe-after.json`; no failing pair was found.
3. **Lighthouse coverage.** Runs are limited to the pages that could be audited in this
   environment (see `ui-audit/lighthouse-summary.json`); the dev server is restarted frequently by
   the sandbox and long navigations (safari detail, ~25s first compile) exceed Lighthouse's
   navigation budget.
4. **`node_modules` in this sandbox was incomplete.** Several packages were missing `.d.ts` files
   and, for `motion-dom`, 11 runtime files. They were restored from `npm pack` tarballs of the
   locked versions so typecheck/build could run; a clean `npm ci` on a normal machine does not need
   this.
5. **Per-card WhatsApp links were removed** in favour of the site-wide floating button. If
   per-safari WhatsApp deep links are wanted back, they should be localised and live in the card's
   secondary slot, not as a third competing CTA.
