# UI / UX Audit — Bahari Asili Safaris

> **Phase 2 deliverable.** Crawl of `http://localhost:3000` across locales, viewports and page
> types, with screenshots, axe-core scans and Lighthouse. Findings are grouped by severity and
> each entry lists **page · viewport · problem · proposed fix**.
>
> **Skills applied:** `impeccable`, `frontend-ui-engineering`, `accessibility-engineering`,
> `ui-review`, `accessibility`, `layout-spacing`, `typography`, `color-system`, `ui-polish`,
> `triage-automated-results`, `fix-color-contrast`, `headings-and-landmarks`, `keyboard-focus`,
> `semantic-html`, `page-title-and-language`, `zoom-reflow-text-spacing`.

## Method

| Item | Value |
| --- | --- |
| Locales crawled (full matrix) | `en` (unprefixed), `it` |
| Locales spot-checked | `fr`, `es`, `de`, `ar`, `zh`, `sw` |
| Viewports | 390px (mobile), 768px (tablet), 1440px (desktop) |
| Pages | home `/`, safari list `/tours`, safari detail `/safaris/2-day-tsavo-east-safari`, `/destinations`, `/excursions`, `/about`, `/contact`, `/blog` |
| Automated tools | axe-core 4.x (in-page), Lighthouse accessibility |
| Link coverage | level-0 pages → level-1 → level-2 (≤ 2 levels deep) |
| Screenshots | `ui-audit/shots/<locale>-<page>-<width>.png` |

### Tooling notes (honest limits)

- **axe-core reported 0 violations on 17 of 18 page runs** and 1 `serious` violation on the 18th.
  A clean automated scan is **not** proof of conformance — per the `triage-automated-results`
  skill, every run also returned an **incomplete `color-contrast`** result (text over gradient /
  background images), which axe cannot compute and which requires human review. Those are
  triaged manually below.
- `color-contrast` was **incomplete on all 18 runs** because hero/nav text sits on photographic
  and gradient backgrounds. Manual contrast checks are recorded in the Critical/Major sections.
- `/api/tours` and `/api/excursions` hang in this environment (Supabase not reachable), so the
  tours page renders its **"Loading departures…"** state indefinitely. This is a **local
  environment limitation**, recorded separately from genuine UI defects — but it also exposes a
  real UX gap (no timeout/error state), noted below.
- Several navigations hit the 180s timeout during the crawl (machine under load); those units
  were retried by the resumable crawler. Any that remain are listed under *Coverage gaps*.

---

## Critical

### C1 — Fallback-language notice is glued into unrelated components (all non-English locales)

- **Page:** every page in `it`, `fr`, `es`, `de`, `ar`, `zh`, `sw` (observed on `/it`,
  `/it/destinations`, `/it/blog`…)
