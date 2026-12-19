-- Bahari Asili Safaris — Accommodation (lodge) layer
-- ---------------------------------------------------------------------------
-- Adds a reusable accommodation catalogue on top of the existing production
-- Supabase project. Nothing here creates a new database, bucket or project:
-- photographs live in the already-existing public 'bahari-media' bucket
-- (created automatically by app/api/admin/media/route.ts) under a 'lodges'
-- prefix category, and this migration only extends the cms_media category
-- check to allow that category.
--
-- Design decisions worth noting:
--   * safari_id / safari_slug intentionally mirror the existing programme
--     model: safari_programs is keyed by (slug, locale) and the static
--     catalogue uses the same ids. A uuid FK cannot reference both, so the
--     join is kept as (safari_slug, safari_locale) + indexes, matching how
--     app/api/programs already merges static and CMS programmes.
--   * Image rights metadata lives on accommodation_images (source page,
--     licence, photographer, verification status). The public may only read
--     images whose verification_status = 'verified'.
--   * Public reads are restricted to active accommodation and verified
--     images. All writes go through the service-role admin API
--     (lib/admin-api.ts requireAdmin), never the anon key.
--   * room_type is a nullable column (not a child table) until verified room
--     data exists; meal_plan/facilities are jsonb arrays of strings so no
--     invented taxonomy is forced.
-- ---------------------------------------------------------------------------

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. accommodations
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS accommodations (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              text NOT NULL UNIQUE,
  name              text NOT NULL,
  category          text NOT NULL DEFAULT 'standard'
                      CHECK (category IN ('standard', 'comfort', 'superior', 'luxury')),
  description       text,
  short_description text,
  official_website  text,
  address           text,
  latitude          double precision,
  longitude         double precision,
  destination       text,
  park              text,
  room_types        jsonb NOT NULL DEFAULT '[]'::jsonb,
  meal_plan         jsonb NOT NULL DEFAULT '[]'::jsonb,
  facilities        jsonb NOT NULL DEFAULT '[]'::jsonb,
  featured_image_id uuid,
  is_active         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_accommodations_active_category
  ON accommodations (is_active, category);
CREATE INDEX IF NOT EXISTS idx_accommodations_destination
  ON accommodations (destination);

-- ---------------------------------------------------------------------------
-- 2. accommodation_images
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS accommodation_images (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  accommodation_id    uuid NOT NULL REFERENCES accommodations(id) ON DELETE CASCADE,
  category            text NOT NULL DEFAULT 'exterior'
                        CHECK (category IN ('exterior', 'interior', 'views')),
  storage_path        text NOT NULL,
  public_url          text NOT NULL,
  alt_text            text,
  caption             text,
  credit              text,
  source_url          text,
  source_page_url     text,
  licence_name        text,
  licence_url         text,
  photographer        text,
  verification_status text NOT NULL DEFAULT 'permission_required'
                        CHECK (verification_status IN
                          ('verified', 'permission_required', 'rejected', 'generic_destination')),
  width               integer,
  height              integer,
  is_featured         boolean NOT NULL DEFAULT false,
  sort_order          integer NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_accommodation_images_accommodation
  ON accommodation_images (accommodation_id, category, sort_order);
CREATE INDEX IF NOT EXISTS idx_accommodation_images_verification
  ON accommodation_images (verification_status);

-- One featured image per accommodation.
CREATE UNIQUE INDEX IF NOT EXISTS uq_accommodation_images_featured
  ON accommodation_images (accommodation_id)
  WHERE is_featured;

-- Keep accommodations.featured_image_id coherent with the image row.
ALTER TABLE accommodations
  ADD CONSTRAINT fk_accommodations_featured_image
  FOREIGN KEY (featured_image_id)
  REFERENCES accommodation_images(id)
  ON DELETE SET NULL;

-- ---------------------------------------------------------------------------
-- 3. safari_accommodations (many-to-many with a commercial role)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS safari_accommodations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  safari_slug     text NOT NULL,
  safari_locale   text NOT NULL DEFAULT 'en'
                    CHECK (safari_locale IN ('en', 'it', 'fr', 'es', 'de', 'ar', 'zh', 'sw')),
  accommodation_id uuid NOT NULL REFERENCES accommodations(id) ON DELETE CASCADE,
  role            text NOT NULL DEFAULT 'included'
                    CHECK (role IN ('included', 'alternative', 'premium_upgrade')),
  room_type       text,
  notes           text,
  sort_order      integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (safari_slug, safari_locale, accommodation_id, role)
);

CREATE INDEX IF NOT EXISTS idx_safari_accommodations_slug
  ON safari_accommodations (safari_slug, safari_locale, sort_order);
CREATE INDEX IF NOT EXISTS idx_safari_accommodations_accommodation
  ON safari_accommodations (accommodation_id);

-- ---------------------------------------------------------------------------
-- 4. updated_at triggers (same helper pattern as cms_media)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION accommodation_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_accommodations_updated_at ON accommodations;
CREATE TRIGGER trg_accommodations_updated_at
BEFORE UPDATE ON accommodations
FOR EACH ROW EXECUTE FUNCTION accommodation_touch_updated_at();

DROP TRIGGER IF EXISTS trg_accommodation_images_updated_at ON accommodation_images;
CREATE TRIGGER trg_accommodation_images_updated_at
BEFORE UPDATE ON accommodation_images
FOR EACH ROW EXECUTE FUNCTION accommodation_touch_updated_at();

DROP TRIGGER IF EXISTS trg_safari_accommodations_updated_at ON safari_accommodations;
CREATE TRIGGER trg_safari_accommodations_updated_at
BEFORE UPDATE ON safari_accommodations
FOR EACH ROW EXECUTE FUNCTION accommodation_touch_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Row Level Security
--    Public: read active accommodation + verified images only.
--    Admin:  the service-role API bypasses RLS; no anon writes at all.
-- ---------------------------------------------------------------------------
ALTER TABLE accommodations ENABLE ROW LEVEL SECURITY;
ALTER TABLE accommodation_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE safari_accommodations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "accommodations_public_read" ON accommodations;
CREATE POLICY "accommodations_public_read" ON accommodations
  FOR SELECT TO anon, authenticated
  USING (is_active);

DROP POLICY IF EXISTS "accommodation_images_public_read" ON accommodation_images;
CREATE POLICY "accommodation_images_public_read" ON accommodation_images
  FOR SELECT TO anon, authenticated
  USING (
    verification_status = 'verified'
    AND EXISTS (
      SELECT 1 FROM accommodations a
      WHERE a.id = accommodation_images.accommodation_id
        AND a.is_active
    )
  );

DROP POLICY IF EXISTS "safari_accommodations_public_read" ON safari_accommodations;
CREATE POLICY "safari_accommodations_public_read" ON safari_accommodations
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM accommodations a
      WHERE a.id = safari_accommodations.accommodation_id
        AND a.is_active
    )
  );

-- ---------------------------------------------------------------------------
-- 6. Allow lodge photographs in the existing media library category check
--    (the 'bahari-media' bucket already exists; this only widens the enum).
-- ---------------------------------------------------------------------------
ALTER TABLE cms_media DROP CONSTRAINT IF EXISTS cms_media_category_check;
ALTER TABLE cms_media ADD CONSTRAINT cms_media_category_check
  CHECK (category IN ('safaris','excursions','safari_blu','blog','gallery','general','lodges'));

COMMIT;
