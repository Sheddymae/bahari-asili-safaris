"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Stop } from "@/lib/kenya-safari-locations";

type Props = {
  stops: Stop[];
  safariTitle: string;
  activeDay: number | null;
  onSelectDay: (day: number | null) => void;
  labels?: { day: string; viewDay: string; mapLabel: string; loading: string; errorTitle: string; errorBody: string; pins: string; road: string; partial: string; preparing: string; direct: string; zoom: string };
};

declare global {
  interface Window {
    L?: any;
  }
}

const INK = 'hsl(var(--foreground))';
const MUTED = 'hsl(var(--muted-foreground))';
const SURFACE = 'hsl(var(--secondary))';
const ROUTE_URL = "https://router.project-osrm.org/route/v1/driving";
const LEAFLET_VERSION = "1.9.4";
// Leaflet renders SVG/canvas paths, where hsl(var(--x)) does not resolve
// reliably. The route line therefore uses a concrete hex (the brand teal).
const ROUTE_COLOR = "#0F5560";
const ROUTE_CACHE_PREFIX = "bahari-route:";

type RouteSegment = { points: [number, number][]; dashed: boolean };
type RoutingStatus = "loading" | "road" | "partial" | "fallback";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char,
  );
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function loadLeaflet(): Promise<any> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Map can only load in a browser."));
      return;
    }

    const existingCss = document.querySelector<HTMLLinkElement>("link[data-bahari-leaflet]");
    if (!existingCss) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`;
      css.dataset.bahariLeaflet = "true";
      document.head.appendChild(css);
    }

    if (window.L) {
      resolve(window.L);
      return;
    }

    let script = document.querySelector<HTMLScriptElement>("script[data-bahari-leaflet]");
    if (script) {
      script.addEventListener("load", () => window.L ? resolve(window.L) : reject(new Error("Leaflet did not initialise.")), { once: true });
      script.addEventListener("error", () => reject(new Error("Leaflet script failed to load.")), { once: true });
      return;
    }

    script = document.createElement("script");
    script.src = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js`;
    script.async = true;
    script.dataset.bahariLeaflet = "true";
    script.onload = () => window.L ? resolve(window.L) : reject(new Error("Leaflet did not initialise."));
    script.onerror = () => reject(new Error("Leaflet script failed to load."));
    document.body.appendChild(script);
  });
}