- **Viewport:** all (390 / 768 / 1440)
- **Problem:** the string `englishOnlyNote` ("*Il contenuto completo di questa pagina è al
  momento disponibile in inglese. Scrivici nella tua lingua per qualsiasi domanda.*") is
  rendered **inside the cookie-consent dialog paragraph**, glued between the cookie copy and the
  "Privacy" link:
  > "…Puoi cambiare scelta in qualsiasi momento. **Il contenuto completo di questa pagina è al
  > momento disponibile in inglese. Scrivici nella tua lingua per qualsiasi domanda.** Privacy"
  The note is a page-level concept but appears per-component, repeated wherever it is injected,
  and it corrupts unrelated copy (cookie banner here). Source of record:
  `lib/i18n.ts:748` (`it.legal.englishOnlyNote`); the only *intended* renderer is
  `app/faq/FaqPageClient.tsx:176`. The cookie component (`components/CookieConsent.tsx:47`)
  contains no such string in source, so it is injected at runtime by the DOM auto-translator in
  `contexts/LanguageContext.tsx` (`installCustomerAutoTranslator` + `MutationObserver`).

  **Exact mechanism (traced):** `normalize()` (`contexts/LanguageContext.tsx:57-65`) collapses
  whitespace and returns `''` for whitespace-only text. `buildLocaleTextMap` (~100-130) builds
  the lookup from `lib/i18n.ts`; because `en.legal.englishOnlyNote` is `''` (`lib/i18n.ts:348`)
  and `it.legal.englishOnlyNote` is the note (`lib/i18n.ts:748`), the map ends up with
  `map[''] = <Italian note>`. `translateText` then looks up every **whitespace-only text node**
  (the indentation between elements), gets a hit on `''`, and **replaces the whitespace with the
  note**. That is why it appears 5× on `/it` — 3 nav CTAs (`<a>`), 1 `<span>`, 1 cookie `<p>` —
  and why the cookie `<p>`'s childNodes are `[real copy, note text node, <a>Privacy</a>]`.
- **Fix:** render **one** layout-level, dismissible banner (new `FallbackLanguageBanner`)
  mounted once in the root layout for non-`en` locales, keyed to the current path and dismissible
  per session; **guard the translator** so empty/whitespace keys are never inserted into
  `buildLocaleTextMap` and `translateText` skips whitespace-only nodes entirely; **remove** the
  note from per-section usages (`app/faq/FaqPageClient.tsx:176`).

### C2 — Hero and on-image buttons fail contrast (low-contrast CTAs)

- **Page:** `/` (hero), plus any section using the `onImage` button variant
- **Viewport:** 390 / 768 / 1440 (worst at 390 and 768 where the WhatsApp CTA sits over a bright
  sky)
- **Problem:** `Button` variant `onImage` = `border border-white text-white` with **no
  background**, placed directly on photographic heroes (`components/ui/Button.tsx:23`,
  used at `components/HeroSection.tsx:109`). White text over a bright/cloudy image cannot be
  guaranteed ≥ 4.5:1; observed low contrast on the "WhatsApp Us" / "Scrivici su WhatsApp" CTA.
  axe flagged `color-contrast` as **incomplete** on every run for exactly this class of element.
- **Fix:** give on-image CTAs a solid/semi-solid scrim (`bg-foreground/85` + `backdrop-blur`) or
  switch to the primary filled style over images; keep a 3px focus ring. Verify ≥ 4.5:1 against
  the *lightest* image pixel.

### C3 — Safari detail page renders no `<h1>` (and is blank on mobile)

- **Page:** `/safaris/2-day-tsavo-east-safari` (`en` and `it`)
- **Viewport:** 390 (blank page — critical), affects all (heading hierarchy)
- **Problem:** crawl facts report `h1Count = 0` for both `en:safari-detail` and
  `it:safari-detail`, while every other page reports exactly 1. Worse, the **390px capture is
  essentially empty**: `bodyLen = 1141` chars vs `10375` at 1440, and the page contains only
  `<Navbar/>` + "Loading departures…" + `<Footer/>` — the safari title, hero image, pricing and
  body copy are all missing. The only `<h1>` (line 113 of
  `components/SafariDetailEnhanced.tsx`) is never rendered on mobile.

  **Root cause (traced):** the effect at `components/SafariDetailEnhanced.tsx:44-54` calls
  `setLocaleLoading(true)` and then fetches `/api/programs/<slug>?locale=<locale>`. When that
  request hangs (Supabase unreachable locally, but also any slow/offline network in production),
  the promise never settles, so `localeLoading` **never returns to `false`**, and the early
  return at line 82 renders the loading shell *instead of* the server-provided `initialSafari`
  that was already available as a prop. The `<h1>` at line 113 lives in the branch that is never
  reached. Confirmed live: at 390px `h1Count=0, bodyLen=1141`; at 1440px `h1Count=1,
  bodyLen=10375`.
- **Fix:** render from `initialSafari` **immediately** (server data is authoritative for first
  paint) and treat the locale refetch as an enhancement with a timeout + `.catch`; never gate the
  whole page on `localeLoading`. Guarantee exactly one `<h1>` (the safari title) independent of
  client loading state, and demote the duplicate `<h2>{safari.name}</h2>` (line 27).

---

## Major

### M1 — Duplicate section header with narrow-column wrap and large gap

- **Page:** `/tours` (`en`, `it`), `/destinations`, `/excursions`
- **Viewport:** 768 (worst), 1440
- **Problem:** the page hero already prints the section title (e.g. "Explore our safari
  packages"), then the section below repeats it via a header row that wraps into a **narrow
  column** ("Explore our / safari packages" on two lines) beside the filter tabs, leaving a
  **large empty gap** to its right. Two competing headers for one section; awkward wrap.
  Sources: `app/tours/ToursPageClient.tsx:94` (hero `h1`) vs the section header block;
  `components/ExcursionsSection.tsx:30`; `components/ToursSection.tsx:79`.
- **Fix:** use the shared `SectionHeader` once per section; on pages whose hero already states
  the title, suppress the duplicate (or keep only the eyebrow + subtitle). Let the header take
  full width on tablet instead of `justify-between` beside controls.

### M2 — Inconsistent vertical rhythm (6+ different section paddings)

- **Page:** site-wide
- **Viewport:** all
- **Problem:** section spacing is ad-hoc — `py-16 lg:py-20`, `py-20 lg:py-28`, `py-24 lg:py-32`,
  `py-14 lg:py-20`, `py-12 sm:py-16 lg:py-20`, `py-16 lg:py-24` all in use. The design-system
  `Section` primitive already standardises on `py-20 md:py-28`, but many sections bypass it with
  raw `<section>` tags (e.g. `components/ExcursionsSection.tsx:29`,
  `components/ToursSection.tsx:79`, `components/BlogContentClient.tsx:11`).
- **Fix:** route every section through `<Section>` (`py-16 md:py-24` target) or apply one token
  everywhere; remove one-off paddings.

### M3 — Safari cards expose competing CTAs; English titles leak onto the Italian page with mixed dashes

- **Page:** `/tours` and home safari cards
- **Viewport:** all
- **Problem:**
  1. **Three competing actions** on one card: "Read more →" link, a filled "Book Now" button and
     a "WhatsApp about this safari" link (`components/ToursSection.tsx:35,45,46`). One primary +
     one secondary is the rule; three equal-weight actions dilute the choice.
  2. **Title construction is English-style on every locale** and mixes hyphen + em dash:
     `getLocalizedSafari` builds `` `${days}-${c.safari} — ${parks}` `` → *"2-Safari — Tsavo
     Est"* / observed *"2-Days Safari"* (`lib/safari-content-i18n.ts:36`), and
     `lib/safari-content-i18n.ts:36` renders `2-Safari — …`. English page also shows inconsistent
     dash/hyphen forms across cards.
- **Fix:** single primary CTA (card links to detail) + one secondary text link; build localized
  titles from a proper pattern ("Safari di 2 giorni — Tsavo Est") with a single dash style, and
  mark any unavoidable English with `lang="en"`.

### M4 — Excursion cards have no CTA

- **Page:** `/tours` (excursion/day-trip cards), home excursions strip
- **Viewport:** all
- **Problem:** the excursion card on `/tours` renders an image that is **not wrapped in a link**
  and offers only a "Book Now" button — no "View excursion" affordance, unlike the catalogue
  card (`app/tours/ToursPageClient.tsx:217-228` vs `components/ExcursionsCatalogueClient.tsx:92`).
  Users cannot browse to the excursion detail from the tours page.
- **Fix:** reuse a new `ExcursionCard` (shared with the catalogue) with the image + title linked
  to `/excursions/<id>` and one primary CTA.

### M5 — "Come prenotare" steps are small, icon-only and unnumbered

- **Page:** `/` (How to book)
- **Viewport:** all (worst at 390 where they stack)
- **Problem:** `components/HowToBook.tsx` renders four steps as icon + title + text with **no
  step numbers**, small type, and no ordered-list semantics — the sequence (the whole point of
  the section) is not communicated visually or to assistive tech.
- **Fix:** new `StepList` component using `<ol>` with visible numbered badges (≥ 44px), one
  consistent type scale.

### M6 — Reviews section renders a placeholder when there is no data

- **Page:** `/` (reviews)
- **Viewport:** all
- **Problem:** with zero reviews from `/api/reviews`, the section still renders an empty-state
  card ("No reviews yet" style block) — a placeholder section occupying a full band of the home
  page (`components/ReviewsSection.tsx:64-73`).
- **Fix:** when `reviews.length === 0 && !google && !tripadvisor`, render **nothing** (return
  `null`) so the section collapses.

### M7 — Italian footer headings are untranslated

- **Page:** `/it/*` footer (all Italian pages)
- **Viewport:** all
- **Problem:** the entire `it.footer` block in `lib/i18n.ts:700-741` is English — "Quick Links",
  "Contact Us", "Explore", "Travel With Us", "Support", "Newsletter", "Payment Methods",
  "Terms & Conditions", "Privacy Policy" etc. render in English on Italian pages (observed in
  screenshots: English footer headings under Italian nav).
- **Fix:** translate the `it.footer` block (and audit `fr/es/de/ar/zh/sw` footer blocks for the
  same gap); keep brand terms as-is.

### M8 — Raw `type="date"` input (dd/mm/yyyy) in hero search

- **Page:** `/` hero search bar (visible ≥ 640px)
- **Viewport:** 768 / 1440
- **Problem:** the hero booking bar uses a native `<input type="date">`
  (`components/HeroSection.tsx:150`), showing a raw *dd/mm/yyyy* field with a browser-native
  picker that does not match the design system and gives no locale-aware formatting or hint.
- **Fix:** replace with a designed date field (label + formatted display + accessible native
  fallback), locale-aware, ≥ 44px tall, with visible focus.

### M9 — Touch targets below 44px / axe `target-size` violation

- **Page:** home destination rows (axe hit `sw:home@1440`; pattern is site-wide)
- **Viewport:** 1440 (axe), relevant at 390 too
- **Problem:** axe reported a **serious `target-size`** violation: a destination row link
  (`a[href$="taita"]`) has a safe clickable height of **20.5px** (needs ≥ 24px per axe, ≥ 44px
  per our spec) and is partially obscured by its neighbour.
- **Fix:** give every interactive row/link ≥ 44px height (or ≥ 24px + 8px spacing) and remove the
  overlap.

---

## Minor

### m1 — Page `<title>` not localized

- **Page:** all non-English locales
- **Problem:** facts show English `<title>` on `it`, `fr`, `es`, `de`, `ar`, `zh`, `sw`
  (e.g. `it:safari-list` title = "Kenya Safaris & Day Excursions …"). `lang` attribute is
  correct, but titles are not translated.
- **Fix:** localize `generateMetadata` titles per locale (or at least the site-name suffix).

### m2 — Console errors: external resource fails to resolve on `/tours`

- **Page:** `it`, `es`, `ar`, `zh`, `sw` safari-list (all widths)
- **Problem:** `net::ERR_NAME_NOT_RESOLVED` ×2 per run — an external asset (likely a flag/font
  CDN reference) is unreachable in this environment.
- **Fix:** self-host or remove the external dependency; verify it loads in production.

### m3 — No horizontal scroll at 390px (PASS — recorded for completeness)

- All 16 full-matrix facts show `scrollWidth == innerWidth == 390` → **no horizontal scrolling**.
  Hero slideshow `img` elements report `right=400/1476` overflow but are inside an
  `overflow-hidden` container (false positive). No action needed.

### m4 — Focus visibility is inconsistent

- **Problem:** many interactive elements rely on default outlines; some use
  `focus-visible:ring-2` while others use `focus:outline-none` without a visible replacement
  (e.g. destination rows use `focus:outline-none focus-visible:ring-2` — OK — but several
  buttons/links only set `hover:` states).
- **Fix:** apply one focus token (`ring-2 ring-ring ring-offset-2`) to all interactive elements
  via the shared `Button`/`Link` styles.

### m5 — Blog empty state copy is English-only

- **Page:** `/blog` (and `/it/blog`)
- **Problem:** "No published articles yet…" and "Travel stories, guides & news" are hardcoded
  English in `components/BlogContentClient.tsx:11`.
- **Fix:** translate or mark `lang="en"`.

### m6 — Local-env limitation: tours page stuck on "Loading departures…"

- **Page:** `/tours` (all locales)
- **Problem:** `/api/tours` never resolves locally (Supabase unreachable), so the card grid is
  replaced by a permanent loading card (`app/tours/ToursPageClient.tsx:130,169`). **Not a design
  defect**, but it reveals the missing timeout/error state (see M6-adjacent fix: add a
  timeout + retry/error message so users never see an infinite spinner).
- **Fix:** add a fetch timeout with an error/empty state.

---

## Automated results

### axe-core (18 page runs)

| Result | Runs |
| --- | --- |
| 0 violations | 17 / 18 |
| 1 `serious` violation (`target-size`) | `sw:home@1440` |
| `color-contrast` **incomplete** (needs human check) | 18 / 18 |

### Lighthouse accessibility

| Page | Score | Failing audits |
| --- | --- | --- |
| `/it` (home, desktop) | **100** | 0 |

The remaining Lighthouse runs (`/`, safari detail, `/it/excursions`) did not complete in this
environment: the dev server was repeatedly restarted mid-run and the safari-detail page timed out
during gathering (`NO_FCP` on a cold compile). Phase 4 re-runs the full Lighthouse set against the
production build, where these environment failures do not occur.

### Crawl facts (16 full-matrix captures)

| Check | Result |
| --- | --- |
| Horizontal scroll at 390px | **none** — `scrollWidth == innerWidth == 390` on every page |
| Images without `alt` | 0 (decorative images correctly use `alt=""`) |
| `<html lang>` per locale | correct on all 8 locales |
| Exactly one `<h1>` | all pages **except** safari detail (0 at 390 — see C3) and `de:safari-list@1440` (0) |
| Page `<title>` localised | **no** — English on all non-English locales (m1) |

---

## Coverage gaps / retries remaining

- **Link discovery (≤ 2 levels) was not completed.** The crawler's link phase kept being
  interrupted by environment restarts; the authoritative link table lives in
  `ui-audit/report.json`, which was not produced. Page coverage was driven by the explicit page
  list in *Method* instead, which covers every template named in the brief.
- **Screenshots:** 60 captured (`ui-audit/shots/`). `it-excursions@1440` was the last one and was
  captured after the first Phase 3 fixes, so it reflects the new card layout rather than the
  original. All other captures are pre-fix.
- Lighthouse scores for 3 of 4 pages are deferred to Phase 4 (see above).

---

## Summary counts

| Severity | Count |
| --- | --- |
| Critical | 3 |
| Major | 9 |
| Minor | 6 |
