# Phase 0 redesign audit — Bahari Asili Safaris

Date: 2026-11-29  
Branch: `redesign/clean-ui` (created from local commit `4ac7fef`; `main` is ahead of `origin/main` by 1 and was not pushed).  
Scope: read-only inspection plus this document. No application source, config, migration, env file or `*.ps1` script was changed or run.

Repositories inspected:

- Primary working clone: `C:/Users/jacks/AppData/Local/Temp/opencode/bahari`
- Live site: `https://www.bahariasilisafaris.co.ke/`

---

## 1. Baseline

### 1.1 Commands run on `redesign/clean-ui`

| Command | Result | Exact finding / count |
|---|---|---|
| `npm install` | Passed | `up to date, audited 590 packages in 58s`; `18 vulnerabilities (9 moderate, 9 high)`. Warning: `allow-scripts 1 package has install scripts not yet covered by allowScripts: core-js@3.49.0 (postinstall ...)`. No `npm audit fix` was run. |
| `npm run typecheck` (`tsc --noEmit`) | Passed | Exit 0. **0 errors, 0 warnings.** |
| `npx tsc --noEmit --incremental false` | Passed | Exit 0. **0 errors, 0 warnings.** This rules out a cached incremental result. |
| `npm run lint` (`next lint`) | Passed | `✔ No ESLint warnings or errors` (**0 warnings, 0 errors**). Deprecation notice: `next lint is deprecated and will be removed in Next.js 16`. |
| `npm run build` (`next build`, Next.js 15.5.29) | Passed | `✓ Compiled successfully`; 203/203 static pages generated. Three identical warnings: `Attempted to load @next/swc-win32-x64-msvc ... is not a valid Win32 application`, followed by WASM fallback. No build errors. |

**Baseline gate for every later phase:** typecheck 0 errors, lint 0 warnings/errors, build pass with 203 pages and only the three known SWC warnings above.

### 1.2 Discrepancy to confirm

The brief says known pre-existing TypeScript errors exist in `app/auth/dashboard/*` and `lib/locale-content.ts`. On this branch, with and without incremental caching, `tsc --noEmit` reports **0 errors**. No files in those areas were modified. See question Q9.

### 1.3 Carried-forward production QA evidence (not re-run in Phase 0)

From the already-delivered QA audit on commit `4ac7fef`:

- `npm run check:seo` passed; `npm run check:i18n` passed; `npm run check:contrast` passed.
- `npm run check:content` reported `0/62` owner-verified catalogue items.
- `npm run check:sitemap` failed on `/book` and `/booking`.
- `npm audit --omit=dev` reported 2 production vulnerabilities (1 high, 1 moderate).
- Lighthouse on the stable-English home page: Accessibility `0.98`, Best Practices `1`, SEO `0.67`; field performance/CWV unavailable.
- Live invalid safari slug was still HTTP `200` with title `Safari not found | Bahari Asili Safaris`; the local soft-404 fix is not deployed yet.

These remain open production findings and are outside the presentation-only redesign scope unless the owner changes scope.

### 1.4 Live browser method and limitation

- Browser audit used the live site with `localStorage['bahari-locale']='en'`, cookie `bahari-locale=en`, and cookie consent dismissed, so English copy was stable.
- Available tab was approximately **800 × 666 CSS px** with **794 px client width** and DPR 1.25. Exact 360/390/768/1024/1440 px emulation was **not available** in this environment. No horizontal overflow was detected at 794 px on any sampled page, but the requested breakpoint sweep remains unverified; see Phase 9.

---

## 2. Route inventory under `app/`

### 2.1 Public / rendered page routes (49)

| URL | Route file |
|---|---|
| `/` | `app/page.tsx` |
| `/about` | `app/about/page.tsx` |
| `/tours` | `app/tours/page.tsx` |
| `/safaris/[slug]` | `app/safaris/[slug]/page.tsx` |
| `/destinations` | `app/destinations/page.tsx` |
| `/destinations/[slug]` | `app/destinations/[slug]/page.tsx` |
| `/services` | `app/services/page.tsx` |
| `/excursions` | `app/excursions/page.tsx` |
| `/excursions/[slug]` | `app/excursions/[slug]/page.tsx` |
| `/transfers` | `app/transfers/page.tsx` |
| `/partners` | `app/partners/page.tsx` |
| `/blog` | `app/blog/page.tsx` |
| `/blog/[slug]` | `app/blog/[slug]/page.tsx` |
| `/contact` | `app/contact/page.tsx` |
| `/faq` | `app/faq/page.tsx` |
| `/travel-guide` | `app/travel-guide/page.tsx` |
| `/guides` | `app/guides/page.tsx` |
| `/guides/[slug]` | `app/guides/[slug]/page.tsx` |
| `/terms` | `app/terms/page.tsx` |
| `/privacy` | `app/privacy/page.tsx` |
| `/book` | `app/book/page.tsx` |
| `/booking` | `app/booking/page.tsx` |
| `/build-your-safari` | `app/build-your-safari/page.tsx` |
| `/login` | `app/login/page.tsx` |
| `/signup` | `app/signup/page.tsx` |
| `/auth/login` | `app/auth/login/page.tsx` |
| `/account` | `app/account/page.tsx` |
| `/dashboard` | `app/dashboard/page.tsx` |
| `/admin` | `app/admin/page.tsx` |
| `/auth/dashboard` | `app/auth/dashboard/page.tsx` |
| `/auth/dashboard/analytics` | `app/auth/dashboard/analytics/page.tsx` |
| `/auth/dashboard/articles` | `app/auth/dashboard/articles/page.tsx` |
| `/auth/dashboard/bin` | `app/auth/dashboard/bin/page.tsx` |
| `/auth/dashboard/blog` | `app/auth/dashboard/blog/page.tsx` |
| `/auth/dashboard/bookings` | `app/auth/dashboard/bookings/page.tsx` |
| `/auth/dashboard/calendar` | `app/auth/dashboard/calendar/page.tsx` |
| `/auth/dashboard/documents` | `app/auth/dashboard/documents/page.tsx` |
| `/auth/dashboard/excursions` | `app/auth/dashboard/excursions/page.tsx` |
| `/auth/dashboard/invoices` | `app/auth/dashboard/invoices/page.tsx` |
| `/auth/dashboard/itineraries` | `app/auth/dashboard/itineraries/page.tsx` |
| `/auth/dashboard/media` | `app/auth/dashboard/media/page.tsx` |
| `/auth/dashboard/news` | `app/auth/dashboard/news/page.tsx` |
| `/auth/dashboard/packages` | `app/auth/dashboard/packages/page.tsx` |
| `/auth/dashboard/payments` | `app/auth/dashboard/payments/page.tsx` |
| `/auth/dashboard/pricing` | `app/auth/dashboard/pricing/page.tsx` |
| `/auth/dashboard/quotations` | `app/auth/dashboard/quotations/page.tsx` |
| `/auth/dashboard/safari-blu` | `app/auth/dashboard/safari-blu/page.tsx` |
| `/auth/dashboard/travelers` | `app/auth/dashboard/travelers/page.tsx` |
| `/auth/dashboard/vouchers` | `app/auth/dashboard/vouchers/page.tsx` |

