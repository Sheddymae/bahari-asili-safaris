# Design sweep — Phase 0 audit

**Branch:** `design/single-colour`  
**Worktree:** `C:/Users/jacks/AppData/Local/Temp/opencode/bahari-single-colour`  
**Base HEAD:** `8c5b5fd feat(nav): refresh navbar and language switcher`  
**Date:** 2026-11-30  
**Status:** Phase 0 inspection complete. Implementation is **not** started; waiting for the owner’s `go`.

## Specification read first

The attached archive `C:/Users/jacks/Downloads/files (1).zip` was extracted to `C:/Users/jacks/AppData/Local/Temp/opencode/design-zip`. `DESIGN_SYSTEM.md` was read before any other work. Its governing rules:

- White `#FFFFFF` / black `#111111` / neutral grey only; `#F97316` is a button fill and small marks only.
- Never orange text on white, never white text on orange, black focus rings, no second hue, no red/green/teal.
- One typeface on the web: Inter via `next/font`; Helvetica in PDFs, retaining existing script fonts.
- One button component, one card pattern, one section rhythm.
- `lib/pdf-stamp.ts`, translations, dates, PDF data and the stamp call are untouchable.
- `npm run check:design` must fail on raw hex, colour functions, palette classes, literal PDF colour calls, extra font loading and stray `font-family`.

## Baseline (recorded before any source change)

Environment note: a fresh `npm install` in the new worktree timed out. The worktree uses a filesystem junction to the sibling worktree’s installed `node_modules`. No dependency or lockfile was changed. No root `*.ps1` script was run.

| Check | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | Pass — `✔ No ESLint warnings or errors`. Only the Next 15 `next lint` deprecation notice was printed. |
| TypeScript | `npx tsc --noEmit` | Pass — exit `0`, **0** `error TS` lines. |
| Build | `npm run build` | Pass — `✓ Generating static pages (203/203)`, exit `0`. |

Known warnings in the baseline build, unchanged by this audit:

- `@next/swc-win32-x64-msvc ... is not a valid Win32 application` (native binding fallback).
- `@supabase/realtime-js` and `@supabase/supabase-js` use `process.version(s)` in an Edge Runtime import trace.
- Webpack cache notice for a large string.

The owner expected pre-existing TS errors in `app/auth/dashboard/*` and `lib/locale-content.ts`. At this HEAD and in this worktree the actual count is **0**. Those files were not touched. This count is the reference for every later phase.

## Explicit favicon request handled during Phase 0

After the baseline was captured, the owner supplied `C:/Users/jacks/Downloads/Bahari Asili Safaris.svg` and asked for it to be used as the official icon/favicon, unchanged and clean.

- Added `app/icon.svg` as a byte-identical copy. SHA-256: `3C85E27D12EBA32CDAFA8390E0C4102A56928F710217F4D43359E7226B4DB92F`.
- `app/layout.tsx` metadata now uses `icons: { icon: '/icon.svg', apple: '/images/logo/apple-touch-icon.png' }`. The old PNG `icon` entries were removed; the Apple touch icon is preserved.
- No SVG content, text, translation, date, data, route, API, auth, booking or builder logic was changed.
- A build after the first metadata edit passed with `204/204` static pages and a new `/icon.svg` route. A served-HTML check showed only the Apple link, because `generateMetadata` overrides file-based icon links; the metadata was then corrected to point `icon` at `/icon.svg`.
- Final rebuild passed with `204/204` static pages. Final served HTML contains exactly two matching links: `<link rel="icon" href="/icon.svg"/>` and `<link rel="apple-touch-icon" href="/images/logo/apple-touch-icon.png"/>`. Final lint, `npx tsc --noEmit` (`0` errors) and `git diff --check` all pass.

This is the only implementation change made during Phase 0 and was done on explicit instruction, outside the general “wait for go” gate.

---

## 1. Colour-source inventory

All counts below are from tracked source at base HEAD unless noted. Patterns: `#RGB[A]` / `#RRGGBB[AA]`, `rgb()/rgba()/hsl()/hsla()/color-mix()`, Tailwind palette utility classes, arbitrary colour classes, inline style attributes and SVG `fill`/`stroke` attributes.

