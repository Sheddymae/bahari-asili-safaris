/*
# Reservation, supplier and payment architecture

Extends the existing booking stack. Nothing is dropped or renamed; every
statement is additive and guarded so the migration is safe to re-run and safe
against a database where part of it has already been applied.

## What this adds

1. `bookings.booking_status` — the rich 12-state reservation lifecycle, plus
   quotation/deposit/supplier-confirmation/travel-end/cancellation columns and
   a `service_details` jsonb bag for per-service requested fields.
2. A two-way trigger that keeps `booking_status` and the legacy
   `reservation_status` (`pending|confirmed|cancelled|completed`) consistent,
   so existing admin routes and dashboard filters keep working unchanged.
3. `suppliers` + `supplier_services` — external partner records and their
   wholesale catalogue.
4. `reservation_items` — one row per service on a booking, holding supplier
   cost and customer selling price side by side. Enables multi-service and
   multi-supplier reservations.
5. `supplier_confirmations` — append-only confirmation/decline log.
6. `booking_status_history` — append-only lifecycle audit.
7. `payment_events` — webhook/idempotency ledger, `unique(provider, event_id)`.
8. `notification_log` — every email/WhatsApp notification attempt.
9. `payments` provider/idempotency/refund columns.
10. `get_reservation_overview()` for the admin overview cards.

## Security

Every new table has RLS enabled and all client grants revoked. Only the
service-role key (server-side admin API routes and payment webhooks) can read
or write them. Customer access is mediated by
`GET /api/reservations/[ref]`, which redacts supplier cost and internal notes.
*/

-- ---------------------------------------------------------------------------
-- 0. Shared updated_at trigger
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. bookings: rich lifecycle + reservation metadata
-- ---------------------------------------------------------------------------

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS booking_status text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS quotation_ref text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS deposit_required boolean NOT NULL DEFAULT false;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS deposit_amount numeric(12,2);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS payment_deadline date;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS supplier_confirmation_required boolean NOT NULL DEFAULT false;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS travel_end_date date;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS service_details jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS cancellation_reason text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS refund_status text;