Note: `/account` and `/admin` are redirect stubs. `/book` and `/booking` are separate booking entry points and the sitemap check currently fails on both.

### 2.2 API / route handlers (40)

| Group | Route files |
|---|---|
| Root handlers | `app/programs/[slug]/route.ts`, `app/llms.txt/route.ts`, `app/auth/callback/route.ts` |
| Public API | `app/api/booking/route.ts`, `app/api/booking/invoice/route.ts`, `app/api/callback/route.ts`, `app/api/content/route.ts`, `app/api/excursions/route.ts`, `app/api/newsletter/route.ts`, `app/api/programs/route.ts`, `app/api/programs/[slug]/route.ts`, `app/api/quotation/route.ts`, `app/api/reviews/route.ts`, `app/api/safari-assistant/route.ts`, `app/api/safari-builder/route.ts` |
| Auth / account API | `app/api/auth/activity/route.ts`, `app/api/auth/link-bookings/route.ts`, `app/api/auth/session/route.ts`, `app/api/auth/signout/route.ts`, `app/api/account/reviews/route.ts`, `app/api/account/documents/[id]/route.ts`, `app/api/account/invoices/[id]/route.ts` |
| Admin API | `app/api/admin/session/route.ts`, `app/api/admin/login/route.ts`, `app/api/admin/logout/route.ts`, `app/api/admin/bin/route.ts`, `app/api/admin/content/route.ts`, `app/api/admin/documents/route.ts`, `app/api/admin/documents/url/route.ts`, `app/api/admin/export/route.ts`, `app/api/admin/gallery/route.ts`, `app/api/admin/media/route.ts`, `app/api/admin/pricing/route.ts`, `app/api/admin/programs/route.ts`, `app/api/admin/quotations/route.ts`, `app/api/admin/quotations/[id]/route.ts`, `app/api/admin/reservations/route.ts`, `app/api/admin/reservations/[id]/route.ts`, `app/api/admin/reservations/[id]/resend/route.ts`, `app/api/admin/reservations/[id]/send-email/route.ts` |

### 2.3 Shared App Router files

- Root: `app/layout.tsx`, `app/error.tsx`, `app/not-found.tsx`, `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`.
- Styles: `app/globals.css`, `app/responsive.css`, `app/brand.css`.
- Nested layouts: `app/auth/layout.tsx`, `app/account/layout.tsx`, `app/admin/layout.tsx`, `app/dashboard/layout.tsx`, `app/login/layout.tsx`, `app/signup/layout.tsx`, `app/booking/layout.tsx`, `app/destinations/layout.tsx`, `app/partners/layout.tsx`.
- No `loading.tsx` files were found.

---

## 3. Code and style inventory

### 3.1 Colour inventory

**Current semantic conflict:** `app/brand.css:5-7` calls teal `#0F5560` `--brand-primary` and orange `#F97316` `--brand-secondary`, while the requested design target promotes the orange to be the only primary. The exact orange from the current “Plan My Safari” family is `#F97316`, with hover `#EA580C`.

Sources:

| Source | Values |
|---|---|
| `app/brand.css:5-84` | `--brand-primary:#0F5560`, `--brand-primary-hover:#0B424B`, `--brand-primary-deep:#08343A`; `--brand-secondary:#F97316`, `--brand-secondary-hover:#EA580C`; `--brand-sand:#F5F1E8`, `--brand-sand-deep:#EAE2D2`; `--brand-text:#1F2937`, `--brand-text-muted:#52616B`; `--brand-bg:#FFFFFF`, `--brand-border:#D9E1E3`, `--brand-surface-soft:#F7F9F8`, `--brand-focus:#0F5560`; shadows based on `rgb(15 85 96 / ...)`, `rgb(17 51 59 / ...)`. |
| `tailwind.config.ts:17-73` | `book`/`safari`/`ember`: `#F97316`, `#EA580C`; `ocean`/`cyan`: teal ramp `#0F5560` → `#08343A` / `#031417`; `sand`: `#F5F1E8` → `#1F2937`; `ink`: `#1F2937`, `#475569`; semantic `hsl(var(--...))` aliases. Many scale steps intentionally collapse to the same hex. |
| `app/globals.css:9-34` | First `:root`: `--primary 188 73% 22%` (teal), `--accent 25 95% 53%` (orange), `--secondary 42 39% 94%`, `--muted 210 20% 96%`, `--destructive 0 84% 60%`, `--border/input 214 32% 91%`, `--ring 188 73% 22%`. |
| `app/globals.css:242-270` | Second `:root`: `--surface-ink:#1F2937`, `--surface-sand:#F5F1E8`, `--surface-ocean:#0F5560`, `--surface-link-light:#0F5560`, `--surface-link-dark:#BFEAF0`, `--surface-muted-light:#475569`, `--surface-muted-dark:#D6DEE4`; dark image scrims `rgba(0,0,0,.78/.34/.08)`. |
| `app/globals.css:389-408` | Third `:root` overrides the HSL block again: `--foreground/card/popover 220 23% 16%`, `--muted-foreground 207 13% 35%`, `--accent 25 95% 53%`, `--border/input 204 18% 87%`, `--ring 189 74% 15%`. Duplicate/overridden tokens. |
| Hardcoded in components/CSS | WhatsApp green `#25D366`, `#20bd5a`, `#168f45` (`components/WhatsAppButton.tsx:63,86`, `components/SafariAssistant.tsx:84`, `components/ToursSection.tsx:56`, `components/SafariDetailEnhanced.tsx`); `#16181A` contrast-on-orange (`globals.css:275-279`); `#292018` accent button text (`globals.css:486`); `#FFB37E` footer Safari accent (`globals.css:307`); `#BFEAF0`/`#D6DEE4` dark-surface link/muted; `#ef4444` error/destructive; Google-logo colours `#4285F4`, `#34A853`, `#FBBC05`, `#EA4335` in `components/AuthModal.tsx:363-366`; `bg-emerald-400` in `components/SafariAssistant.tsx:65`. |
| Hardcoded page palettes | `app/destinations/page.tsx:27-43,55,65-70,127`; `components/services/ServicesPageClient.tsx:37-52`; `components/excursions/ExcursionsCatalogueClient.tsx:29,35,40,44,49,61,97,104`. |

Distinct Tailwind families in use: `book`, `safari`, `ember`, `ocean`, `cyan`, `sand`, `ink`, plus default `orange`, `amber`, `teal`, `green`, `emerald`, `red`, `slate`, `white`, `black` utilities. This is the main “more than one accent” problem.

### 3.2 Fonts

| Font | Method | Weights | Where |
|---|---|---|---|
| Poppins | Google Fonts CSS `@import` at `app/globals.css:3`; Tailwind `font-poppins` (`tailwind.config.ts:13`); `--font-display` at `app/brand.css:53` | 400, 500, 600, 700, 800 | Headings and many branded components |
| Inter | Same `@import`; Tailwind `font-inter`; body at `app/globals.css:38`; `--font-body` | 400, 500, 600 | Body copy and UI |
| Caveat | Same `@import`; Tailwind `font-caveat` | 500, 600, 700 | Configured; limited observed use |
| Arial / sans-serif | Fallback stacks | n/a | `app/brand.css:53-54`, `app/globals.css:203-204` |
| NotoSans / NotoSansArabic / NotoSansCJK-sc | Local TTFs in `public/fonts/` | Regular | PDF/invoice generation only (`lib/invoice-font.ts:13-14,28-30`); not a webfont |