### 1.1 Core theme/config sources

| Source | Findings |
| --- | --- |
| `tailwind.config.ts` | 56 hex literals; 26 `rgb()`/`color-mix()` occurrences in `boxShadow`; `darkMode: ['class']`; `extend.fontFamily` has 2 entries (`poppins`, `inter`); `extend.colors` has 87 entries across `book` (11), `safari` (11), `ember` (2), `ocean` (10), `sand` (10), `ink` (11), `cyan` (10) and 22 semantic aliases. The local `orangeRamp` constant defines 10 hex steps. |
| `app/brand.css` | 23 hex literals; 4 `rgb()` shadow values; 27 colour-valued custom properties. Includes `--brand-primary #F97316`, `--brand-primary-hover #EA580C`, `--brand-primary-deep #9A3412`, `--brand-teal #0F5560`, `--brand-sand #F5F1E8`, `--surface-link-dark #FDBA74`, plus `--color-*`, `--surface-*`, `--shadow-*` aliases. Font vars: `--font-display: 'Poppins', 'Inter', Arial, sans-serif`, `--font-body: 'Inter', Arial, sans-serif`. |
| `app/globals.css` | 21 hex literals; 27 `rgb()/rgba()/color-mix()` occurrences; 25 `:root` declarations (24 semantic colour aliases plus `--container-width`); no `.dark` block. Google Fonts import on line 3. `body` uses `bg-white text-gray-800 font-inter`; headings use `font-poppins`. Utilities redefine `font-poppins`, `font-inter`, `text-ocean`, `text-orange`, `bg-ocean`, `bg-orange`, `bg-sand`, `border-ocean`. |
| `app/responsive.css` | 0 colour literals or colour variables found. |
| `components.json` | No colour literal. `tailwind.baseColor: "neutral"`, `cssVariables: true` — another token-source pointer that must be reconciled. |
| Tailwind dark mode | `tailwind.config.ts:17 darkMode: ['class']`; `components/ui/chart.tsx:9` defines `THEMES.dark = '.dark'`. No `.dark` CSS block exists. |

### 1.2 Hardcoded hex literals by file

Total: **451** occurrences.

| Count | File |
| ---: | --- |
| 92 | `lib/email-templates.ts` |
| 63 | `lib/quotation-email.ts` |
| 56 | `tailwind.config.ts` |
| 40 | `app/api/booking/route.ts` |
| 35 | `components/flags/SvgFlags.tsx` |
| 30 | `scripts/check-contrast.mjs` |
| 23 | `app/brand.css` |
| 21 | `app/globals.css` |
| 18 | `app/destinations/page.tsx` |
| 14 | `components/ExcursionsCatalogueClient.tsx` |
| 10 | `components/SafariRouteMap.tsx` |
| 9 | `app/api/booking/invoice/route.ts` |
| 8 | `components/AuthModal.tsx` |
| 5 | `components/ui/chart.tsx` |
| 5 | `components/SocialButtons.tsx` |
| 4 | `app/auth/login/page.tsx` |
| 4 | `lib/pdf-brand.ts` |
| 3 | `lib/voucher-generator.ts` |
| 2 | `lib/qr.ts` |
| 2 | `app/manifest.ts` |
| 2 | `components/brand/DesignSystem.tsx` |
| 2 | `lib/pdf-stamp.ts` (protected — do not modify) |
| 1 | `app/contact/ContactPageClient.tsx` |
| 1 | `app/api/callback/route.ts` |
| 1 | `components/admin/AdminShell.tsx` |

`scripts/check-contrast.mjs` and `components/flags/SvgFlags.tsx` are check/data assets rather than page chrome; they still need explicit allow-listing or token migration decisions in the enforcement script.

### 1.3 Colour functions by file

Total: **91** occurrences of `rgb()`, `rgba()`, `hsl()`, `hsla()` or `color-mix()`.

