# Booking & Reservation System — Audit, Plan, Architecture

_Status: implemented on `main` (not pushed, not deployed)._
_Date: 2026-12-10_

## 1. Audit findings (what already exists)

The repository already ships a working booking stack. Nothing below was
replaced; every item is either reused as-is or extended in place.

| Area | Existing implementation | Verdict |
|---|---|---|
| Customer booking form | `components/BookingModal.tsx` (3 steps: travellers → safari/date → contact), `BookingOverlay.tsx`, `HeroBookingModal.tsx` | **Extend** — new unified 5-step flow at `/booking`, modal kept for quick enquiries |
| Booking API | `app/api/booking/route.ts` (1152 lines): validates, rate-limits, infers `booking_type`, inserts `bookings`, generates invoice + voucher, emails customer/owner, creates client document. **Pricing is deliberately forced to 0** — the admin quotation is authoritative | **Reuse untouched** |
| Reservation master | `bookings` table (`booking_ref`, guests, dates, `reservation_status`, `payment_status`, cost breakdown columns, currency, locale, recycle bin) | **Extend** — add rich lifecycle + quotation/deposit/supplier flags |
| Payments | `payments` table (`receipt_number`, amount, currency, method, reference, status, `recorded_by`) + `record_payment` action in the admin reservation route | **Extend** — add provider/reference/idempotency/refund columns |
| Quotations | `safari_trip_requests` table + `/api/admin/quotations[/id]` + `lib/quotation-pricing.ts`, `lib/quotation-generator.ts`, `lib/quotation-email.ts` | **Reuse** — quotations remain a separate artefact, now linkable to a reservation |
| Reservation admin API | `app/api/admin/reservations/route.ts` (list/stats) and `[id]/route.ts` (approve, reject, complete, generate docs, record payment, update, recycle bin) | **Reuse** — new actions live in dedicated sub-routes |
| Admin UI | `/auth/dashboard/bookings` single-file workspace; `AdminShell` nav; `useAdminData` hook | **Extend** — new Reservations + Suppliers sections, old Bookings page untouched |
| Documents | `documents` storage bucket (public read), `client_documents` table, `lib/invoice-generator.ts`, `voucher-generator.ts`, `payment-receipt-generator.ts`, `quotation-generator.ts`, `pdf-stamp.ts` | **Reuse** — PDF stamping/rotation/coordinates not touched |
| Email | `lib/email.ts` (Resend), `lib/email-templates.ts`, `lib/quotation-email.ts`, `email_logs` table | **Reuse** — wrapped by a new notification logger |
| Auth | `lib/admin-auth.ts` (signed cookie), `lib/admin-api.ts` (`getAdminSession`), `middleware.ts` (gates `/api/admin/*`, `/auth/dashboard`), Supabase Auth for customers | **Reuse** |
| RLS | `20261117120000_security_hardening.sql` — anon INSERT-only on `bookings`, no client SELECT/UPDATE, service-role for admin, private document storage policy | **Reuse pattern** for every new table |

Gaps closed by this work: no supplier records, no per-service line items,
no multi-supplier bookings, no supplier-confirmation gate before
`confirmed`, no payment-provider abstraction, no webhook idempotency, no
status history, no notification log, no unified dynamic booking form.

## 2. Data model added

New tables (all `service_role` only, RLS enabled, client grants revoked):

- `suppliers` — name, category, contacts, currency, payment terms, availability notes, internal notes.
- `supplier_services` — a supplier's catalogue with wholesale price, unit, currency.
- `reservation_items` — one row per service on a booking. Holds **supplier cost and customer selling price side by side**, quantity, dates, and `supplier_confirmation_status`. Supports multi-service and multi-supplier bookings.
- `supplier_confirmations` — append-only confirmation/decline log with supplier booking reference and who recorded it.
- `booking_status_history` — append-only lifecycle transitions.
- `payment_events` — webhook ledger, `unique (provider, event_id)` for idempotency.
- `notification_log` — every email/WhatsApp notification attempt with status.

`bookings` gains: `booking_status` (12 states), `quotation_ref`,
`deposit_required`, `deposit_amount`, `payment_deadline`,
`supplier_confirmation_required`, `travel_end_date`, `service_details`
(jsonb), `cancellation_reason`, `cancelled_at`, `refund_status`.

`payments` gains: `provider`, `provider_reference`, `idempotency_key`,
`direction` (payment/refund), `parent_payment_id`, `verified_at`.

**Two-column status rule.** `reservation_status` is the legacy coarse
state (`pending/confirmed/cancelled/completed`) that every existing route
and dashboard filter reads. `booking_status` is the rich lifecycle. A
`BEFORE INSERT OR UPDATE` trigger keeps them consistent in both
directions, so old code cannot desynchronise the new field and vice versa.

## 3. Lifecycle rules

```
new_enquiry → quotation_pending → quotation_sent → awaiting_customer
            → awaiting_payment → partially_paid
            → supplier_confirmation_pending → confirmed → completed
cancelled / refund_pending / refunded branch off from any active state
```

