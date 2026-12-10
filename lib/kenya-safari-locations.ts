export type LatLngTuple = [number, number];
export type Stop = {
  day: number;
  title: string;
  location: string;
  coords: LatLngTuple;
  locationKey?: string;
  kind?: "day" | "start" | "end";
  description?: string;
  image?: string;
  transferFromPrevious?: "road" | "fly";
};

export interface StopGroup {
  key: string;
  coords: LatLngTuple;
  location: string;
  locationKey?: string;
  kind: "day" | "start" | "end";
  days: number[];
  stops: Stop[];
}

const LOCATIONS: Record<string, { name: string; coords: LatLngTuple; aliases?: string[] }> = {
  nairobi: { name: "Nairobi", coords: [-1.2921, 36.8219], aliases: ["jkia", "jomo kenyatta"] },
  "masai-mara": { name: "Masai Mara", coords: [-1.4443, 35.1417], aliases: ["maasai mara", "mara", "masai mara national reserve"] },
  amboseli: { name: "Amboseli", coords: [-2.6527, 37.2608], aliases: ["amboseli national park"] },
  "tsavo-east": { name: "Tsavo East", coords: [-2.9908, 38.4697], aliases: ["tsavo east national park", "tsavo"] },
  "tsavo-west": { name: "Tsavo West", coords: [-3, 38], aliases: ["tsavo west national park"] },
  "lake-nakuru": { name: "Lake Nakuru", coords: [-0.3031, 36.08], aliases: ["nakuru"] },
  "lake-naivasha": { name: "Lake Naivasha", coords: [-0.7167, 36.4333], aliases: ["naivasha"] },
  samburu: { name: "Samburu", coords: [0.6, 37.55], aliases: ["samburu national reserve"] },
  laikipia: { name: "Laikipia", coords: [0.3, 36.9], aliases: ["ol pejeta", "nanyuki"] },
  mombasa: { name: "Mombasa", coords: [-4.0435, 39.6682], aliases: ["moi international airport"] },
  watamu: { name: "Watamu", coords: [-3.3547, 40.0238] },
  malindi: { name: "Malindi", coords: [-3.2192, 40.1169] },
  diani: { name: "Diani", coords: [-4.2797, 39.5978], aliases: ["diani beach", "ukunda"] },
  lamu: { name: "Lamu", coords: [-2.2717, 40.902] },
  "shimba-hills": { name: "Shimba Hills", coords: [-4.2333, 39.4167] },
  "taita-hills": { name: "Taita Hills", coords: [-3.42, 38.35], aliases: ["taita hills sanctuary", "taita"] },
  "ol-pejeta": { name: "Ol Pejeta", coords: [0.083, 36.95], aliases: ["ol pejeta conservancy"] },
  "lake-bogoria": { name: "Lake Bogoria", coords: [0.2572, 36.104] },
  "hells-gate": { name: "Hell's Gate", coords: [-0.9187, 36.3146], aliases: ["hells gate", "hells gate national park"] },
  meru: { name: "Meru", coords: [0.045, 38.2], aliases: ["meru national park"] },
  "nairobi-np": { name: "Nairobi NP", coords: [-1.3733, 36.8586], aliases: ["nairobi national park", "nairobi np"] },
};

const norm = (s: string) =>
  s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

type LocEntry = { key: string; name: string; coords: LatLngTuple };

const index = Object.entries(LOCATIONS)
  .flatMap(([key, entry]) =>
    [key.replace(/-/g, " "), entry.name, ...(entry.aliases ?? [])].map((term) => ({
      term: norm(term),
      coords: entry.coords,
      name: entry.name,
      key,
    })),
  )
  .sort((a, b) => b.term.length - a.term.length);

function findEntry(value?: string | null): LocEntry | null {
  if (!value) return null;
  const query = norm(value);
  if (!query) return null;
  const found =
    index.find((entry) => entry.term === query) ||
    index.find((entry) => (` ${query} `).includes(` ${entry.term} `));
  return found ? { key: found.key, coords: found.coords, name: found.name } : null;
}

export function getCoords(value?: string | null) {
  const found = findEntry(value);
  return found ? { coords: found.coords, name: found.name } : null;
}

export function locationByKey(key?: string | null): LocEntry | null {
  if (!key) return null;
  const entry = LOCATIONS[key as keyof typeof LOCATIONS];
  return entry ? { key, coords: entry.coords, name: entry.name } : null;
}

export function locationKeyForCoords(coords: LatLngTuple): string | undefined {
  for (const [key, entry] of Object.entries(LOCATIONS)) {
    if (entry.coords[0] === coords[0] && entry.coords[1] === coords[1]) return key;
  }
  return undefined;
}

/**
 * Infer the LOCATIONS key for an itinerary day from its English title and
 * overnight text. The destination half of "A → B" titles wins, then the
 * overnight line, then the full title. Used to stamp `locationKey` onto
 * catalogue days so stop resolution never depends on translated text.
 */