| Count | File |
| ---: | --- |
| 27 | `app/globals.css` |
| 26 | `tailwind.config.ts` |
| 5 | `components/AboutSection.tsx` |
| 5 | `components/TravelerEssentials.tsx` |
| 4 | `app/brand.css` |
| 4 | `components/HomeTransfersInfiniteStack.tsx` |
| 3 | `components/SafariRouteMap.tsx` |
| 3 | `components/TransfersStackingCards.tsx` |
| 2 | `components/brand/DesignSystem.tsx` |
| 2 | `app/services/ServicesPageClient.tsx` |
| 2 | `components/ExcursionsCatalogueClient.tsx` |
| 1 | `lib/email-templates.ts` |
| 1 | `app/api/booking/route.ts` |
| 1 | `lib/quotation-email.ts` |
| 1 | `components/WildlifeCalendarSection.tsx` |
| 1 | `components/HomeDestinationsSection.tsx` |
| 1 | `components/CompactSafariCard.tsx` |
| 1 | `components/WhatsAppButton.tsx` |
| 1 | `components/Navbar.tsx` |

### 1.4 Tailwind palette utility classes by file

Total: **1,960** occurrences. This count includes token-adjacent families (`white`, `black`, `book`, `safari`, `ocean`, `sand`, `ink`, `ember`) and default Tailwind families.

<details>
<summary>Full per-file counts</summary>