-- Coarse -> rich mapping used both for backfill and for the sync trigger.
CREATE OR REPLACE FUNCTION public.booking_status_from_legacy(p_status text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE lower(coalesce(p_status, ''))
    WHEN 'confirmed' THEN 'confirmed'
    WHEN 'completed' THEN 'completed'
    WHEN 'cancelled' THEN 'cancelled'
    WHEN 'refunded'  THEN 'refunded'
    ELSE 'new_enquiry'
  END;
$$;

-- Rich -> coarse mapping. Everything before `confirmed` is still "pending"
-- for the legacy dashboard.
CREATE OR REPLACE FUNCTION public.legacy_status_from_booking_status(p_status text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE lower(coalesce(p_status, ''))
    WHEN 'confirmed'  THEN 'confirmed'
    WHEN 'completed'  THEN 'completed'
    WHEN 'cancelled'  THEN 'cancelled'
    WHEN 'refund_pending' THEN 'cancelled'
    WHEN 'refunded'   THEN 'cancelled'
    ELSE 'pending'
  END;
$$;

UPDATE public.bookings
SET booking_status = public.booking_status_from_legacy(reservation_status)
WHERE booking_status IS NULL
   OR booking_status NOT IN (
     'new_enquiry','quotation_pending','quotation_sent','awaiting_customer',
     'awaiting_payment','partially_paid','supplier_confirmation_pending',
     'confirmed','completed','cancelled','refund_pending','refunded'
   );

ALTER TABLE public.bookings ALTER COLUMN booking_status SET DEFAULT 'new_enquiry';

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public' AND table_name = 'bookings'
      AND constraint_name = 'bookings_booking_status_check'
  ) THEN
    ALTER TABLE public.bookings ADD CONSTRAINT bookings_booking_status_check
      CHECK (booking_status IN (
        'new_enquiry','quotation_pending','quotation_sent','awaiting_customer',
        'awaiting_payment','partially_paid','supplier_confirmation_pending',
        'confirmed','completed','cancelled','refund_pending','refunded'
      ));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.sync_booking_status()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.booking_status IS NULL THEN
      NEW.booking_status := public.booking_status_from_legacy(NEW.reservation_status);
    END IF;
    NEW.reservation_status := public.legacy_status_from_booking_status(NEW.booking_status);
    RETURN NEW;
  END IF;

  IF NEW.booking_status IS DISTINCT FROM OLD.booking_status THEN
    -- The rich status is authoritative: mirror it down for legacy readers.
    NEW.reservation_status := public.legacy_status_from_booking_status(NEW.booking_status);
  ELSIF NEW.reservation_status IS DISTINCT FROM OLD.reservation_status THEN
    -- Legacy route (approve / reject / complete) moved only the coarse status.
    NEW.booking_status := public.booking_status_from_legacy(NEW.reservation_status);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_sync_status ON public.bookings;
CREATE TRIGGER bookings_sync_status
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_booking_status();

CREATE INDEX IF NOT EXISTS bookings_booking_status_idx
  ON public.bookings (booking_status);
CREATE INDEX IF NOT EXISTS bookings_arrival_date_idx
  ON public.bookings (arrival_date);

-- ---------------------------------------------------------------------------
-- 2. suppliers
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.suppliers (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('hotel','lodge','camp','transfer','excursion','safari_operator','airline','other')),
  contact_name text,
  email text,
  phone text,
  whatsapp text,
  website text,
  address text,
  country text,
  default_currency text NOT NULL DEFAULT 'USD'
    CHECK (default_currency IN ('USD','KES','EUR','GBP')),
  payment_terms text,
  availability_notes text,
  internal_notes text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS suppliers_name_key
  ON public.suppliers (lower(name));

DROP TRIGGER IF EXISTS suppliers_touch_updated_at ON public.suppliers;
CREATE TRIGGER suppliers_touch_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.suppliers FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. supplier_services
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.supplier_services (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  supplier_id bigint NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  name text NOT NULL,
  service_type text NOT NULL DEFAULT 'other'
    CHECK (service_type IN ('safari','excursion','transfer','hotel','package','other')),
  unit text NOT NULL DEFAULT 'per_person'
    CHECK (unit IN ('per_person','per_night','per_vehicle','per_trip','per_group','per_day')),
  wholesale_price numeric(12,2)
    CHECK (wholesale_price IS NULL OR wholesale_price >= 0),
  currency text NOT NULL DEFAULT 'USD'
    CHECK (currency IN ('USD','KES','EUR','GBP')),
  availability_notes text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS supplier_services_supplier_idx
  ON public.supplier_services (supplier_id);

DROP TRIGGER IF EXISTS supplier_services_touch_updated_at ON public.supplier_services;
CREATE TRIGGER supplier_services_touch_updated_at
  BEFORE UPDATE ON public.supplier_services
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.supplier_services ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.supplier_services FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. reservation_items
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.reservation_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  service_type text NOT NULL DEFAULT 'other'
    CHECK (service_type IN ('safari','excursion','transfer','hotel','package','other')),
  title text NOT NULL,
  description text,
  supplier_id bigint REFERENCES public.suppliers(id) ON DELETE SET NULL,
  supplier_service_id bigint REFERENCES public.supplier_services(id) ON DELETE SET NULL,
  -- Internal only. Never selected by a customer-facing query.
  supplier_cost numeric(12,2)
    CHECK (supplier_cost IS NULL OR supplier_cost >= 0),
  supplier_currency text
    CHECK (supplier_currency IS NULL OR supplier_currency IN ('USD','KES','EUR','GBP')),
  quantity numeric(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  currency text NOT NULL DEFAULT 'USD'
    CHECK (currency IN ('USD','KES','EUR','GBP')),
  total_price numeric(12,2) GENERATED ALWAYS AS (round(quantity * unit_price, 2)) STORED,
  start_date date,
  end_date date,
  supplier_confirmation_status text NOT NULL DEFAULT 'not_required'
    CHECK (supplier_confirmation_status IN ('not_required','pending','confirmed','declined')),
  supplier_booking_ref text,
  sort_order integer NOT NULL DEFAULT 0,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reservation_items_dates_check
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS reservation_items_booking_idx
  ON public.reservation_items (booking_id);
CREATE INDEX IF NOT EXISTS reservation_items_supplier_idx
  ON public.reservation_items (supplier_id);
CREATE INDEX IF NOT EXISTS reservation_items_confirmation_idx
  ON public.reservation_items (booking_id, supplier_confirmation_status);

DROP TRIGGER IF EXISTS reservation_items_touch_updated_at ON public.reservation_items;
CREATE TRIGGER reservation_items_touch_updated_at
  BEFORE UPDATE ON public.reservation_items
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.reservation_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.reservation_items FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. supplier_confirmations
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.supplier_confirmations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  reservation_item_id bigint REFERENCES public.reservation_items(id) ON DELETE CASCADE,
  supplier_id bigint REFERENCES public.suppliers(id) ON DELETE SET NULL,
  status text NOT NULL
    CHECK (status IN ('pending','confirmed','declined','cancelled')),
  supplier_booking_ref text,
  confirmed_at timestamptz,
  confirmed_by text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS supplier_confirmations_booking_idx
  ON public.supplier_confirmations (booking_id);

ALTER TABLE public.supplier_confirmations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.supplier_confirmations FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. booking_status_history
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.booking_status_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  reason text,
  changed_by text,
  changed_by_role text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS booking_status_history_booking_idx
  ON public.booking_status_history (booking_id, created_at DESC);

ALTER TABLE public.booking_status_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.booking_status_history FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. payments: provider / idempotency / refunds
-- ---------------------------------------------------------------------------

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS provider_reference text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS idempotency_key text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS direction text NOT NULL DEFAULT 'payment';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS parent_payment_id bigint REFERENCES public.payments(id) ON DELETE SET NULL;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS verified_at timestamptz;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public' AND table_name = 'payments'
      AND constraint_name = 'payments_direction_check'
  ) THEN
    ALTER TABLE public.payments ADD CONSTRAINT payments_direction_check
      CHECK (direction IN ('payment','refund'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS payments_idempotency_key_key
  ON public.payments (idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS payments_booking_idx
  ON public.payments (booking_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payments_provider_reference_idx
  ON public.payments (provider, provider_reference);

-- ---------------------------------------------------------------------------
-- 8. payment_events (webhook idempotency ledger)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.payment_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text,
  booking_ref text,
  payment_id bigint REFERENCES public.payments(id) ON DELETE SET NULL,
  amount numeric(12,2),
  currency text,
  signature_valid boolean NOT NULL DEFAULT false,
  processed boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.payment_events FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 9. notification_log
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.notification_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint REFERENCES public.bookings(id) ON DELETE SET NULL,
  channel text NOT NULL CHECK (channel IN ('email','whatsapp')),
  template text NOT NULL,
  recipient text,
  subject text,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued','sent','failed','skipped')),
  provider_message_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notification_log_booking_idx
  ON public.notification_log (booking_id, created_at DESC);

ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.notification_log FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 10. Admin overview aggregate
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_reservation_overview()
RETURNS jsonb
LANGUAGE sql
STABLE
AS $$
  SELECT jsonb_build_object(
    'new_enquiries', (
      SELECT count(*) FROM public.bookings
      WHERE is_deleted IS NOT TRUE AND booking_status = 'new_enquiry'
    ),
    'pending_quotations', (
      SELECT count(*) FROM public.bookings
      WHERE is_deleted IS NOT TRUE
        AND booking_status IN ('quotation_pending','quotation_sent','awaiting_customer')
    ),
    'awaiting_payment', (
      SELECT count(*) FROM public.bookings
      WHERE is_deleted IS NOT TRUE
        AND booking_status IN ('awaiting_payment','partially_paid')
    ),
    'supplier_pending', (
      SELECT count(*) FROM public.bookings
      WHERE is_deleted IS NOT TRUE
        AND booking_status = 'supplier_confirmation_pending'
    ),
    'confirmed', (
      SELECT count(*) FROM public.bookings
      WHERE is_deleted IS NOT TRUE AND booking_status = 'confirmed'
    ),
    'upcoming_departures', (
      SELECT count(*) FROM public.bookings
      WHERE is_deleted IS NOT TRUE
        AND booking_status IN ('confirmed','supplier_confirmation_pending','partially_paid','awaiting_payment')
        AND arrival_date BETWEEN current_date AND current_date + 30
    ),
    'outstanding_balance', (
      SELECT coalesce(sum(greatest(coalesce(balance_due, 0), 0)), 0)
      FROM public.bookings
      WHERE is_deleted IS NOT TRUE
        AND booking_status NOT IN ('cancelled','refunded')
    ),
    'payments_received', (
      SELECT coalesce(sum(amount), 0) FROM public.payments
      WHERE status = 'received' AND direction = 'payment'
    ),
    'refunds', (
      SELECT coalesce(sum(amount), 0) FROM public.payments
      WHERE status = 'received' AND direction = 'refund'
    ),
    'revenue_confirmed', (
      SELECT coalesce(sum(coalesce(total_price, total_amount, 0)), 0)
      FROM public.bookings
      WHERE is_deleted IS NOT TRUE
        AND booking_status IN ('confirmed','completed')
    )
  );
$$;

REVOKE ALL ON FUNCTION public.get_reservation_overview() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_reservation_overview() TO service_role;