Target: one heading font + one body font. Poppins + Inter is the least disruptive pair already in use; Caveat should be removed from the webfont import if unused after Phase 1.

### 3.3 Radii, shadows, spacing, containers, buttons, cards, inputs

**Radii**

- `tailwind.config.ts:74-82`: `sm/md/lg = 4px`, `card = 1rem`, `pill = 9999px`, `2xl = 16px`, `3xl = 24px`.
- `app/globals.css:14`: `--radius:.5rem`; `app/brand.css:68-73`: `--radius-sm:6px`, `--radius-md:12px`, `--radius-lg:18px`, `--radius-xl:24px`, `--radius-pill:999px`, `--radius:var(--radius-md)`.
- Components mix `rounded-[4px]`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-full`.
- `app/globals.css:198-214` forces `border-radius:4px !important` on brand buttons, overriding other systems.

**Shadows**

- Tailwind: `shadow-card`, `shadow-card-hover`, `shadow-hero` (`tailwind.config.ts:121-125`).
- CSS: `--shadow-sm/md/lg/focus` (`app/brand.css:74-77`).
- Arbitrary component shadows: `shadow-[0_8px_24px_rgba(0,0,0,0.22)]` (`WhatsAppButton.tsx:75`), multiple heavy shadows in `TravelerEssentials.tsx:120-164` and `SafariAssistant.tsx:64-71`.
- `app/globals.css:64-77` adds a global button glow that `:215-217` later neutralises for most buttons.

**Section spacing and containers**

- `.section-padding` gives `px-4 sm:px-6 lg:px-8` (`globals.css:53`); `.section-brand` uses `clamp(var(--space-7),7vw,var(--space-10))` and a mobile override (`:415-417,514`).
- Dominant container `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`; also `max-w-6xl/5xl/4xl/3xl/2xl/md` throughout.
- Brand container max is 1200px (`app/brand.css:48-50`, `globals.css:410-413`).
- Ad-hoc section padding: `py-16 lg:py-20`, `py-20 lg:py-28`, `py-24 lg:py-32`, `py-12 sm:py-16 lg:py-24` in `ToursSection.tsx`, `WildlifeCalendarSection.tsx`, `ServicesSection.tsx`, `TransfersStackingCards.tsx`, etc. No single vertical rhythm exists.

**Buttons**

- shadcn variants in `components/ui/button.tsx:7-56`.
- Brand classes `.brand-button`, `.brand-button-primary`, `.brand-button-secondary`, `.button-brand*` in `globals.css:198-214,454-493`.
- Bespoke inline buttons in `Navbar.tsx:81,92-93,106`, `CookieConsent.tsx:49-50`, `SafariAssistant.tsx:64,83-85`, `WhatsAppButton.tsx:69-96`.
- Global `button`/`[role=button]` transitions, transform and glow at `globals.css:58-77`, partly cancelled at `:215-217`.

**Cards**

- shadcn `components/ui/card.tsx:5-86` (`rounded-lg border bg-card shadow-sm`).
- `.surface-brand` (`globals.css:447-452`).
- `.safari-editorial-card` (`globals.css:220-223`, 4px, no border/shadow).
- `.tour-card` (`globals.css:89-90`).
- Bespoke rounded-2xl/3xl cards with `shadow-card`, `shadow-xl`, custom hovers in `ToursSection.tsx`, `TravelerEssentials.tsx`, `TransfersSection.tsx`, `SafariAssistant.tsx`.
- Two-button safari cards persist in `components/ToursSection.tsx:35,56` and related components.

**Inputs**

- shadcn `components/ui/input.tsx:8-25`: `h-10 rounded-md border-input px-3 py-2 text-sm ring-2`.
- Custom `CallbackRequest.tsx:51-52`: `rounded-xl border-border px-4 py-3 focus:ring-ocean-200`.
- Booking/admin forms use further variants. No shared height/radius/focus token.

### 3.4 Hero video references

| File | Lines / evidence |
|---|---|
| `components/CinematicHeroVideo.tsx` | Full client component. State `videoLoaded`, `hasReducedMotion`, `videoSrc` (`:15-17`); effects sync viewport/reduced motion and pause/play (`:21-51`); renders poster `Image` (`:69-78`) and `<video key={src} src={videoSrc} poster={heroVideoConfig.poster} autoPlay muted playsInline loop preload="metadata" aria-hidden tabIndex={-1}>` (`:81-97`). |
| `lib/video-config.ts` | `desktop:'/videos/hero-drone-desktop.mp4'` (`:16`), `mobile:'/videos/hero-drone-mobile.mp4'` (`:19`), `poster:'/images/hero/video-poster.jpg'` (`:22`), fallback duration 90 (`:27`); `textOverlayCheckpoints` use i18n keys `cinematic.overlay.welcome/discover/beyond/journey.title|subtitle` (`:45-86`); helpers at `:91-142`. |
| `components/HeroSection.tsx` | Imports at `:8`, wraps hero content at `:125`; glyph arrow at `:121`. |
| `public/videos/hero-drone-desktop.mp4`, `public/videos/hero-drone-mobile.mp4` | Exist. Repo grep found no other component/page reference. |
| `public/images/hero/video-poster.jpg` | Used by `lib/video-config.ts` / `CinematicHeroVideo.tsx`. |
| `public/images/hero/video-poster.png` | Exists but is not referenced by hero code. |
| `next.config.js:29` | Contains `Strict-Transport-Security ... preload`, unrelated to media preload. No HTML preload tags for video were found. |

Conclusion: the video files are used **only** by the hero. They are safe to delete only after the owner approves Phase 3 (the brief already authorises this if Phase 0 confirms no other use).

**Hero image gap:** the owner says `public/images/hero/hero-1.jpg` … `hero-4.jpg` are provided. Phase 0 found only:

- `public/images/hero/hero-diani.jpg`
- `public/images/hero/image.png`
- `public/images/hero/video-poster.jpg`
- `public/images/hero/video-poster.png`

No `hero-1` … `hero-4` files or string references exist. Phase 3 is blocked until they are uploaded/confirmed (Q1).

### 3.5 Language selection and persistence

| Step | Mechanism | Exact code |
|---|---|---|
| Locale type | `en`, `it`, `fr`, `es`, `de`, `ar`, `zh`, `sw`; RTL = `ar` | `lib/i18n.ts:1-3`; translation blocks at `:6,372,761,1149,1536,1924,2312,2700` |
| Provider | `LanguageProvider` state `locale`, `hydrated`; exposes `{locale,setLocale,t,isRTL}` | `contexts/LanguageContext.tsx:19,46-51,210-211,243,267,270-272` |
| Storage key | `bahari-locale` for both cookie and localStorage | `contexts/LanguageContext.tsx:11,221-227,259-260`; `middleware.ts:67,70,80`; `app/layout.tsx:51` |
| Server initial locale | Reads `x-bahari-locale` header or cookie, validates, defaults `en`, sets `<html lang dir>` | `app/layout.tsx:48-55` |
| Client hydration | URL prefix wins and writes storage; otherwise stored non-`en` locale sets cookie and `window.location.replace(localizedPath(...)+search+hash)`; stored `en` stays | `contexts/LanguageContext.tsx:214-241` |
| Persist on change | `setLocale(next)` sets state, `localStorage`, cookie `bahari-locale=<next>; Path=/; Max-Age=31536000; SameSite=Lax` | `contexts/LanguageContext.tsx:256-264` |
| Navigate on change | `handleSelect(code)` calls `setLocale(code)`, closes UI, then `window.location.assign(localizedPath(pathname, code)+search+hash)` | `components/LanguageFloatingSelector.tsx:107-119` |
| Middleware | Treats first path segment as locale, rewrites to unprefixed tree, sets `x-bahari-locale`/`x-bahari-path`; redirects `/en/...` and locale-prefixed private paths 308; redirects saved non-default locale 307; matcher excludes static/image/favicon/images/videos | `middleware.ts:39-95,97-99,191-193`; `localizedPath` imported at `:3` |
| DOM translation | `installCustomerAutoTranslator(locale)` observes DOM and replaces text/attributes; skips admin/dashboard paths | `contexts/LanguageContext.tsx:134-207,251-254` |
| Mount | Floating selector imported and rendered once in root layout | `app/layout.tsx:9,62`; no other TSX mount found |

The new navbar switcher must call the same `useLanguage().setLocale` and the same `localizedPath()` navigation pattern. It must not create a second persistence mechanism.

### 3.6 Floating / fixed / sticky widgets

| Widget | File | Position / z-index | Visibility / issue |
|---|---|---|---|
| Skip link | `app/layout.tsx:57` | `sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4`, `focus:z-[300]` | Keyboard only. Target `#main-content` is missing on most routes. |
| Language floating selector | `components/LanguageFloatingSelector.tsx:124-128,220-228,258,308`; mount `app/layout.tsx:62` | `fixed left:max(16px,env(safe-area-inset-left)) bottom:max(16px,env(safe-area-inset-bottom))`; wrapper `z-[60]`, tooltip `z-[9999]` | All breakpoints; tooltip hidden on mobile via `hidden ... sm:block`. |
| WhatsApp / call button | `components/WhatsAppButton.tsx:43-97`; mount `app/layout.tsx:63`; also `components/PageShell.tsx:7,21` and `components/ExcursionDetailClient.tsx:8,80` | `fixed bottom-5 right-5`, `z-[9999]`, expands call/WhatsApp | All breakpoints. Duplicated on several pages. |
| Cookie consent | `components/CookieConsent.tsx:41-55`; mount `app/layout.tsx:64` | `fixed inset-x-0 bottom-0`, `z-[200]` | All breakpoints. |
| Callback request | `components/CallbackRequest.tsx:41-58`; inline mount in `components/Footer.tsx:10,49` | Non-inline: `fixed bottom-20 right-5`, button `z-[9998]`, modal `z-[10000]` | Footer currently uses `inline`; no global fixed mount observed live. |
| Safari assistant | `components/SafariAssistant.tsx:63-89` | `fixed bottom-5 right-5`, `z-[9999]` | No mount found outside the component; would collide with WhatsApp if mounted. |
| Navbar | `components/Navbar.tsx:67,85,104` | `fixed top-0 left-0 right-0`, `z-50`; dropdown `z-50` | Desktop links `hidden xl:flex`; mobile controls `xl:hidden`. |
| Toast viewport | `components/ui/toast.tsx:19` | `fixed top-0 ... sm:bottom-0 sm:right-0`, `z-[100]` | All breakpoints. |
| Modals / overlays | `HeroBookingModal.tsx:141 z-[200]`, `BookingModal.tsx:148 z-[100]`, `BookingOverlay.tsx:150 z-40`, `AuthModal.tsx:332 z-[200]`, `GallerySection.tsx:122 z-[100]`, `NationalitySelect.tsx:56 z-[80]`, `InactivityWarningModal.tsx:41 z-[500]`, Radix overlays mostly `z-50` | Various | Focus-trap and dialog semantics need verification in Phase 8. |
| Admin shell | `components/admin/AdminShell.tsx:63-64` | Fixed sidebar `z-50`, overlay `z-40` | Overlay `lg:hidden`. |