| Count | File |
| ---: | --- |
| 85 | `app/auth/dashboard/bookings/page.tsx` |
| 75 | `components/SafariDetailEnhanced.tsx` |
| 66 | `app/auth/dashboard/page.tsx` |
| 61 | `app/globals.css` |
| 53 | `components/ToursSection.tsx` |
| 46 | `components/ClientDashboard.tsx` |
| 45 | `components/HeroBookingModal.tsx` |
| 44 | `components/SafariAssistant.tsx` |
| 42 | `components/WildlifeCalendarSection.tsx` |
| 42 | `app/services/ServicesPageClient.tsx` |
| 40 | `components/BookingModal.tsx` |
| 40 | `components/admin/AdminShell.tsx` |
| 39 | `components/HomeTransfersInfiniteStack.tsx` |
| 39 | `app/auth/dashboard/pricing/page.tsx` |
| 39 | `app/auth/dashboard/bin/page.tsx` |
| 38 | `components/Footer.tsx` |
| 37 | `components/DestinationDetailClient.tsx` |
| 36 | `components/HomeConversionSection.tsx` |
| 35 | `components/AboutSection.tsx` |
| 35 | `components/admin/ContentManager.tsx` |
| 34 | `components/BookingOverlay.tsx` |
| 31 | `components/TransfersStackingCards.tsx` |
| 31 | `app/auth/dashboard/calendar/page.tsx` |
| 31 | `components/TravelerEssentials.tsx` |
| 31 | `app/auth/dashboard/quotations/page.tsx` |
| 29 | `components/ExcursionDetailClient.tsx` |
| 27 | `components/TransfersSection.tsx` |
| 27 | `components/admin/DocumentWorkspace.tsx` |
| 27 | `components/ExcursionsCatalogueClient.tsx` |
| 27 | `app/about/AboutPageClient.tsx` |
| 27 | `app/auth/dashboard/packages/page.tsx` |
| 27 | `app/auth/dashboard/travelers/page.tsx` |
| 26 | `components/AuthModal.tsx` |
| 26 | `components/GallerySection.tsx` |
| 23 | `components/admin/MediaPicker.tsx` |
| 23 | `app/auth/dashboard/analytics/page.tsx` |
| 23 | `app/auth/dashboard/media/page.tsx` |
| 22 | `app/tours/ToursPageClient.tsx` |
| 22 | `components/ExcursionsSection.tsx` |
| 22 | `components/admin/RichTextEditor.tsx` |
| 22 | `app/destinations/page.tsx` |
| 22 | `components/ReviewCenter.tsx` |
| 21 | `components/OfficialTravelResources.tsx` |
| 20 | `components/safari-builder/ResultStep.tsx` |
| 18 | `components/CallbackRequest.tsx` |
| 17 | `components/HomeDestinationsSection.tsx` |
| 16 | `components/HeroSection.tsx` |
| 16 | `app/contact/ContactPageClient.tsx` |
| 15 | `components/ProgramGuideSections.tsx` |
| 14 | `components/safari-builder/TripDetailsStep.tsx` |
| 13 | `app/partners/page.tsx` |
| 13 | `components/NationalitySelect.tsx` |
| 13 | `components/CompactSafariCard.tsx` |
| 13 | `components/ServicesSection.tsx` |
| 12 | `components/LanguageFloatingSelector.tsx` |
| 12 | `components/brand/DesignSystem.tsx` |
| 12 | `components/Navbar.tsx` |
| 11 | `components/auth/InactivityWarningModal.tsx` |
| 10 | `app/guides/[slug]/page.tsx` |
| 10 | `components/BlogContentClient.tsx` |
| 10 | `components/MemoriesSection.tsx` |
| 10 | `components/safari-builder/TravellersStep.tsx` |
| 9 | `components/safari-builder/DestinationsStep.tsx` |
| 9 | `components/HeroSlideshow.tsx` |
| 7 | `app/not-found.tsx` |
| 7 | `components/safari-builder/InterestsStep.tsx` |
| 7 | `components/ItineraryTimeline.tsx` |
| 7 | `app/error.tsx` |
| 6 | `components/ActivityOverview.tsx` |
| 6 | `app/page.tsx` |
| 6 | `components/FinalCtaSection.tsx` |
| 6 | `app/faq/FaqPageClient.tsx` |
| 6 | `components/CookieConsent.tsx` |
| 6 | `components/safari-builder/BuilderProgress.tsx` |
| 5 | `components/BuildSafariPromo.tsx` |
| 5 | `app/layout.tsx` |
| 4 | `components/WhatsAppButton.tsx` |
| 4 | `components/TrustProofStrip.tsx` |
| 3 | `components/ui/badge.tsx` |
| 3 | `components/ui/chart.tsx` |
| 3 | `components/safari-builder/SafariBuilder.tsx` |
| 3 | `components/InquiryStatusDisplay.tsx` |
| 3 | `components/LanguageSwitcher.tsx` |
| 3 | `app/privacy/PrivacyPageClient.tsx` |
| 3 | `app/guides/page.tsx` |
| 3 | `components/SocialButtons.tsx` |
| 3 | `components/SafariRouteMap.tsx` |
| 3 | `app/blog/[slug]/page.tsx` |
| 3 | `app/booking/BookingPageClient.tsx` |
| 3 | `app/terms/TermsPageClient.tsx` |
| 2 | `app/signup/page.tsx` |
| 2 | `components/ui/radio-group.tsx` |
| 2 | `components/ui/toggle.tsx` |
| 2 | `components/TrustStrip.tsx` |
| 2 | `app/login/page.tsx` |
| 2 | `components/design-system/Section.tsx` |
| 1 | `components/ui/input.tsx` |
| 1 | `components/ui/menubar.tsx` |
| 1 | `components/ui/sheet.tsx` |
| 1 | `components/ui/calendar.tsx` |
| 1 | `components/ui/toast.tsx` |
| 1 | `components/ui/switch.tsx` |
| 1 | `components/ui/command.tsx` |
| 1 | `components/ui/checkbox.tsx` |
| 1 | `components/ui/alert-dialog.tsx` |
| 1 | `components/ui/context-menu.tsx` |
| 1 | `components/ui/dropdown-menu.tsx` |
| 1 | `components/ui/drawer.tsx` |
| 1 | `components/ui/dialog.tsx` |

</details>

High-risk classes seen in the sweep scope: `text-white` **239**, `text-ocean` **138**, `text-safari` **103**, `bg-safari` **103**, `bg-primary` **28**, `text-red` **28**, `bg-red` **20**, `text-primary` **20**, `bg-orange` **11**. These are the main sources of orange/teal/red text and white-on-orange risk.

### 1.5 Arbitrary colour classes

Total: **42**.

