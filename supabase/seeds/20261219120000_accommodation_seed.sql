-- Bahari Asili Safaris — Accommodation seed
-- ---------------------------------------------------------------------------
-- Canonicalizes the real, named lodges that already appear in safari
-- itineraries (lib/tours-data.ts + lib/safari-catalogue-additions.ts +
-- lib/regional-safaris.ts) and links each one to the safaris that overnight
-- there.
--
-- Deliberately NOT seeded:
--   * Generic placeholders ("Samburu lodge/camp", "Serengeti lodge/camp",
--     "Selected Nakuru lodge", "Lake Bunyonyi lodge", "Day safari — no
--     overnight", ...). These need a human to name the actual property
--     before a record is created.
--   * Categories, descriptions, facilities, room types, websites, pricing.
--     Seeding them would mean inventing facts. They start empty and are
--     filled in through the admin research workflow.
--
-- Idempotent: safe to re-run. Safari slugs are the catalogue ids; the
-- 'en' locale row is the canonical link (other locales reference the same
-- accommodation id, so translations never break the join).
-- ---------------------------------------------------------------------------

BEGIN;

INSERT INTO accommodations (slug, name, destination, park) VALUES
  ('voi-wildlife-lodge',          'Voi Wildlife Lodge',          'Tsavo East',   'Tsavo East'),
  ('manyatta-camp',               'Manyatta Camp',               'Tsavo East',   'Tsavo East'),
  ('sentrim-tsavo',               'Sentrim Tsavo',               'Tsavo East',   'Tsavo East'),
  ('salt-lick-safari-lodge',      'Salt Lick Safari Lodge',      'Taita Hills',  'Taita Hills'),
  ('kilaguni-serena-safari-lodge','Kilaguni Serena Safari Lodge','Tsavo West',   'Tsavo West'),
  ('ngulia-safari-lodge',         'Ngulia Safari Lodge',         'Tsavo West',   'Tsavo West'),
  ('aa-lodge-amboseli',           'AA Lodge Amboseli',           'Amboseli',     'Amboseli'),
  ('sentrim-amboseli',            'Sentrim Amboseli',            'Amboseli',     'Amboseli'),
  ('sentrim-mara',                'Sentrim Mara',                'Masai Mara',   'Masai Mara'),
  ('milimani-hotel-nakuru',       'Milimani Hotel Nakuru',       'Lake Nakuru',  'Lake Nakuru'),
  ('kilima-camp',                 'Kilima Camp',                 'Amboseli',     'Amboseli')
ON CONFLICT (slug) DO NOTHING;

-- -------------------------------------------------------------------------
-- Links: safari_slug -> accommodation + role
-- role 'included'   = named in the advertised package itinerary
-- role 'alternative'= offered in the itinerary as "X or Y"
-- -------------------------------------------------------------------------
WITH lodge(id, slug) AS (
  SELECT id, slug FROM accommodations
)
INSERT INTO safari_accommodations (safari_slug, safari_locale, accommodation_id, role, sort_order)
SELECT v.safari_slug, 'en', lodge.id, v.role, v.sort_order
FROM lodge
JOIN (VALUES
  -- 2-Day Tsavo East (experience): Voi Wildlife Lodge or Manyatta Camp
  ('experience',       'voi-wildlife-lodge',           'included',    0),
  ('experience',       'manyatta-camp',                'alternative', 1),
  -- 3-Day Tsavo East & Taita Hills (nala): Sentrim Tsavo, then Salt Lick
  ('nala',             'sentrim-tsavo',                'included',    0),
  ('nala',             'salt-lick-safari-lodge',       'included',    1),
  -- 3-Day Tsavo East & Amboseli (inside): Voi Wildlife / Manyatta, AA Lodge
  ('inside',           'voi-wildlife-lodge',           'included',    0),
  ('inside',           'manyatta-camp',                'alternative', 1),
  ('inside',           'aa-lodge-amboseli',            'included',    2),
  -- 4-Day Tsavo & Amboseli (simba-timon): Kilaguni, Voi/Manyatta, AA Lodge
  ('simba-timon',      'kilaguni-serena-safari-lodge', 'included',    0),
  ('simba-timon',      'voi-wildlife-lodge',           'included',    1),
  ('simba-timon',      'manyatta-camp',                'alternative', 2),
  ('simba-timon',      'aa-lodge-amboseli',            'included',    3),
  -- 3-Day Masai Mara (zazu): Manyatta Camp or Sentrim Mara
  ('zazu',             'manyatta-camp',                'included',    0),
  ('zazu',             'sentrim-mara',                 'alternative', 1),
  -- 4-Day Tsavo, Taita Hills & Amboseli (twiga)
  ('twiga',            'kilaguni-serena-safari-lodge', 'included',    0),
  ('twiga',            'salt-lick-safari-lodge',       'included',    1),
  ('twiga',            'aa-lodge-amboseli',            'included',    2),
  -- 5-Day Tsavo, Taita Hills & Amboseli (rafiki)
  ('rafiki',           'voi-wildlife-lodge',           'included',    0),
  ('rafiki',           'manyatta-camp',                'alternative', 1),
  ('rafiki',           'salt-lick-safari-lodge',       'included',    2),
  ('rafiki',           'aa-lodge-amboseli',            'included',    3),
  -- 4-Day Masai Mara & Lake Nakuru (tumbili): Milimani Hotel Nakuru, Sentrim Mara
  ('tumbili',          'sentrim-mara',                 'included',    0),
  ('tumbili',          'milimani-hotel-nakuru',        'included',    1),
  -- 6-Day Grand Kenya (tembo): Voi/Manyatta, AA Lodge, Salt Lick
  ('tembo',            'voi-wildlife-lodge',           'included',    0),
  ('tembo',            'manyatta-camp',                'alternative', 1),
  ('tembo',            'aa-lodge-amboseli',            'included',    2),
  ('tembo',            'salt-lick-safari-lodge',       'included',    3),
  -- 7-Day Ultimate Kenya (sarabi): Voi/Manyatta, AA Lodge, Salt Lick, Sentrim Mara
  ('sarabi',           'voi-wildlife-lodge',           'included',    0),
  ('sarabi',           'manyatta-camp',                'alternative', 1),
  ('sarabi',           'aa-lodge-amboseli',            'included',    2),
  ('sarabi',           'salt-lick-safari-lodge',       'included',    3),
  ('sarabi',           'sentrim-mara',                 'included',    4),
  -- 8-Day Complete Kenya (mufasa): Sentrim Tsavo, Salt Lick, AA Lodge, Sentrim Mara
  ('mufasa',           'sentrim-tsavo',                'included',    0),
  ('mufasa',           'salt-lick-safari-lodge',       'included',    1),
  ('mufasa',           'aa-lodge-amboseli',            'included',    2),
  ('mufasa',           'sentrim-mara',                 'included',    3),
  -- Additions: 1-day (no overnight), Tsavo West/East 3-day, Amboseli & Tsavo 4-day
  ('3-day-tsavo-west-east', 'ngulia-safari-lodge',     'included',    0),
  ('3-day-tsavo-west-east', 'voi-wildlife-lodge',      'included',    1),
  ('3-day-tsavo-west-east', 'manyatta-camp',           'alternative', 2),
  ('4-day-amboseli-tsavo',  'aa-lodge-amboseli',       'included',    0),
  ('4-day-amboseli-tsavo',  'kilima-camp',             'alternative', 1),
  ('4-day-amboseli-tsavo',  'kilaguni-serena-safari-lodge', 'included', 2),
  -- Additions: Amboseli (AA Lodge), Taita Hills (Salt Lick)
  ('2-day-amboseli',        'aa-lodge-amboseli',       'included',    0),
  ('3-day-amboseli',        'aa-lodge-amboseli',       'included',    0),
  ('2-day-taita-hills',     'salt-lick-safari-lodge',  'included',    0),
  ('4-day-taita-hills-tsavo','salt-lick-safari-lodge', 'included',    0),
  ('4-day-taita-hills-tsavo','sentrim-tsavo',          'included',    1),
  ('4-day-taita-hills-tsavo','voi-wildlife-lodge',     'included',    2),
  ('4-day-taita-hills-tsavo','manyatta-camp',          'alternative', 3)
) AS v(safari_slug, lodge_slug, role, sort_order)
  ON v.lodge_slug = lodge.slug
ON CONFLICT (safari_slug, safari_locale, accommodation_id, role) DO NOTHING;

COMMIT;