Live DOM observed four fixed widgets on most public pages: navbar `z-50`, language fan `z-60`, WhatsApp/contact `z-9999`, toast/overlay `z-100`. `/tours`, `/excursions`, `/excursions/safari-blu-mida` and `/about` showed **two** `fixed bottom-5 right-5 z-[9999]` contact widgets.

### 3.7 Locale codes and labels

Canonical codes from `lib/i18n.ts:1-3`: `en`, `it`, `fr`, `es`, `de`, `ar`, `zh`, `sw`; `ar` is RTL.

Native labels and greetings used by the current selector (`components/LanguageFloatingSelector.tsx:11-28`):

| Code | English label | Native label | Greeting |
|---|---|---|---|
| `de` | German | Deutsch | Hallo |
| `fr` | French | Français | Bonjour |
| `it` | Italian | Italiano | Ciao |
| `en` | English | English | Hello |
| `sw` | Swahili | Kiswahili | Habari |
| `ar` | Arabic | العربية | مرحباً |
| `zh` | Chinese | 中文 | 你好 |
| `es` | Spanish | Español | Hola |

`flag-icons` is **not** installed; `lucide-react` is already installed (`package.json:59`).

### 3.8 Image assets and hotlinks

All files under `public/images/` and `public/videos/` (inventory from the style agent):