| Count | File |
| ---: | --- |
| 18 | `app/destinations/page.tsx` |
| 14 | `components/ExcursionsCatalogueClient.tsx` |
| 4 | `components/AuthModal.tsx` |
| 4 | `app/auth/login/page.tsx` |
| 1 | `components/admin/AdminShell.tsx` |
| 1 | `app/contact/ContactPageClient.tsx` |

### 1.6 Inline styles

Total: **19** `style={{...}}` / `style="..."` attributes.

| Count | File |
| ---: | --- |
| 3 | `components/HeroSection.tsx` |
| 2 | `components/GallerySection.tsx` |
| 2 | `components/TransfersStackingCards.tsx` |
| 2 | `app/auth/dashboard/analytics/page.tsx` |
| 1 | `components/SocialButtons.tsx` |
| 1 | `components/TravelerEssentials.tsx` |
| 1 | `components/ui/chart.tsx` |
| 1 | `components/ui/progress.tsx` |
| 1 | `components/SafariRouteMap.tsx` |
| 1 | `components/AnimateOnScroll.tsx` |
| 1 | `components/AboutSection.tsx` |
| 1 | `components/HeroSlideshow.tsx` |
| 1 | `components/LanguageFloatingSelector.tsx` |
| 1 | `components/HomeTransfersInfiniteStack.tsx` |

Several are layout/animation values, not colours. Each must be checked before replacement so behaviour is preserved.

### 1.7 SVG fills acting as UI

Total: **41** `fill=` / `stroke=` attributes.

| Count | File |
| ---: | --- |
| 36 | `components/flags/SvgFlags.tsx` (flag artwork; national flags are content, not UI chrome) |
| 5 | `components/ui/chart.tsx` (chart series colours — needs token decision) |

The newly added `app/icon.svg` contains its own white background rectangles. It is the supplied official artwork, copied verbatim, and is not a UI palette source to restyle.

---

## 2. Font-source inventory

| Source | Findings |
| --- | --- |
| `next/font` | **0** imports anywhere. Phase 1 will add the single Inter font here. |
| Google Fonts link | **1**: `app/globals.css:3` imports Poppins (400/500/600/700/800) and Inter (400/500/600). |
| `@font-face` | **0** declarations. |
| `font-family` declarations | **16** total: `app/globals.css` 5, `lib/email-templates.ts` 5, `app/api/booking/route.ts` 2, `lib/quotation-email.ts` 1, `components/SafariRouteMap.tsx` 1, `app/api/callback/route.ts` 1, `app/api/booking/invoice/route.ts` 1. |
| Tailwind `fontFamily` | 2 entries in `tailwind.config.ts`: `poppins`, `inter`. |
| CSS font vars | 2 in `app/brand.css`: `--font-display`, `--font-body`, both naming Poppins/Inter/Arial. |
| Utility classes | `font-poppins`: **215** occurrences; `font-inter`: **477** occurrences. Both must collapse to one global `font-sans`. |

<details>
<summary>font-poppins per-file counts</summary>