- Payment never sets `confirmed`. It moves the reservation to
  `supplier_confirmation_pending`.
- `confirmed` is only reachable when every item with
  `supplier_confirmation_status = 'pending'` is `confirmed`, and the
  booking is settled or on an agreed balance.
- All transitions validated server-side in `lib/reservation-status.ts`
  and again in `POST /api/admin/reservations/[id]/status`.

## 4. Payment architecture

`lib/payments/providers.ts` defines a provider-agnostic interface
(`initiate`, `verify`, `verifyWebhook`) plus a registry for
Pesapal, Flutterwave, M-Pesa Daraja and PayPal. Each adapter declares the
environment variables it needs and returns
`{ ok: false, error: 'not_configured', missingEnv }` until credentials
exist — **no invented keys, no fake success**.

- `POST /api/payments` — amount is always computed server-side from the
  booking (`deposit_amount` or `balance_due`), never read from the client.
  Creates a `pending` payment row with an idempotency key.
- `POST /api/payments/webhook/[provider]` — raw-body signature check
  (timing-safe), `payment_events` insert with `unique(provider, event_id)`
  for replay protection, then provider-side verification before the
  booking is credited.
- Admin-recorded Cash / Bank / M-Pesa payments keep the existing
  `record_payment` path and audit trail.

## 5. Security

- Every new table: `ENABLE ROW LEVEL SECURITY` + `REVOKE ALL` from
  `anon, authenticated`. Admin routes use the service-role client after
  `getAdminSession()` re-verification.
- Customers can read their own reservation only through
  `GET /api/reservations/[ref]`, which requires either an authenticated
  session that owns the row or the booking reference **plus** the matching
  email address, and returns a redacted payload (no supplier cost, no
  markup, no admin notes, no internal ids).
- Role escalation is impossible: the admin session role comes from the
  signed cookie, never from request input.
- `NEXT_PUBLIC_*` is never used for a secret. Provider secrets are
  server-side only.

## 6. Multilingual

Customer-facing copy for the new flow lives in
`lib/booking-flow-i18n.ts` in all eight locales and is registered in the
translation catalogue list used by `scripts/check-language-fallbacks.mjs`.
Admin screens stay English, matching the rest of the dashboard, which the
i18n audit already excludes.

## 6a. Customer booking flow (`/booking`)

`components/booking/UnifiedBookingFlow.tsx` replaces the old
"open a modal from a page" behaviour with a single five-step request:

1. **Service** — one or more service lines (safari, excursion, transfer,
   hotel/lodge, multi-service package). Each line keeps its own fields;
   transfers also choose a vehicle class.
2. **Travel details** — arrival/end dates, adults, children with ages,
   pickup, accommodation, notes.
3. **Pricing and payment** — USD / KES / EUR / GBP, and quote-first,
   deposit or full payment. The indicative total is computed from the
   published 2027 workbook only; a service with no published price shows
   "price on request" instead of a number. Nothing is charged here.
4. **Your details** — name, email, WhatsApp, nationality (country picker).
5. **Review and send**.

The request is posted to the **existing** `/api/booking` route with the
same payload shape the modal used, so the live site keeps working with or
without the new migration applied. Per-service lines, the payment
preference and the travel extras travel inside `itinerary_snapshot`
(`requested_items`, `requested_payment`, `requested_travel`) and the route
now merges them over the resolved package instead of overwriting them.
`requested_items` is surfaced at the top of the admin "Services &
suppliers" table.

`/booking/complete` is the gateway return page and the customer's own
lookup: reference + email (or an owner session) unlocks a redacted summary
(status, totals, documents) from `GET /api/reservations/[ref]`. A "pay
now" button only appears when a balance exists and calls `POST
/api/payments`; if no gateway has credentials the UI says the team will
send a secure payment link instead of pretending a payment started.

## 7. Not done / owner decisions required

- Real gateway credentials for Pesapal / Flutterwave / M-Pesa / PayPal
  (adapters are wired but return `not_configured`).
- WhatsApp Business API sender (deep links work today; no provider is
  configured, so notifications are logged as `queued`).
- Whether supplier wholesale cost may ever be exported to CSV.
- Quotation authoring stays in the existing `/auth/dashboard/quotations`
  workspace; the reservation detail page links to it. Moving quotation
  creation inside the reservation page was not part of this change.
- No scheduler is configured for pre-travel reminders or quotation-expiry
  chasing: `lib/notifications.ts` exposes the templates and `notification_log`
  records what was sent, but a cron/Netlify scheduled function still has to
  call them.
- The `documents` storage bucket is still public-read (existing emailed links
  depend on it). A signed-URL migration is the follow-up.
- Page `<title>`/`<meta description>` are not localized (pre-existing).
- 22 pre-existing uncatalogued literals and the content-completeness backlog
  (0/62 catalogue items) are untouched.
- The migration in this change has **not** been applied to any database.