- Brand/logo: `bahari-asili-stamp.png`, `logo/apple-touch-icon.png`, `logo/icon-192.png`, `logo/icon-512.png`, `logo/logo.png`, `logo/logo-horizontal.png`, `logo/logo-icon.png`, `logo/logo-white.png`.
- Hero/video: `hero/hero-diani.jpg`, `hero/image.png`, `hero/video-poster.jpg`, `hero/video-poster.png`, `videos/hero-drone-desktop.mp4`, `videos/hero-drone-mobile.mp4`.
- Home: `home/bahari_safari_jeep.jpg.webp`, `home/services-safari-jeep.jpg`.
- Destinations: `destinations/masai-mara.jpg`.
- Safaris: `safari-1day-tsavo-east.jpg`, `safari-2day-amboseli.jpg`, `safari-2day-lake-nakuru.jpg`, `safari-2day-naivasha-hellsgate.jpg`, `safari-2day-taita-hills.jpg`, `safari-2day-tsavo-west.jpg`, `safari-3day-amboseli.jpg`, `safari-3day-nakuru-mara.jpg`, `safari-3day-tsavo-west-east.jpg`, `safari-4day-amboseli-tsavo.jpg`, `safari-4day-masai-mara.jpg`, `safari-4day-naivasha-nakuru-mara.jpg`, `safari-4day-taita-tsavo.jpg`, `safari-4day-tsavo-east-west.jpg`, `safari-5day-mara-nakuru-amboseli.jpg`, `safari-experience-tsavo.jpg`, `safari-inside-tsavo-amboseli.jpg`, `safari-mufasa.jpg`, `safari-nala-taita.jpg`, `safari-rafiki.jpg`, `safari-sarabi.jpg`, `safari-simba-timon.jpg`, `safari-tembo.jpg`, `safari-tumbili.jpg`, `safari-twiga.jpg`, `safari-zazu.jpg`.
- Excursions: `arabuko-sokoke-forest.jpg`, `blue-safari-mida-creek.jpg`, `blue-safari-sardegna-island.jpg`, `dabaso-village-tour.jpg`, `deep-sea-fishing.jpg`, `dolphin-turtle-swim.jpg`, `falconry-of-kenya.jpg`, `gede-ruins.jpg`, `kitesurfing-lesson.jpg`, `love-island.jpg`, `malindi-town-tour.jpg`, `mambrui-sand-dunes.jpg`, `mangrove-canoe-mida-creek.jpg`, `marafa-hells-kitchen.jpg`, `robinson-golden-beach.jpg`, `sunset-dhow-cruise.jpg`, `turtle-conservation.jpg`.
- Gallery: `coast-beach.png`, `lodge-dining.png`, `lodge-luxury.png`, `marine-coral.png`, `safari-birds.png`, `safari-buffalo.png`, `safari-elephants.png`, `safari-gamedrive.png`, `safari-giraffe.png`, `safari-leopard.png`, `safari-lions.png`, `safari-rhino.png`, `safari-sunset.png`, `safari-wildebeest.png`, `safari-zebra.png`.
- Other public files: `BingSiteAuth.xml`, `favicon.ico`, `googleccdde9200a87b28d.html`, `fonts/NotoSans-Regular.ttf`, `fonts/NotoSansArabic-Regular.ttf`, `fonts/NotoSansCJK-sc.ttf`.

**Flag for owner/licence review — do not delete in this phase:** `safari-simba-timon.jpg`, `safari-zazu.jpg` (explicit Lion King character-name risk), plus the same-pattern files `safari-mufasa.jpg`, `safari-nala-taita.jpg`, `safari-rafiki.jpg`, `safari-sarabi.jpg`. `safari-tembo.jpg`, `safari-tumbili.jpg`, `safari-twiga.jpg` use Swahili animal names and are not character flags by name alone.

**Hotlinked external images:**