`components/DestinationDetailClient.tsx` 11; `components/ExcursionDetailClient.tsx` 10; `components/HomeConversionSection.tsx` 10; `app/about/AboutPageClient.tsx` 10; `components/safari-builder/ResultStep.tsx` 10; `components/BookingOverlay.tsx` 8; `components/TransfersStackingCards.tsx` 8; `components/SafariDetailEnhanced.tsx` 8; `components/ToursSection.tsx` 7; `components/AboutSection.tsx` 6; `components/TransfersSection.tsx` 6; `components/HomeTransfersInfiniteStack.tsx` 6; `components/HeroBookingModal.tsx` 6; `app/destinations/page.tsx` 6; `components/ExcursionsCatalogueClient.tsx` 5; `app/tours/ToursPageClient.tsx` 5; `components/ExcursionsSection.tsx` 5; `components/ProgramGuideSections.tsx` 5; `components/Footer.tsx` 5; `app/services/ServicesPageClient.tsx` 5; `app/partners/page.tsx` 4; `components/MemoriesSection.tsx` 4; `components/AuthModal.tsx` 3; `app/guides/[slug]/page.tsx` 3; `components/OfficialTravelResources.tsx` 3; `components/ItineraryWithMap.tsx` 2; `app/faq/FaqPageClient.tsx` 2; `components/safari-builder/TravellersStep.tsx` 2; `components/TravelerEssentials.tsx` 2; `components/WildlifeCalendarSection.tsx` 2; `components/home/HomeFromWatamu.tsx` 2; `app/contact/ContactPageClient.tsx` 2; `components/ServicesSection.tsx` 2; `components/safari-builder/SafariBuilder.tsx` 2; `components/safari-builder/DestinationsStep.tsx` 2; `app/terms/TermsPageClient.tsx` 2; `app/guides/page.tsx` 2; `components/BlogContentClient.tsx` 2; `components/BookingModal.tsx` 2; `app/privacy/PrivacyPageClient.tsx` 2; `app/globals.css` 2; `components/CallbackRequest.tsx` 2; `components/HeroSection.tsx` 2; `components/HomeDestinationsSection.tsx` 2; `components/home/HomeCoast.tsx` 1; `components/home/HomeIntro.tsx` 1; `components/BuildSafariPromo.tsx` 1; `components/safari-builder/BuilderProgress.tsx` 1; `app/blog/[slug]/page.tsx` 1; `components/safari-builder/TripDetailsStep.tsx` 1; `components/safari-builder/InterestsStep.tsx` 1; `components/design-system/SectionHeader.tsx` 1; `components/FinalCtaSection.tsx` 1; `components/CookieConsent.tsx` 1; `components/GallerySection.tsx` 1; `components/ItineraryTimeline.tsx` 1; `components/ReviewsSection.tsx` 1; `components/design-system/Card.tsx` 1; `components/design-system/SafariCard.tsx` 1; `components/InquiryStatusDisplay.tsx` 1; `app/booking/BookingPageClient.tsx` 1; `components/CompactSafariCard.tsx` 1.

</details>

<details>
<summary>font-inter per-file counts</summary>

`components/SafariDetailEnhanced.tsx` 33; `components/ProgramGuideSections.tsx` 24; `app/tours/ToursPageClient.tsx` 21; `components/ToursSection.tsx` 20; `components/DestinationDetailClient.tsx` 18; `components/safari-builder/ResultStep.tsx` 17; `components/Footer.tsx` 16; `components/BookingOverlay.tsx` 16; `components/HeroBookingModal.tsx` 15; `components/AuthModal.tsx` 15; `components/Navbar.tsx` 14; `app/services/ServicesPageClient.tsx` 13; `components/ExcursionDetailClient.tsx` 12; `components/HomeConversionSection.tsx` 12; `components/WildlifeCalendarSection.tsx` 12; `components/safari-builder/TripDetailsStep.tsx` 11; `components/ExcursionsCatalogueClient.tsx` 11; `app/about/AboutPageClient.tsx` 10; `app/destinations/page.tsx` 10; `app/guides/[slug]/page.tsx` 9; `components/AboutSection.tsx` 8; `components/HeroSection.tsx` 8; `components/ExcursionsSection.tsx` 7; `app/partners/page.tsx` 7; `components/safari-builder/TravellersStep.tsx` 7; `components/OfficialTravelResources.tsx` 7; `app/contact/ContactPageClient.tsx` 6; `components/TransfersSection.tsx` 6; `components/TransfersStackingCards.tsx` 6; `components/GallerySection.tsx` 6; `components/home/HomeFromWatamu.tsx` 5; `components/HomeDestinationsSection.tsx` 5; `app/faq/FaqPageClient.tsx` 5; `app/guides/page.tsx` 5; `components/HomeTransfersInfiniteStack.tsx` 5; `app/terms/TermsPageClient.tsx` 4; `components/safari-builder/DestinationsStep.tsx` 4; `components/ReviewsSection.tsx` 4; `components/TravelerEssentials.tsx` 4; `components/NationalitySelect.tsx` 4; `app/privacy/PrivacyPageClient.tsx` 4; `components/safari-builder/SafariBuilder.tsx` 3; `components/design-system/SafariCard.tsx` 3; `components/home/HomeCoast.tsx` 3; `components/home/HomePopularSafaris.tsx` 3; `components/LanguageFloatingSelector.tsx` 3; `components/MemoriesSection.tsx` 3; `components/InquiryStatusDisplay.tsx` 3; `components/CompactSafariCard.tsx` 3; `components/ServicesSection.tsx` 3; `components/safari-builder/InterestsStep.tsx` 2; `components/home/HomeIntro.tsx` 2; `components/home/HomeTeam.tsx` 2; `app/globals.css` 2; `app/booking/BookingPageClient.tsx` 2; `components/FinalCtaSection.tsx` 2; `app/blog/[slug]/page.tsx` 1; `components/CallbackRequest.tsx` 1; `components/safari-builder/BuilderProgress.tsx` 1; `components/BookingModal.tsx` 1; `components/TrustStrip.tsx` 1; `components/TrustProofStrip.tsx` 1; `components/SocialButtons.tsx` 1; `components/design-system/Button.tsx` 1; `components/LanguageSwitcher.tsx` 1; `components/design-system/SectionHeader.tsx` 1; `components/design-system/Card.tsx` 1.

