import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

/**
 * Server-side road geometry for itinerary route maps.
 *
 * GET /api/route-geometry?coords=lat,lng;lat,lng;...&transfers=road,fly,...
 *
 * The browser never talks to a routing provider directly. Legs are routed
 * server-side (OpenRouteService when ORS_API_KEY is set, otherwise the
 * OSRM instance at OSRM_BASE_URL), cached in memory and in the
 * `route_cache` Supabase table, and served with a long Cache-Control so
 * repeat loads make no provider calls at all. Flight legs and failed legs
 * are returned as dashed straight segments.
 */

type Segment = { points: [number, number][]; dashed: boolean };
type RouteResult = { segments: Segment[]; status: 'road' | 'partial' | 'fallback' };

const memoryCache = new Map<string, RouteResult>();
const LEG_TIMEOUT_MS = 8000;

function hashKey(coords: [number, number][], transfers: string[]): string {
  return createHash('sha256').update(JSON.stringify({ coords, transfers })).digest('hex');
}

async function routeLeg(from: [number, number], to: [number, number]): Promise<[number, number][] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LEG_TIMEOUT_MS);
  try {
    const orsKey = process.env.ORS_API_KEY;
    if (orsKey) {
      const response = await fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: orsKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ coordinates: [[from[1], from[0]], [to[1], to[0]]] }),
      });
      if (!response.ok) return null;
      const result = await response.json();
      const coordinates = result?.features?.[0]?.geometry?.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
      return coordinates.map((point: [number, number]) => [point[1], point[0]] as [number, number]);
    }

    const base = (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/$/, '');
    const response = await fetch(
      `${base}/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson&continue_straight=true`,
      { signal: controller.signal },
    );
    if (!response.ok) return null;
    const result = await response.json();
    const coordinates = result?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
    return coordinates.map((point: [number, number]) => [point[1], point[0]] as [number, number]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readDbCache(hash: string): Promise<RouteResult | null> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin.from('route_cache').select('segments, status').eq('hash', hash).maybeSingle();
    if (data && Array.isArray(data.segments) && data.segments.length > 0) {
      return {
        segments: data.segments as unknown as Segment[],
        status: data.status === 'partial' ? 'partial' : data.status === 'road' ? 'road' : 'fallback',
      };
    }
  } catch {
    // Table may not exist yet (migration not applied) — memory/provider only.
  }
  return null;
}

async function writeDbCache(hash: string, result: RouteResult): Promise<void> {
  try {
    const admin = getSupabaseAdmin();
    await admin.from('route_cache').upsert({ hash, segments: result.segments, status: result.status });
  } catch {
    // Best effort: memory cache and HTTP caching still apply.
  }
}

export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams;
  const coordsParam = params.get('coords') ?? '';
  const transfersParam = params.get('transfers') ?? '';

  const coords: [number, number][] = [];
  for (const pair of coordsParam.split(';')) {
    const [latRaw, lngRaw] = pair.split(',');
    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (Number.isFinite(lat) && Number.isFinite(lng)) coords.push([lat, lng]);
  }
  if (coords.length < 2 || coords.length > 40) {
    return NextResponse.json({ success: false, error: 'coords must contain 2–40 valid points' }, { status: 400 });
  }

  const transfers = transfersParam
    ? transfersParam.split(',').map((value) => (value.trim() === 'fly' ? 'fly' : 'road'))
    : coords.slice(1).map(() => 'road');

  const hash = hashKey(coords, transfers);

  const headers = {
    'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
  };

  const cachedMemory = memoryCache.get(hash);
  if (cachedMemory) {
    return NextResponse.json({ success: true, hash, ...cachedMemory }, { headers });
  }

  const cachedDb = await readDbCache(hash);
  if (cachedDb) {
    memoryCache.set(hash, cachedDb);
    return NextResponse.json({ success: true, hash, ...cachedDb }, { headers });
  }

  const segments: Segment[] = [];
  let routedLegs = 0;
  let succeededLegs = 0;

  for (let i = 0; i < coords.length - 1; i += 1) {
    const from = coords[i];
    const to = coords[i + 1];
    if (transfers[i] === 'fly') {
      segments.push({ points: [from, to], dashed: true });
      continue;
    }
    routedLegs += 1;
    const roadPoints = await routeLeg(from, to);
    if (roadPoints) {
      succeededLegs += 1;
      segments.push({ points: roadPoints, dashed: false });
    } else {
      segments.push({ points: [from, to], dashed: true });
    }
  }

  const status: RouteResult['status'] =
    routedLegs === 0 || succeededLegs === 0 ? 'fallback' : succeededLegs < routedLegs ? 'partial' : 'road';

  const result: RouteResult = { segments, status };
  memoryCache.set(hash, result);
  if (status !== 'fallback') void writeDbCache(hash, result);

  return NextResponse.json({ success: true, hash, ...result }, { headers });
}