- `components/Footer.tsx:67` — `https://tourkenya.go.ke/wp-content/uploads/2024/06/tra-1.jpg`
- `components/Footer.tsx:84` — `https://etakenya.go.ke/images/ke_coa.png`
- `app/services/ServicesPageClient.tsx:77` — `https://etakenya.go.ke/images/ke_coa.png`
- `components/SafariRouteMap.tsx:111` — `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (map tiles, not a content logo)

Four of these are logo hotlinks; map tiles are runtime map behaviour and should not be changed.

**Oversized image requests observed live:** `_next/image?...w=3840&q=75` for `logo-horizontal.png` on essentially every public page (`components/Navbar.tsx:71`, `components/Footer.tsx:42` use `width={1752} height={798}`), and many catalogue images (`love-island.jpg`, `safari-inside-tsavo-amboseli.jpg`, `safari-nala-taita.jpg`, `safari-zazu.jpg`, excursion thumbnails, gallery PNGs). No `sizes` discipline; `priority` only on LCP still needs to be established after the hero rewrite.

### 3.9 Text glyphs and template patterns

- Glyph arrows: `components/HeroSection.tsx:121` (`{t.hero.bookNow} →`), `components/SafariDetailEnhanced.tsx:136`, `components/AboutSection.tsx:90`, `components/ExcursionsSection.tsx:30,38`, `components/TransfersSection.tsx:54`, `components/ToursSection.tsx:35,56,79`, `app/guides/page.tsx:40`, `components/HomeTransfersInfiniteStack.tsx:24,33,42,51`. No `↘` found; `→` is the dominant glyph.
- Eyebrow motif: `.eyebrow-brand` at `app/globals.css:419-425`; `components/brand/DesignSystem.tsx:47,54,70,112,121,131`; repeated in `TravelerEssentials.tsx:77`, `TransfersStackingCards.tsx:96`, `OfficialTravelResources.tsx:11-14,25`, `HomeConversionSection.tsx:54`, `TransfersSection.tsx:64`, `ToursSection.tsx:79-80`, `ServicesSection.tsx:34`, etc.
- Decorative “01 / …” marketing numbering was not confirmed in components; functional numbering exists in `BookingModal.tsx:148` (`step X of 3`), `BuilderProgress.tsx`, and legal headings (`TermsPageClient.tsx`).
- Generic overlay copy exists in `lib/video-config.ts:45-86` ("WELCOME TO THE WILD", "DISCOVER KENYA", "YOUR JOURNEY AWAITS").
- `Masai` / `Maasai`: 204 source matches across code/docs/data. Product data and slugs often use `Masai`; prose/translations often use `Maasai`; cultural references use `Maasai`. Representative files: `lib/i18n.ts:57,141,188`, `lib/tours-data.ts:266-632`, `lib/destinations-data.ts:40-45`, `lib/home-landing-i18n.ts:20,34-40`, `components/home/HomeFromWatamu.tsx:12`, `components/BookingOverlay.tsx:31`, `docs/ota-listing-kit.md` (54 occurrences).

---

## 4. UI / UX audit

### 4.1 Live DOM results (stable English, 794 px client width)

| Route | H1 count | Notable live findings |
|---|---:|---|
| `/` | 1 | Hero `<video src="/videos/hero-drone-desktop.mp4" poster="/images/hero/video-poster.jpg">`; 1 arrow glyph; 5 WhatsApp links; 4 fixed widgets; 3 broken/oversized `w=3840` image requests; 2 external hotlinked logos; no horizontal overflow; 0 missing alts. |
| `/tours` | **2** | Duplicate page shell/content after hydration: two H1s, two H2s, two footer heading sets, two fixed WhatsApp widgets, duplicate external logos. |
| `/safaris/2-day-tsavo-east-safari` | **0** | Only footer H4s in the heading outline; 2 WhatsApp links; oversized logo request. |
| `/destinations` | 1 | H1 plus repeated H2 of same text; many `w=3840` catalogue images including flagged character-named files. |
| `/destinations/tsavo` | 1 | Long prose; FAQ headings; flagged character-named images; no overflow. |
| `/services` | 1 | H1 plus repeated H2; 7 WhatsApp links; three external logo instances; hardcoded eTA block. |
| `/build-your-safari` | 1 | Live flow shows Step 1 "When are you coming?"; only one H1; no overflow. |
| `/excursions` | 1 | H1 plus repeated H2; two fixed WhatsApp widgets; 17 `w=3840` image requests. |
| `/excursions/safari-blu-mida` | 1 | Two fixed WhatsApp widgets; flagged/large images; no overflow. |
| `/transfers` | 1 | Slogan H1 "We take care of\neverything"; mixed gallery/safari images; no overflow. |
| `/about` | 1 | Long prose; two fixed WhatsApp widgets; repeated “Watamu/Kenyan-owned” claims. |
| `/partners` | 1 | Generic partnership copy; sparse card structure. |
| `/blog` | 1 | Supabase image request via `_next/image` failed in this session; oversized logo. |
| `/contact` | 1 | Short page; contact widget duplication; hardcoded English in source. |
| `/faq` | 1 | Dense Q&A wall; hardcoded English in source. |
| `/travel-guide` | **0** | Starts at H2 "Everything you need before you travel"; needs one H1. |
| `/terms` | 1 | 12 numbered H2 sections; long text wall. |
| `/privacy` | 1 | 7 H2 sections; long text wall. |
| `/login` | **0** | Auth modal uses H2 "Welcome back" twice; no H1. |
| `/dashboard` | **0** | Redirected to `/login?redirect=%2Fdashboard`; no H1. |
| `/booking` | 1 | Page H1 plus a separate 3-step booking modal H2; competing CTAs. |
| `/guides` | 1 | **4 arrow glyphs** from "Read the guide →" cards. |
| `/guides/kenya-safari-costs` | 1 | Long article; 5973 body chars; no overflow. |

Every sampled page showed `missingAlt: 0` and `hasOverflow: false` at 794 px. Exact 360/390/768/1024/1440 px checks remain outstanding.

### 4.2 Per-page findings against the checklist

Key: **A** AI-slop/copy, **C** CTA/widget duplication, **N** naming, **V** visual consistency, **H** hierarchy/text wall, **P** performance/assets, **A11y** accessibility, **I18n** hardcoded copy.

| Page / screen | Findings |
|---|---|
| Home (`app/page.tsx`, `components/home/*`, `components/HeroSection.tsx`, `components/FinalCtaSection.tsx`) | **A:** eyebrow-led sections in `CinematicTextOverlay.tsx:14-17`, `home/HomeIntro.tsx:13-16,21-25`, `home/HomeWhy.tsx:14-17`, `FinalCtaSection.tsx:18,21,24`; generic superlatives and repeated Watamu/Kenya claims; slogan CTA band. **C:** hero arrow CTA + WhatsApp + book/explore CTAs + global WhatsApp/callback. **N:** "Travel services" vs "Experiences"/"Excursions" (`lib/service-hub-i18n.ts:10`, `Navbar.tsx:54`). **V:** radii from `rounded-[4px]` to `rounded-3xl`. **H:** long intro/why prose. **P:** video hero, `w=3840` logo and card images. **A11y:** glyph arrow at `HeroSection.tsx:121`; skip target exists but floating widgets overlap. |
| Tours (`app/tours/page.tsx`, `components/ToursSection.tsx`, `components/home/HomePopularSafaris.tsx`) | **C:** two buttons per card (`ToursSection.tsx:35,56`) plus section/global CTAs. **N/V:** mixed `Masai`/`Maasai`; card styling differs from destination/excursion cards. **A:** broad blurbs at `HomePopularSafaris.tsx:26,45,49,52`. **P:** `w=3840` images. **A11y:** live duplicate H1 + duplicate WhatsApp widget. |
| Safari detail (`app/safaris/[slug]/page.tsx`, `components/SafariDetailEnhanced.tsx`) | **A/C:** long narrative and several booking/WhatsApp paths. **V/H:** detail panels vary; itinerary/inclusions dense. **A11y:** live 0 H1; glyph arrow at `:136`; related-card link lacks explicit focus state. **P:** large hero/gallery images. |
| Destinations index (`app/destinations/page.tsx`) | **V:** hardcoded hex palettes at `:27-43,55,65-70,127`; H1 repeated as H2. **A/N:** generic intro; "Masai Mara" in live H3 while copy varies. **P:** many `w=3840` images incl. flagged names. |
| Destination detail (`app/destinations/[slug]/page.tsx`, `components/DestinationDetailClient.tsx`) | **A/H:** long descriptive and FAQ text. **N:** Mara spelling split. **V:** FAQ accordion/cards differ. **A11y:** FAQ toggle at `:63` and related card at `:62` lack visible focus classes. |
| Services (`app/services/page.tsx`, `components/services/ServicesPageClient.tsx`, `lib/service-hub-i18n.ts`) | **N:** "Travel services" vs "Experiences"/"Excursions". **V:** hardcoded hex at `ServicesPageClient.tsx:37-52`. **A:** generic "services that complete your journey". **C:** service cards + contact/WhatsApp; 7 live WhatsApp links. **P:** hotlinked eTA logo at `:77`. |
| Build your safari (`app/build-your-safari/page.tsx`, `components/safari-builder/*`) | **Scope correction:** code has **5 steps**, not 6 — `TripDetailsStep`, `TravellersStep`, `InterestsStep`, `DestinationsStep`, `ResultStep`; labels in `SafariBuilder.tsx:19-25`; orchestration saves via `ResultStep.tsx` `/api/safari-builder`. **V:** `SafariBuilder.tsx:101-112` uses `rounded-[4px]`/kicker; `BuilderProgress.tsx:19-40` heavy numbered circles; `ResultStep.tsx:114-163` mixed radius/accent. **A:** generic planning copy. **A11y:** step nav focus states and result live-region semantics need work. Loading/error/success states already exist around `ResultStep.tsx:79-80,114`. |
| Excursions index (`app/excursions/page.tsx`, `components/excursions/ExcursionsCatalogueClient.tsx`) | **V:** hardcoded hex at `:29,35,40,44,49,61,97,104`. **A:** generic catalogue intro. **C:** card CTAs + global contact. **P:** 17 `w=3840` images. **A11y:** live duplicate WhatsApp widget. |
| Excursion detail (`app/excursions/[slug]/page.tsx`, `components/ExcursionDetailClient.tsx`) | **C/A11y:** local WhatsAppButton at `:80` duplicates the global one. **H:** long descriptive blocks. **V:** panels differ from safari detail. |
| Transfers (`app/transfers/page.tsx`, `components/transfers/*`, `components/HomeTransfersInfiniteStack.tsx`) | **A:** slogan H1 and generic benefit copy. **V:** mixed gallery/safari imagery. **P:** `w=3840` transferred images. **A11y:** route-option card focus states need verification. |
| About (`app/about/page.tsx`, `components/about/*`) | **A:** “Kenyan-Owned, Watamu-Born” plus repeated Watamu/local/no-middlemen claims; mission/vision/values walls; two overlapping "what sets us apart" and "why travel" grids. **V:** mixed backgrounds/radii. **C:** live duplicate WhatsApp widget. |
| Partners (`app/partners/page.tsx`, `components/partners/PartnersPage.tsx`) | **A:** generic pitch at `:21-29`. **H/V:** flat partner section; no clear card pattern. |
| Blog index (`app/blog/page.tsx`, `components/blog/*`) | **V:** article cards differ from other cards. **P:** Supabase image failed live via `_next/image`. **A:** generic excerpt copy. |
| Blog post (`app/blog/[slug]/page.tsx`, `components/BlogContentClient.tsx`) | **I18n/A:** hardcoded English section framing at `:11`; long article wall. **A11y:** semantic headings/captions need verification. |
| Contact (`app/contact/page.tsx`, `components/contact/ContactPageClient.tsx`) | **A:** "we'd love to hear from you" style copy at `:23-31`. **I18n:** hardcoded English at `:30,58,82`. **C:** form + WhatsApp + callback. |
| FAQ (`app/faq/page.tsx`, `components/faq/FaqPageClient.tsx`) | **A/I18n:** generic reassurance at `:154-180`; hardcoded English FAQ content at `:16-133`. **H/A11y:** dense wall; accordion semantics/focus should match destination FAQ. |
| Travel guide (`app/travel-guide/page.tsx`) | **A11y:** live **0 H1**, starts at H2. **A/H:** generic "essential information" framing; long sections. **I18n:** some hardcoded English. |
| Guides index (`app/guides/page.tsx`) | **I18n/A11y/P:** hardcoded English at `:26-40`, glyph arrows at `:40` (4 live); defines `id="main-content"` at `:24`. |
| Guide detail (`app/guides/[slug]/page.tsx`) | **I18n/H:** hardcoded English prose at `:86-157`; long article; defines `id="main-content"` at `:76`. |
| Terms (`app/terms/page.tsx`, `components/TermsPageClient.tsx`) | **I18n/H/A11y:** hardcoded English at `:8-84`; 12 numbered H2s, long line length; needs max-w-3xl prose layout and readable rhythm. |
| Privacy (`app/privacy/page.tsx`, `components/PrivacyPageClient.tsx`) | **I18n/H/A11y:** hardcoded English at `:8-49`; dense text wall. |
| Book / Booking (`app/book/page.tsx`, `app/booking/page.tsx`, `components/BookingPageClient.tsx`, `components/BookingModal.tsx`) | **I18n:** hardcoded English in `BookingPageClient.tsx:16-20`, `BookingModal.tsx:72,109,140,146-147,151-152`. **C:** two public booking routes plus modal plus global widgets. **V:** modal differs from page forms. **A11y:** focus trap and status announcements not evident. **QA:** sitemap still fails on both routes. |
| Auth (`components/AuthModal.tsx`, `app/login`, `app/signup`, `app/auth/login`) | **A11y/I18n:** hardcoded `aria-label` at `AuthModal.tsx:336,433`; no explicit focus trap observed; live login has two H2s and no H1; mixed modal/page login paths and shells. |
| Account / dashboard / admin (`app/account`, `app/dashboard`, `app/auth/dashboard/**`, `components/admin/**`) | **V:** cyan/slate SaaS palette versus public safari palette. **I18n:** widespread hardcoded English. **H:** dense tables/modals. **A11y:** skip target missing (`ClientDashboard.tsx:50`, `AdminShell.tsx:65`); focus/dialog/table responsiveness need standardising. Loading/empty/error states mostly exist. Do not touch `app/auth/dashboard/*` source during this redesign. |
| Shared overlays (`HeroBookingModal`, `BookingModal`, `CallbackRequest`, `InquiryStatusDisplay`, `CompactSafariCard`) | **I18n:** hardcoded English at `HeroBookingModal.tsx:146-148,157,164,167-169,194-198,200-201`; `CallbackRequest.tsx:53`; `InquiryStatusDisplay.tsx:100,109`; `CompactSafariCard.tsx:13`; `ResultStep.tsx:114,130`. **C/A11y:** overlapping CTAs and z-index stacks (`z-[100]`, `z-[200]`, `z-[10000]`). |

### 4.3 Copy claims and naming decisions

- State “based in Watamu” once per page. Live home already says it in the H2 plus repeated section copy; About repeats “Kenyan-owned / Born in Watamu / local expertise / no middlemen”.
- Do not invent TRA licence number, years operating, review counts, response times or group sizes. Use `TODO(owner)` markers and list them in `docs/redesign-summary.md` at the end.
- Masai/Maasai cannot be fixed safely by blind replacement: some occurrences are slugs/IDs (`masai-mara`, `maasai-mara`) and changing them can alter URLs/behaviour. Need owner decision (Q4).
- Any new or changed user-facing copy must add keys in all 8 locales in `lib/i18n.ts`. Existing hardcoded English in FAQ/Terms/Privacy/guides is a large separate body of work; the plan below proposes handling it within the relevant phases, not silently leaving it.

---

## 5. Adjusted phase plan

The owner’s phase order is retained. Adjustments reflect the findings above. Every phase keeps the hard rules: presentation-only changes, no API/DB/auth/booking/PDF/middleware/env/routing/form-validation/i18n-lookup changes, no `*.ps1`, no heavy deps, one commit, and typecheck/lint/build compared with the Phase 0 baseline.

### Phase 1 — Foundation — commit `phase 1: design system`

- Promote `#F97316` to `primary`, `#EA580C` to `primary-hover`; define `ink`, `muted`, `surface`, `card`, `line`, `radius`, focus ring; map in `tailwind.config.ts`.
- Consolidate duplicate `:root` blocks in `app/globals.css`; remove teal/green/emerald/amber accents from public presentation (keep semantic destructive/Google-logo colours only where they are not brand accents). WhatsApp styling becomes neutral; the WhatsApp link behaviour stays.
- Choose Poppins (headings) + Inter (body); remove Caveat webfont if unused after replacement.
- Add `Container`, `Section`, `SectionHeader`, `Button`, `Card`/`SafariCard` primitives. No eyebrow prop, no decorative numbering. Use existing `lucide-react`; add `flag-icons` only in Phase 2.
- Add sensible `sizes`; fix `logo-horizontal.png` intrinsic width/height and `w=3840` requests; `priority` only on the eventual hero LCP image.
- Self-host TRA/eTA logos if owner confirms licence (Q5); otherwise replace with text links — no behaviour change to external destinations.
- Verify against baseline; commit.

### Phase 2 — Navbar and language switcher — commit `phase 2: navbar + language switcher`

- Add `flag-icons`; create `components/LanguageSwitcher.tsx` reusing `useLanguage().setLocale` and `localizedPath()` exactly as documented in §3.5.
- Remove the root `LanguageFloatingSelector` mount (`app/layout.tsx:62`) but keep the file until Phase 9.
- Full keyboard support: `aria-haspopup`, `aria-expanded`, `role=listbox/option`, arrows, Enter, Escape, outside click, hover bridge, mobile placement.
- Navbar: transparent over hero → solid on scroll using existing state; white logo over hero, colour logo after scroll; desktop phone utility link; one primary “Plan My Safari”; consistent nav labels.
- Masai/Maasai fixing is **conditional** on Q4: copy-only unless owner approves slug/ID changes. Do not change URLs in this phase.

### Phase 3 — Hero slideshow — commit `phase 3: hero slideshow`

- **Blocked until Q1/Q2 are answered and hero-1..hero-4 exist.** If files are missing at implementation time, implement graceful gradient fallback and report exactly which files are missing; do not create placeholder assets.
- Delete hero video component usage, poster, video state/effects, unused `cinematic.overlay.*` keys and (with owner approval already in brief) the two MP4 files. Keep `lib/pdf-stamp.ts` untouched.
- Build `HeroSlideshow`: CSS crossfade 6s/1.2s, scale 1→1.05, reduced-motion static first image, pause on hover/hidden tab, dot buttons with aria-labels, `next/image` priority/fill/`sizes="100vw"`/quality ~75 for first image, dark bottom gradient, i18n alt text.
- Hero content: one H1, one sentence, primary “Plan My Safari” + neutral `secondaryOnImage` WhatsApp only, then the unchanged search bar. Rename “Book Now →” to i18n “Plan this trip”; remove eyebrow, destination strip and third CTA.

### Phase 4 — Home — commit `phase 4: home page`

- Rebuild sections in the requested order with shared primitives and `py-20 md:py-28` / `max-w-7xl px-4 sm:px-6 lg:px-8`.
- Merge “Born in Watamu” and “Why travel with Bahari Asili” into four factual points; drop the eight-languages and duplicate direct-communication items; use `TODO(owner)` for facts.
- Keep one WhatsApp floating button and remove the floating “Contact us”; list the exact removals in the phase report for approval.

### Phase 5 — Listings and details — commit `phase 5: listings and detail pages`

- Restyle `/tours`, `/safaris/[slug]`, `/destinations` (+ detail), `/services`, `/excursions` (+ detail), `/transfers`.
- Fix observed H1 defects: `/tours` two → one, safari detail zero → one. Keep filters/sorting and BookingModal/enquiry triggers unchanged.
- Shared breadcrumb, hero image header, summary row, day-by-day timeline/accordion, two-column inclusions/exclusions, sticky desktop enquiry card, bottom CTA.
- Do not replace flagged cartoon-named images in this phase; only record them for the owner.

### Phase 6 — Build your safari — commit `phase 6: build your safari`

- Restyle the **5** actual steps unless the owner confirms a missing sixth step (Q3). Do not add/remove state, validation, API calls or save flow.
- Shared step header/progress, orange selected border + check icon, secondary Back / primary Next, clear validation messages, clean summary.

### Phase 7 — Content and trust pages — commit `phase 7: content pages`

- About, Partners, Blog (+ post), Contact, FAQ, Travel Guide, Guides (+ post), Terms, Privacy.
- Fix travel-guide 0 H1; contact/FAQ/legal/guide hardcoded English needs new keys in all 8 locales before copy changes. If the owner wants presentation-only without expanding i18n scope for long legal/article bodies, stop and ask (Q11).
- FAQ accordion keyboard accessible; blog card grid; legal prose `max-w-3xl`; trust strip uses `TODO(owner)` only.

### Phase 8 — Footer, modals, account — commit `phase 8: footer, modals, account`

- Footer: one brand column + Explore/Company/Support + contact; fix “Travel With Us” safari mix; fix “Booking Information” target (Q6); visibly clickable callback control; address once; self-hosted official logos with disclaimer; legal row.
- Restyle AuthModal, BookingModal, HeroBookingModal, account pages, inputs, focus rings, error/success states. No logic changes. Do not modify `app/auth/dashboard/*` source per the hard rule; if those pages need styling, ask the owner to confirm an exception (Q12).

### Phase 9 — QA and clean-up — commit `phase 9: qa cleanup`

- Re-run typecheck/lint/build and require the exact Phase 0 baseline.
- Grep for hero video refs, non-token accent classes, glyph arrows, eyebrow/numbering, hardcoded English in changed components; verify all new keys exist in 8 locales.
- Test language switching on 3 pages across reload/navigation; test booking modal, safari-builder save flow, auth modal, contact form with no real submissions.
- Exact responsive sweep at 360/390/768/1024/1440 px, keyboard-only pass, reduced-motion pass.
- Lighthouse (or build bundle fallback) for home + one safari page.
- Delete `LanguageFloatingSelector.tsx` only if unused.
- Write `docs/redesign-summary.md` with tokens, component usage guide, `TODO(owner)` list and flagged images.

---

## 6. Questions for the owner

1. **Q1 — Hero images:** Please upload/confirm `public/images/hero/hero-1.jpg` through `hero-4.jpg`. They are not present in the repository. Should Phase 3 use the existing `hero-diani.jpg`/`image.png` as an interim fallback, or wait for the new files?
2. **Q2 — Hero deletion:** Confirm deletion of `public/videos/hero-drone-desktop.mp4`, `public/videos/hero-drone-mobile.mp4`, `public/images/hero/video-poster.jpg`, and unused `video-poster.png` plus `CinematicHeroVideo.tsx`/video-config keys once the slideshow is live.
3. **Q3 — Safari builder steps:** The brief says 6 steps; code/live flow has 5. Is a sixth step missing, or should all copy/progress UI use the existing 5 steps?
4. **Q4 — Masai/Maasai:** Which spelling is canonical? Are slugs/IDs such as `masai-mara` and `maasai-mara` allowed to change? Changing them would affect URLs/behaviour and is outside “presentation only”.
5. **Q5 — TRA/eTA logos:** Do we have permission to copy/host these government logos in `public/`, or should they become plain text links to the official sites?
6. **Q6 — Footer link:** What should “Booking Information” point to if not `/contact` — `/book`, `/booking`, or another page?
7. **Q7 — WhatsApp/floating widgets:** Confirm the final state: one bottom-right WhatsApp button only; remove floating “Contact us”; keep phone in navbar/footer; remove the duplicate WhatsApp mounts in `PageShell.tsx` and `ExcursionDetailClient.tsx`. Keep cookie banner and language switcher behaviour unchanged.
8. **Q8 — Facts for trust strips:** Please supply TRA licence number, years operating, verified review count/source, typical response time and group-size policy. Until supplied these will be `TODO(owner)` placeholders, never invented.
9. **Q9 — TypeScript baseline:** The brief says known errors exist in `app/auth/dashboard/*` and `lib/locale-content.ts`, but this branch reports 0 with `tsc --noEmit --incremental false`. Should we use the measured 0-error baseline?
10. **Q10 — Primary orange:** Confirm `#F97316` (hover `#EA580C`) is the single primary orange to promote from `--brand-secondary`, replacing teal `#0F5560` as the primary in public UI.
11. **Q11 — Long hardcoded copy:** FAQ, Terms, Privacy, guides and several modals contain substantial hardcoded English. To restyle copy in all 8 locales we must add many new translation keys. Confirm this is in scope, or confirm that those bodies may remain English while layout is restyled.
12. **Q12 — Admin/dashboard styling:** The admin area uses a separate cyan/slate palette and the hard rule forbids touching `app/auth/dashboard/*`. Should admin pages be out of scope for this redesign, or do you want an explicit exception to restyle them?
13. **Q13 — Flagged imagery:** Confirm whether `safari-simba-timon.jpg`, `safari-zazu.jpg`, `safari-mufasa.jpg`, `safari-nala-taita.jpg`, `safari-rafiki.jpg` and `safari-sarabi.jpg` are original/licensed. They will be flagged, not deleted, in this work.
14. **Q14 — Content sign-off:** `npm run check:content` is still `0/62` owner-verified. Can you verify the catalogue copy during/after Phase 5, or should all factual changes stay as `TODO(owner)`?

---

**STOP.** Phase 0 is complete. No Phase 1 work has started; awaiting the owner’s `go` and answers to the blocking questions above.
