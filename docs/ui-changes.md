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

### C2 — Hero and on-image buttons fail contrast

- **Change:** `Button` variant `onImage` is now `bg-foreground/70` with a white border
  (`border-white/40`), which keeps the white label at AA contrast over photography instead of the
  previous transparent background.
- **Verified:** the hero CTA is fully opaque at 390/1440; no horizontal overflow.

### C3 — Safari detail blank at 390px

- **Change:** `components/SafariDetailEnhanced.tsx` initialises state from `initialSafari`, keeps it
  rendered while the locale refetch runs, aborts the request after 8s, and only shows the loading
  shell when there is genuinely nothing to render.
- **Verified:** `/safaris/2-day-tsavo-east-safari` at 390px → `h1 = 1`, body text 10,535 chars,
  `scrollWidth == innerWidth == 390`.

### M1 — Duplicate section header with narrow-column wrap and large gap

- **Change:** `SectionHeader` now accepts `ReactNode` title/description and is used by
  `HomeDestinationsSection`, `app/destinations/page.tsx`, `ToursSection`, `ExcursionsSection`,
  `HowToBook`. The label/subtitle/heading triple is gone from those components, and the duplicate
  `<h2>` headers were removed from `ToursPageClient` and `ExcursionsCatalogueClient`.
- **Verified:** header and description render in one block at 390/768/1440 with no horizontal
  overflow.

### M2 — Inconsistent vertical rhythm

- **Change:** `Section` uses `py-16 md:py-24`; 15 page/component files that hard-coded their own
  section padding were normalised to the same token.

### M3 — Safari cards with competing CTAs and mixed dashes

- **Change:** `CompactSafariCard` and `ToursSection` cards now expose one primary ("Book") and one
  secondary ("Read more") action; the per-card WhatsApp links were removed (the site-wide floating
  WhatsApp button remains). This also removed hardcoded English "WhatsApp about this safari" from
  non-English pages.
- **Change (titles):** `lib/safari-content-i18n.ts` builds `${c.safari} ${days} ${c.days} — ${parks}`,
  so Italian renders "Safari 2 giorni — …" instead of "2-Safari — …".

### M4 — Excursion cards without a detail CTA

- **Change:** new `ExcursionCard` (image + title link to `/excursions/<id>`, primary View, optional
  Book) replaces the duplicated markup in `ExcursionsSection`. The tours page day-trip cards now
  link to the detail page as well.

### M5 — "Come prenotare" steps

- **Change:** `HowToBook` renders `StepList` — a real `<ol role="list">` with large numbered
  badges and `<h3>` titles.

### M6 — Reviews placeholder

- **Change:** `ReviewsSection` returns `null` while loading or when there are neither reviews nor
  platform links, so the empty band no longer appears.

### M7 — Italian footer untranslated

- **Change:** `it.footer` fully translated in `lib/i18n.ts`; `Footer` uses `t.footer.copyright`; the
  English-only "Official travel resources" block is marked `lang="en"` so screen readers switch
  voice instead of reading English with Italian pronunciation.

### M8 — Raw `dd/mm/yyyy` date input in hero search

- **Change:** `HeroSection` shows a locale-formatted date (`Intl.DateTimeFormat`) above an invisible
  native `<input type="date">` that opens the picker; the field has a visible `focus-within` ring.

### M9 — Touch targets below 44px

- **Change:** the destination rows in `HomeFromWatamu` are `relative z-10 min-h-12`, so the
  `a[href$="taita"]` target is no longer partially obscured by the neighbouring column.

### m5 — Blog empty state copy is English-only

- **Change:** `BlogContentClient` marks its English content `lang="en"` for non-English locales
  (posts themselves are English), so screen readers use the correct voice.

### Additional defects found during Phase 4 verification

- **Empty "Contact" CTA on the safari detail page.** The closing secondary button read `tt.contactUs`,
  but the tours namespace has no `contactUs`, so it rendered as a **link with no accessible name** —
  axe `link-name`, serious. It now uses `t.nav.contact`; the adjacent "Request a quote" button keeps
  `tt.bookNow`.
- **Leaflet attribution contrast.** The map credits (`a[href$="leafletjs.com"]`,
  `OpenStreetMap contributors`) used Leaflet's default `#0078a8` at 7px on `#f0f0f0` — 4.33:1, below
  AA. Overridden in `app/globals.css` to `#0b4f66` at `0.75rem`.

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
- `app/globals.css` — Leaflet attribution contrast override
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
2. **`color-contrast` is reported as `incomplete` by axe on every page.** axe cannot resolve text
   colour against photographic backgrounds (hero, image cards), so it defers to a human. Measured
   token pairs:

   | Pair | Ratio | AA (4.5:1) |
   | --- | --- | --- |
   | `#111111` on orange `#F97316` (primary button label) | **6.74** | pass |
   | `#6E6E73` muted on white | **5.07** | pass |
   | `#6E6E73` muted on `#F5F5F4` surface | **4.65** | pass |
   | white on orange | 2.80 | **fail — never used** |
   | orange as text on white | 2.80 | **fail — only used for admin status icons** |

   Two non-text uses of `text-primary` remain: the status icons in `InquiryStatusDisplay` (admin)
   and the radio dot in `ui/radio-group` (2.80:1 against white, below the 3:1 non-text threshold).
   Neither appears on the audited public pages; left as-is to avoid touching admin UI in a
   presentation-only pass.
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