export default function SafariRouteMap({ stops, safariTitle, activeDay, onSelectDay, labels }: Props) {
  const copy = labels ?? { day: 'Day', viewDay: 'View this day', mapLabel: 'Interactive route map', loading: 'Loading interactive route map…', errorTitle: 'The interactive map could not start.', errorBody: 'Check your connection and reload the page.', pins: 'Numbered pins mark itinerary days', road: 'Road route', partial: 'Road route · dashed sections are direct lines', preparing: 'Preparing route…', direct: 'Direct itinerary line', zoom: 'Zoom in for destination streets and place names' };
  const element = useRef<HTMLDivElement | null>(null);
  const map = useRef<any>(null);
  const markers = useRef<Record<number, any>>({});
  const route = useRef<any>(null);
  const routeBounds = useRef<any>(null);
  const routeRequest = useRef<AbortController | null>(null);
  const onSelectRef = useRef(onSelectDay);
  onSelectRef.current = onSelectDay;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [routingStatus, setRoutingStatus] = useState<RoutingStatus>("loading");

  // Depend on actual route data, not the parent array identity. This prevents
  // React renders from destroying the map and leaving only the numbered pins.
  const stopsKey = useMemo(
    () => JSON.stringify(stops.map((stop) => ({
      day: stop.day,
      title: stop.title,
      location: stop.location,
      coords: stop.coords,
      description: stop.description,
      transferFromPrevious: stop.transferFromPrevious,
    }))),
    [stops],
  );

  useEffect(() => {
    let cancelled = false;
    let mapInstance: any = null;
    let resizeObserver: ResizeObserver | null = null;
    // Rebuild from the serialised key so the effect only depends on stopsKey.
    const parsedStops = JSON.parse(stopsKey) as Stop[];

    async function init() {
      try {
        const L = await loadLeaflet();
        if (cancelled || !element.current) return;

        mapInstance = L.map(element.current, {
          scrollWheelZoom: true,
          zoomControl: true,
          preferCanvas: true,
        }).setView([-0.8, 37.8], 6);
        map.current = mapInstance;

        // Use one standard OpenStreetMap tile source to keep initialization predictable.
        // Keep the required attribution tiny and unobtrusive; do not remove provider credit.
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
          maxZoom: 19,
          minZoom: 2,
          updateWhenIdle: true,
          updateWhenZooming: false,
          keepBuffer: 1,
          detectRetina: false,
          crossOrigin: true,
        }).addTo(mapInstance);

        const validStops = parsedStops.filter((stop) =>
          Array.isArray(stop.coords) && stop.coords.length === 2 && stop.coords.every(Number.isFinite),
        );
        const firstDay = validStops[0]?.day;
        const lastDay = validStops[validStops.length - 1]?.day;

        // The site-wide img { max-width: 100% } rule was resizing Leaflet's
        // fixed 256px map tiles. The scoped override below restores tile size.
        const points: [number, number][] = [];
        for (const stop of parsedStops) {
          if (!Array.isArray(stop.coords) || stop.coords.length !== 2 || !stop.coords.every(Number.isFinite)) continue;
          points.push(stop.coords);

          const isEndpoint =
            validStops.length > 1 && (stop.day === firstDay || stop.day === lastDay);
          const pinSize = isEndpoint ? 36 : 30;
          const icon = L.divIcon({
            className: "bahari-route-pin-wrap",
            html: `<span class="bahari-route-pin${isEndpoint ? " bahari-route-pin--endpoint" : ""}" data-day="${stop.day}">${stop.day}</span>`,
            iconSize: [pinSize, pinSize],
            iconAnchor: [pinSize / 2, pinSize / 2],
          });
          const marker = L.marker(stop.coords, { icon, keyboard: true, zIndexOffset: 1000 })
            .addTo(mapInstance)
            .bindPopup(
              `<div class="bahari-route-popup"><strong>${escapeHtml(copy.day)} ${stop.day}: ${escapeHtml(stop.title)}</strong><br/><span>${escapeHtml(stop.location)}</span><br/><button type="button" data-select-day="${stop.day}" class="bahari-route-popup-button">${escapeHtml(copy.viewDay)}</button></div>`,
            );

          marker.on("click", () => onSelectRef.current(stop.day));
          markers.current[stop.day] = marker;
        }

        // Draw the route as a white casing under a solid coloured line, both
        // in one layer group so they are removed together. Failed legs are
        // dashed straight segments inside the same group.
        function drawRoute(segments: RouteSegment[]) {
          if (route.current) mapInstance.removeLayer(route.current);
          const group = L.layerGroup();
          for (const segment of segments) {
            if (segment.dashed) {
              L.polyline(segment.points, {
                color: ROUTE_COLOR,
                weight: 4.5,
                opacity: 1,
                dashArray: "2 7",
                lineJoin: "round",
                lineCap: "round",
                smoothFactor: 2,
              }).addTo(group);
            } else {
              L.polyline(segment.points, {
                color: "#ffffff",
                weight: 8,
                opacity: 0.9,
                lineJoin: "round",
                lineCap: "round",
                smoothFactor: 2,
              }).addTo(group);
              L.polyline(segment.points, {
                color: ROUTE_COLOR,
                weight: 4.5,
                opacity: 1,
                lineJoin: "round",
                lineCap: "round",
                smoothFactor: 2,
              }).addTo(group);
            }
          }
          group.addTo(mapInstance);
          route.current = group;
          // LayerGroup has no getBounds(); track bounds from the points.
          const allPoints = segments.flatMap((segment) => segment.points);
          routeBounds.current = allPoints.length > 0 ? L.latLngBounds(allPoints) : null;
          return group;
        }

        function fitRoute() {
          if (!routeBounds.current || !mapInstance) return;
          if (routeBounds.current.isValid()) {
            mapInstance.fitBounds(routeBounds.current, { padding: [48, 48] });
          }
        }

        // First render a reliable itinerary line immediately. Replace it with
        // road-following geometry when the routing service responds.
        if (points.length > 1) {
          drawRoute([{ points, dashed: true }]);
          fitRoute();
        } else if (points.length === 1) {
          mapInstance.setView(points[0], 9);
        }

        mapInstance.on("popupopen", (event: any) => {
          const node = event.popup.getElement()?.querySelector("[data-select-day]") as HTMLButtonElement | null | undefined;
          if (!node) return;
          node.onclick = () => onSelectRef.current(Number(node.dataset.selectDay));
        });

        setReady(true);
        setError(false);
        // Leaflet may initialize while a responsive grid or accordion is still settling.
        // Recalculate repeatedly and observe size changes to prevent a compressed map.
        const invalidate = () => {
          if (!cancelled && mapInstance && element.current) {
            mapInstance.invalidateSize({ pan: false, animate: false });
          }
        };
        window.requestAnimationFrame(invalidate);
        window.setTimeout(invalidate, 100);
        window.setTimeout(invalidate, 350);
        window.setTimeout(invalidate, 800);
        resizeObserver = typeof ResizeObserver !== "undefined" && element.current
          ? new ResizeObserver(invalidate)
          : null;
        if (resizeObserver && element.current) resizeObserver.observe(element.current);
        mapInstance.once("load", invalidate);

        if (validStops.length > 1) {
          // Dedupe consecutive stops closer than ~2 km for the routing request
          // only; every stop still gets its pin above.
          const routeStops: Stop[] = [];
          for (const stop of validStops) {
            const last = routeStops[routeStops.length - 1];
            if (!last || haversineKm(last.coords, stop.coords) >= 2) routeStops.push(stop);
          }

          if (routeStops.length < 2) {
            setRoutingStatus("fallback");
            return;
          }

          const cacheKey = ROUTE_CACHE_PREFIX + stopsKey;
          try {
            const cached = window.sessionStorage.getItem(cacheKey);
            if (cached) {
              const parsed = JSON.parse(cached) as { status: RoutingStatus; segments: RouteSegment[] };
              if (Array.isArray(parsed.segments) && parsed.segments.length > 0 && !cancelled) {
                drawRoute(parsed.segments);
                fitRoute();
                setRoutingStatus(parsed.status === "road" || parsed.status === "partial" ? parsed.status : "fallback");
              }
              return;
            }
          } catch {
            // Cache unreadable (private mode, quota) — fall through to fetching.
          }

          const controller = new AbortController();
          routeRequest.current = controller;
          setRoutingStatus("loading");
          try {
            // One request per leg so a single failure cannot drop the whole
            // route: failing legs fall back to a dashed straight segment.
            const legRequests = [];
            for (let i = 0; i < routeStops.length - 1; i += 1) {
              const from = routeStops[i].coords;
              const to = routeStops[i + 1].coords;
              legRequests.push(
                fetch(
                  `${ROUTE_URL}/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson&continue_straight=true`,
                  { signal: controller.signal },
                ).then(async (response) => {
                  if (!response.ok) throw new Error("Road routing request failed.");
                  const result = await response.json();
                  const geometry = result?.routes?.[0]?.geometry?.coordinates;
                  if (!Array.isArray(geometry) || geometry.length < 2) throw new Error("No road route returned.");
                  const roadPoints: [number, number][] = geometry.map(
                    (point: [number, number]) => [point[1], point[0]],
                  );
                  return roadPoints;
                }),
              );
            }

            const settled = await Promise.allSettled(legRequests);
            if (cancelled || !mapInstance) return;

            const segments: RouteSegment[] = [];
            let succeeded = 0;
            settled.forEach((outcome, i) => {
              if (outcome.status === "fulfilled") {
                succeeded += 1;
                segments.push({ points: outcome.value, dashed: false });
              } else {
                segments.push({
                  points: [routeStops[i].coords, routeStops[i + 1].coords],
                  dashed: true,
                });
              }
            });

            const status: RoutingStatus =
              succeeded === settled.length ? "road" : succeeded === 0 ? "fallback" : "partial";

            drawRoute(segments);
            fitRoute();
            setRoutingStatus(status);

            try {
              window.sessionStorage.setItem(cacheKey, JSON.stringify({ status, segments }));
            } catch {
              // Cache full or unavailable — the route still renders.
            }
          } catch (routingError) {
            if (routingError instanceof Error && routingError.name === "AbortError") return;
            // Keep the itinerary connected if the public best-effort router is
            // temporarily unavailable; do not leave the map blank.
            if (!cancelled) setRoutingStatus("fallback");
          }
        } else {
          setRoutingStatus("fallback");
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setReady(false);
        }
      }
    }

    // Avoid creating a map without any itinerary coordinates.
    if (parsedStops.length > 0) void init();

    return () => {
      cancelled = true;
      routeRequest.current?.abort();
      routeRequest.current = null;
      resizeObserver?.disconnect();
      mapInstance?.remove();
      if (map.current === mapInstance) map.current = null;
      markers.current = {};
      route.current = null;
      routeBounds.current = null;
    };
  }, [stopsKey]);

  useEffect(() => {
    if (!map.current) return;
    if (activeDay == null) {
      if (routeBounds.current && routeBounds.current.isValid()) {
        map.current.fitBounds(routeBounds.current, { padding: [48, 48] });
      }
      return;
    }
    const marker = markers.current[activeDay];
    if (marker) {
      map.current.flyTo(marker.getLatLng(), 10, { duration: 0.65 });
      marker.openPopup();
    }
  }, [activeDay]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-card">
      <style jsx global>{`
        .bahari-route-pin-wrap { background: transparent; border: 0; }
        .bahari-route-pin {
          display: flex; width: 30px; height: 30px; align-items: center; justify-content: center;
          border: 2px solid white; border-radius: 999px; background: ${INK}; color: white;
          font-weight: 600; font-size: 12px; box-shadow: 0 2px 8px hsl(var(--foreground) / .2);
        }
        .bahari-route-pin--endpoint {
          width: 36px; height: 36px; background: hsl(var(--primary)); font-size: 13px;
        }
        .bahari-route-pin[data-day="${activeDay}"] { background: hsl(var(--primary)); transform: scale(1.18); }
        .leaflet-container { width: 100%; height: 100%; background: hsl(var(--secondary)); z-index: 0; }
        .leaflet-container .leaflet-tile,
        .leaflet-container .leaflet-tile-container img { max-width: none !important; max-height: none !important; }
        .leaflet-container img { max-width: none !important; }
        .leaflet-control-attribution { font-size: 7px !important; line-height: 1.15 !important; background: hsl(var(--background) / .55) !important; color: ${MUTED} !important; box-shadow: none !important; padding: 0 2px !important; }
        .leaflet-control-attribution a { color: ${MUTED} !important; text-decoration: none !important; }
        .bahari-route-popup { line-height: 1.6; min-width: 150px; }
        .bahari-route-popup-button { display: inline-block; margin-top: 7px; color: ${INK}; font-weight: 700; cursor: pointer; }
      `}</style>
      <div className="relative">
        <div
          ref={element}
          role="application"
          aria-label={`${copy.mapLabel}: ${safariTitle}`}
          className="!h-[280px] !min-h-[280px] w-full"
          style={{ height: "280px", minHeight: "280px", width: "100%", display: "block" }}
        />
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/90 text-sm text-muted-foreground" role="status">
            Loading interactive route map…
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface p-6 text-center text-sm text-muted-foreground">
            <strong>{copy.errorTitle}</strong>
            <span>{copy.errorBody}</span>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span>Numbered pins mark itinerary days</span>
        <span>
          {routingStatus === "road"
            ? copy.road
            : routingStatus === "partial"
              ? copy.partial
              : routingStatus === "loading"
                ? copy.preparing
                : copy.direct}
          {" · "}{copy.zoom}
        </span>
      </div>
    </div>
  );
}