export function inferLocationKey(
  title?: string | null,
  overnight?: string | null,
): string | undefined {
  const destination = (title ?? "").split(/\u2192|->/).pop()?.trim();
  for (const candidate of [destination, overnight, title]) {
    const found = findEntry(candidate);
    if (found) return found.key;
  }
  return undefined;
}

type RawDay = {
  day?: number | string;
  title?: string;
  location?: string;
  locationKey?: string;
  coords?: LatLngTuple | { lat: number; lng: number } | null;
  description?: string;
  image?: string;
  transfer?: "road" | "fly";
};

function parksFallbackStops(parks?: string[]): Stop[] {
  if (!parks?.length) return [];
  const seen = new Set<string>();
  const stops: Stop[] = [];
  for (const park of parks) {
    const entry = findEntry(park);
    if (!entry || seen.has(entry.key)) continue;
    seen.add(entry.key);
    stops.push({
      day: stops.length + 1,
      title: entry.name,
      location: entry.name,
      coords: entry.coords,
      locationKey: entry.key,
    });
  }
  return stops;
}

/**
 * Resolve itinerary days to map stops. Priority: explicit coords →
 * `locationKey` (locale-independent) → English alias match on
 * location/title (legacy fallback). A day that still cannot be resolved
 * inherits the previous day's location instead of being dropped, so the
 * map never has gaps; if no day resolves at all, stops are built from the
 * program's parks so the map is never empty.
 */
export function resolveStops(raw: unknown, opts?: { parks?: string[] }): Stop[] {
  if (!Array.isArray(raw)) return parksFallbackStops(opts?.parks);

  const stops: Stop[] = [];

  (raw as RawDay[]).forEach((dayData, index) => {
    const day = Number(dayData.day) || index + 1;
    const title = String(dayData.title || `Day ${day}`);
    const where = String(dayData.location || title);

    let coords: LatLngTuple | undefined;
    if (Array.isArray(dayData.coords) && dayData.coords.length >= 2) {
      coords = [Number(dayData.coords[0]), Number(dayData.coords[1])];
    } else if (
      dayData.coords &&
      typeof dayData.coords === "object" &&
      "lat" in dayData.coords &&
      "lng" in dayData.coords
    ) {
      coords = [Number(dayData.coords.lat), Number(dayData.coords.lng)];
    }

    let entry: LocEntry | null = null;
    if (!coords || !coords.every(Number.isFinite)) {
      entry =
        locationByKey(dayData.locationKey) ||
        findEntry(dayData.locationKey) ||
        findEntry(where) ||
        findEntry(title);
      coords = entry?.coords;
    } else {
      entry = locationByKey(dayData.locationKey) || findEntry(title) || findEntry(where);
    }

    if (!coords || !coords.every(Number.isFinite)) {
      const previous = stops[stops.length - 1];
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[resolveStops] Day ${day} (“${title}”) has no locationKey and does not match a known location; carrying forward the previous stop.`,
        );
      }
      if (!previous) return;
      stops.push({
        day,
        title,
        location: previous.location,
        coords: previous.coords,
        locationKey: previous.locationKey,
        description: dayData.description,
        image: dayData.image,
        transferFromPrevious: dayData.transfer === "fly" ? "fly" : "road",
      });
      return;
    }

    const locationKey =
      entry?.key ?? locationKeyForCoords(coords);

    stops.push({
      day,
      title,
      location: entry?.name || where,
      coords,
      locationKey,
      description: dayData.description,
      image: dayData.image,
      transferFromPrevious: dayData.transfer === "fly" ? "fly" : "road",
    });
  });

  stops.sort((a, b) => a.day - b.day);
  return stops.length > 0 ? stops : parksFallbackStops(opts?.parks);
}

/**
 * Merge consecutive stops at the same location (same `locationKey`, or
 * identical coordinates when no key is known) into one map group, so a
 * multi-day stay shows a single pin labelled with its day range.
 */
export function groupStops(stops: Stop[]): StopGroup[] {
  const groups: StopGroup[] = [];
  for (const stop of stops) {
    const last = groups[groups.length - 1];
    const samePlace =
      last &&
      ((stop.locationKey !== undefined && stop.locationKey === last.locationKey) ||
        (stop.coords[0] === last.coords[0] && stop.coords[1] === last.coords[1]));
    if (last && samePlace) {
      last.days.push(stop.day);
      last.stops.push(stop);
      if (stop.kind === "start" || stop.kind === "end") last.kind = stop.kind;
      continue;
    }
    groups.push({
      key: `${stop.locationKey ?? stop.coords.join(",")}@${stop.day}`,
      coords: stop.coords,
      location: stop.location,
      locationKey: stop.locationKey,
      kind: stop.kind ?? "day",
      days: [stop.day],
      stops: [stop],
    });
  }
  return groups;
}