</details>

---

## 3. PDF generator inventory

Only the four named generators are in scope. `lib/pdf-stamp.ts` was inspected for dependencies but is protected and must not be modified.

### 3.1 Call counts

| File | `setTextColor(` | `setFillColor(` | `setDrawColor(` | `setFont(` |
| --- | ---: | ---: | ---: | ---: |
| `lib/invoice-generator.ts` | 18 | 5 | 3 | 10 |
| `lib/payment-receipt-generator.ts` | 14 | 6 | 3 | 11 |
| `lib/voucher-generator.ts` | 20 | 7 | 4 | 19 |
| `lib/visa-itinerary-generator.ts` | 11 | 4 | 2 | 9 |
| **Subtotal, four generators** | **63** | **22** | **12** | **49** |
| `lib/pdf-stamp.ts` — protected | 1 | 0 | 0 | 1 |
| `lib/invoice-font.ts` — font loader | 0 | 0 | 0 | 2 |

The earlier broad `setFont` search matched `setFontSize`; the table above uses `\bsetFont\(` and is the correct inventory.

### 3.2 Every colour/font call, by line

**`lib/invoice-generator.ts`**

- `setTextColor`: 124, 129, 133, 140, 152, 155, 159, 185, 209, 212, 213, 214, 216, 219, 223, 231, 235, 238
- `setFillColor`: 123, 150, 158, 216, 237
- `setDrawColor`: 156, 211, 234
- `setFont`: 124, 129, 140, 152, 185, 209, 219, 223, 231, 238

**`lib/payment-receipt-generator.ts`**

- `setTextColor`: 50, 56, 58, 73, 81, 84, 90, 104, 114, 134, 149
- `setFillColor`: 48, 55, 73, 84, 89, 148
- `setDrawColor`: 53, 107, 134
- `setFont`: 50, 56, 58, 73, 81, 84, 90, 104, 109, 149

**`lib/voucher-generator.ts`**

- `setTextColor`: 75, 95, 101, 111, 121, 143, 154, 157, 197, 199, 215, 221, 233, 258, 273, 277, 285, 302, 311, 334
- `setFillColor`: 73, 92, 109, 119, 139, 253, 307
- `setDrawColor`: 114, 254, 268, 296
- `setFont`: 76, 96, 106, 122, 127, 141, 149, 156, 192, 213, 219, 231, 256, 271, 275, 283, 300, 309, 332

**`lib/visa-itinerary-generator.ts`**

- `setTextColor`: 24, 25, 28, 29, 33, 34, 36, 38
- `setFillColor`: 24, 27, 34, 38
- `setDrawColor`: 30, 36
- `setFont`: 24, 25, 28, 29, 33, 34, 38

### 3.3 Font loading for non-Latin locales

- `lib/invoice-font.ts:12-49` — `registerInvoiceFont(doc, locale)`.
  - Line 13: `ar → NotoArabic`, `zh → NotoCJK`, otherwise `NotoSans`.
  - Line 14: files `NotoSansArabic-Regular.ttf`, `NotoSansCJK-sc.ttf`, `NotoSans-Regular.ttf`.
  - Lines 19-25: browser `fetch('/fonts/...')` or Node `fs.readFile(process.cwd()/public/fonts/...)`.
  - Lines 27-38: rejects CFF/OTTO `NotoSansCJK-sc.ttf` early and falls back.
  - Lines 39-41: `addFileToVFS`, `addFont`, `setFont(fontName, 'normal')`.
  - Lines 44-48: Helvetica fallback and `setR2L` handling.
- Only `lib/invoice-generator.ts:106` calls `registerInvoiceFont`. The other three generators hardcode `'helvetica'`, including for Arabic/Chinese output. Phase 4 must pass the existing font name as a `family` argument through the new helpers rather than replacing this logic.

### 3.4 Current PDF palette bridge

`lib/pdf-brand.ts` exports:

- `BRAND_TEAL = [22, 125, 149]`
- `BRAND_ORANGE = [255, 116, 24]`
- `BRAND_OFFWHITE = [245, 241, 232]`
- `BRAND_TEXT = [31, 41, 55]`
- `BRAND_LIGHT = [82, 97, 107]`

Current PDFs use teal header/footer bands, orange banners/totals, white-on-orange text, green success fills/text, red/orange/amber payment status colours, and an orange note box in the visa letter. All of these must become neutral + one short orange accent bar, with icon-plus-text for status and black-on-orange labels where orange fill remains.

---

## 4. Phase plan

1. **Foundation** — add `app/tokens.css`, `design/tailwind-theme.ts`, `lib/fonts.ts`, `components/ui/Button.tsx`, `scripts/check-design-tokens.mjs`; collapse `tailwind.config.ts` to the new theme while keeping non-colour `extend`; switch layout to `next/font` Inter and import tokens; remove old colour vars/`.dark` handling from `globals.css`; add `check:design`. Verify baseline, commit.
2. **Components and shared UI** — one Button/ButtonLink/buttonClasses, token-only shadcn/ui, card/input patterns, navbar, language switcher, cookie/consent, all modal and builder step buttons. Preserve every handler, href and `type`. Commit.
3. **Page sweep** — groups of public pages and modals, alternating `bg-background`/`bg-surface`, global type scale, no eyebrows/all-caps/decorative numbering, icon+text states. No copy/i18n/route changes. Commit per group.
4. **PDF documents** — add `lib/pdf-theme.ts` (or use the supplied `pdf-theme.ts` as the base) and replace literal colour/font calls in the four generators only. Keep `pdf-stamp.ts`, translations, dates, data, logo placement and script-font loading intact. Generate Latin + Arabic + Chinese samples for all four and inspect. Commit.
5. **QA** — baseline recheck, clean `check:design`, grep guards, functional smoke tests, 360/390/768/1024/1440 responsive pass, keyboard and reduced-motion pass, write `docs/design-sweep-summary.md`.

## 5. Open questions carried into the sweep

These do not block Phase 0 but need owner answers before the relevant phase:

- Safari builder step count: owner copy says 6 steps; existing code/verifier references 5.
- Canonical spelling: `Masai` vs `Maasai`.
- “Booking Information” footer target route/section.
- Trust-strip factual claims require content sign-off.
- Scope of long FAQ/Terms/Privacy/travel-guide/modal text changes: presentation only unless explicit copy instruction.
- Admin/dashboard styling exception: Phase 3 says “dashboard styling only”; confirm how far the token sweep reaches into `app/auth/dashboard/*`.
- Disney-named safari image licence/originality.
- Previous page-fix work on `redesign/clean-ui` remains separate and uncommitted; the known `Nairobi JKIA` localized-copy leak in `it/fr/es/de/sw` on `/transfers` is still open there.

## 6. Stop condition

Phase 0 is complete. No Phase 1 file has been created or changed. Awaiting `go` to begin Phase 1.
