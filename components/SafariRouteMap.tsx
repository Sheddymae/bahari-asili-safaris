"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLanguage } from "@/contexts/LanguageContext";
import { groupStops, type Stop, type StopGroup } from "@/lib/kenya-safari-locations";

type Props = {
  stops: Stop[];
  safariTitle: string;
  activeDay: number | null;
  onSelectDay: (day: number | null) => void;
};

type RouteSegment = { points: [number, number][]; dashed: boolean };
type RoutingStatus = "loading" | "road" | "partial" | "fallback";

// Concrete hex: hsl(var(--x)) does not resolve reliably in Leaflet SVG/canvas paths.
const ROUTE_COLOR = "#0F5560";
// Esri World Street Map basemap: production use allowed with attribution,
// no API key required. CARTO's CDN now serves watermarked tiles without a
// key, so it is only the tileerror fallback. Override via
// NEXT_PUBLIC_MAP_TILE_URL / NEXT_PUBLIC_MAP_TILE_ATTRIBUTION.
const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ||
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ||
  'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community';
const TILE_FALLBACK_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_FALLBACK_URL ||
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const ROUTE_CACHE_PREFIX = "bahari-route:";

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

export default function SafariRouteMap({ stops, safariTitle, activeDay, onSelectDay }: Props) {
  const { t, isRTL } = useLanguage();
  const rm = t.routeMap;
  const copy = {
    day: rm?.day ?? "Day {day}",
    viewThisDay: rm?.viewThisDay ?? "View this day",
    loading: rm?.loading ?? "Loading interactive route map…",
    errorTitle: rm?.errorTitle ?? "The interactive map could not start.",
    errorBody: rm?.errorBody ?? "Check your connection and reload the page.",
    legend: rm?.legend ?? "S Start · numbered pins = days · solid = road · dashed = flight/direct",
    statusRoad: rm?.statusRoad ?? "Road route",
    statusPartial: rm?.statusPartial ?? "Road route · dashed sections are direct lines",
    statusFallback: rm?.statusFallback ?? "Direct itinerary line",
    statusLoading: rm?.statusLoading ?? "Preparing route…",
    ariaLabel: rm?.ariaLabel ?? "Interactive route map for {title}",
  };

  const element = useRef<HTMLDivElement | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const markers = useRef<Record<string, Leaflet.Marker>>({});
  const routeLayer = useRef<Leaflet.LayerGroup | null>(null);
  const routeBounds = useRef<Leaflet.LatLngBounds | null>(null);
  const routeRequest = useRef<AbortController | null>(null);
  const onSelectRef = useRef(onSelectDay);
  onSelectRef.current = onSelectDay;
  const isRTLRef = useRef(isRTL);
  isRTLRef.current = isRTL;
  const copyRef = useRef(copy);
  copyRef.current = copy;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [routingStatus, setRoutingStatus] = useState<RoutingStatus>("loading");

  const validStops = useMemo(
    () =>
      stops.filter(
        (stop) =>
          Array.isArray(stop.coords) &&
          stop.coords.length === 2 &&
          stop.coords.every(Number.isFinite),
      ),
    [stops],
  );
  const groups = useMemo(() => groupStops(validStops), [validStops]);
  const stopsKey = useMemo(
    () =>
      JSON.stringify(
        validStops.map((stop) => ({
          day: stop.day,
          kind: stop.kind ?? "day",
          title: stop.title,
          location: stop.location,
          locationKey: stop.locationKey,
          coords: stop.coords,
          transferFromPrevious: stop.transferFromPrevious,
        })),
      ),
    [validStops],
  );

  // Route plan: group centroids in order, consecutive groups closer than
  // ~2 km merged for routing (pins are unaffected). Legs into a group whose
  // first stop is a flight transfer stay dashed.
  const routePlan = useMemo(() => {
    const points: [number, number][] = [];
    const transfers: string[] = [];
    for (const group of groups) {
      const last = points[points.length - 1];
      if (last && haversineKm(last, group.coords) < 2) continue;
      if (last) {
        transfers.push(group.stops[0]?.transferFromPrevious === "fly" ? "fly" : "road");
      }
      points.push(group.coords);
    }
    return { points, transfers };
  }, [groups]);

  const routePlanRef = useRef(routePlan);
  routePlanRef.current = routePlan;

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const container = element.current;
    if (!container) return;
    const c = copyRef.current;
    const routePoints = routePlanRef.current.points;
    const routeTransfers = routePlanRef.current.transfers;

    async function init() {
      try {
        const L = (await import("leaflet")).default;
        if (cancelled || !container) return;

    const mapInstance = L.map(container, {
      scrollWheelZoom: true,
      preferCanvas: true,
      zoomControl: false,
    }).setView([-0.8, 37.8], 6);
    map.current = mapInstance;
    L.control
      .zoom({ position: isRTLRef.current ? "bottomleft" : "topright" })
      .addTo(mapInstance);

    let tileSwitched = false;
    const tiles = L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 20,
      minZoom: 2,
      subdomains: "abcd",
      updateWhenIdle: true,
      updateWhenZooming: false,
      keepBuffer: 1,
      detectRetina: false,
    }).addTo(mapInstance);
    tiles.on("tileerror", () => {
      if (tileSwitched) return;
      tileSwitched = true;
      tiles.setUrl(TILE_FALLBACK_URL);
      if (!process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION) {
        (tiles as unknown as { setAttribution?: (value: string) => void }).setAttribution?.(
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://www.carto.com/" target="_blank" rel="noreferrer">CARTO</a>',
        );
      }
    });

    const dayLabel = (day: number) => c.day.replace("{day}", String(day));
    const groupLabel = (group: StopGroup) => {
      if (group.kind === "start") return "S";
      if (group.kind === "end") return "⌂";
      return group.days.length > 1
        ? `${group.days[0]}–${group.days[group.days.length - 1]}`
        : String(group.days[0]);
    };

    groups.forEach((group, groupIndex) => {
      const isEndpoint =
        group.kind !== "day" || groupIndex === 0 || groupIndex === groups.length - 1;
      const pinSize = isEndpoint ? 36 : 30;
      const icon = L.divIcon({
        className: "bahari-route-pin-wrap",
        html: `<span class="bahari-route-pin${isEndpoint ? " bahari-route-pin--endpoint" : ""}" data-days="${group.days.join(",")}">${groupLabel(group)}</span>`,
        iconSize: [pinSize, pinSize],
        iconAnchor: [pinSize / 2, pinSize / 2],
      });

      const popupLines = group.stops
        .map(
          (stop) =>
            `<br/>${escapeHtml(dayLabel(stop.day))}: ${escapeHtml(stop.title)}`,
        )
        .join("");
      const marker = L.marker(group.coords, { icon, keyboard: true, zIndexOffset: 1000 })
        .addTo(mapInstance)
        .bindPopup(
          `<div class="bahari-route-popup"><strong>${escapeHtml(group.location)}</strong>${popupLines}<br/><button type="button" data-select-day="${group.days[0]}" class="bahari-route-popup-button">${escapeHtml(c.viewThisDay)}</button></div>`,
        );

      marker.on("click", () => {
        onSelectRef.current(group.kind === "day" ? group.days[0] : null);
      });
      markers.current[group.key] = marker;
    });

    const drawRoute = (segments: RouteSegment[]) => {
      if (routeLayer.current) mapInstance.removeLayer(routeLayer.current);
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
      routeLayer.current = group;
    };

    const allPoints = groups.map((group) => group.coords);
    routeBounds.current =
      allPoints.length > 0 ? L.latLngBounds(allPoints) : null;

    const fitAll = () => {
      if (!routeBounds.current || !routeBounds.current.isValid()) return;
      if (groups.length === 1) {
        mapInstance.setView(groups[0].coords, 9);
      } else {
        mapInstance.fitBounds(routeBounds.current, { padding: [48, 48], maxZoom: 9 });
      }
    };

    // Dashed preview immediately, then swap in server road geometry.
    const previewSegments: RouteSegment[] = [];
    for (let i = 0; i < routePoints.length - 1; i += 1) {
      previewSegments.push({ points: [routePoints[i], routePoints[i + 1]], dashed: true });
    }
    if (previewSegments.length > 0) drawRoute(previewSegments);
    fitAll();

    mapInstance.on("popupopen", (event: Leaflet.PopupEvent) => {
      const node = event.popup?.getElement()?.querySelector("[data-select-day]") as
        | HTMLButtonElement
        | null
        | undefined;
      if (!node) return;
      node.onclick = () => onSelectRef.current(Number(node.dataset.selectDay));
    });

    setReady(true);
    setError(false);

    const invalidate = () => {
      if (cancelled || !container) return;
      mapInstance.invalidateSize({ pan: false, animate: false });
    };
    window.requestAnimationFrame(invalidate);
    window.setTimeout(invalidate, 100);
    window.setTimeout(invalidate, 350);
    window.setTimeout(invalidate, 800);
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        invalidate();
        // Refit after layout settles so a resized container never crops the route.
        window.requestAnimationFrame(() => {
          if (!cancelled) fitAll();
        });
      });
      resizeObserver.observe(container);
    }
    mapInstance.once("load", invalidate);

    async function loadRoadGeometry() {
      if (routePoints.length < 2) {
        setRoutingStatus("fallback");
        return;
      }
      const cacheKey =
        ROUTE_CACHE_PREFIX +
        JSON.stringify({ points: routePoints, transfers: routeTransfers });
      try {
        const cached = window.sessionStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as RouteResultShape;
          if (Array.isArray(parsed.segments) && parsed.segments.length > 0 && !cancelled) {
            drawRoute(parsed.segments);
            fitAll();
            setRoutingStatus(parsed.status);
            return;
          }
        }
      } catch {
        // Cache unreadable — fall through to the server.
      }

      const controller = new AbortController();
      routeRequest.current = controller;
      setRoutingStatus("loading");
      try {
        const coordsParam = routePoints.map((p) => `${p[0]},${p[1]}`).join(";");
        const response = await fetch(
          `/api/route-geometry?coords=${encodeURIComponent(coordsParam)}&transfers=${routeTransfers.join(",")}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Route geometry request failed.");
        const result = (await response.json()) as RouteResultShape & { success?: boolean };
        if (!result || !Array.isArray(result.segments) || result.segments.length === 0) {
          throw new Error("No route geometry returned.");
        }
        if (cancelled) return;
        drawRoute(result.segments);
        fitAll();
        setRoutingStatus(result.status);
        try {
          window.sessionStorage.setItem(
            cacheKey,
            JSON.stringify({ segments: result.segments, status: result.status }),
          );
        } catch {
          // Cache full or unavailable — the route still renders.
        }
      } catch (routingError) {
        if (routingError instanceof Error && routingError.name === "AbortError") return;
        if (!cancelled) setRoutingStatus("fallback");
      }
    }

    void loadRoadGeometry();
      } catch {
        if (!cancelled) {
          setError(true);
          setReady(false);
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
      routeRequest.current?.abort();
      routeRequest.current = null;
      resizeObserver?.disconnect();
      map.current?.remove();
      map.current = null;
      markers.current = {};
      routeLayer.current = null;
      routeBounds.current = null;
    };
    // Rebuild only when the stop set itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopsKey]);

  useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance) return;

    // Highlight the pin group containing the active day.
    Object.values(markers.current).forEach((marker) => {
      const el = marker.getElement();
      const pin = el?.querySelector(".bahari-route-pin");
      pin?.classList.toggle("is-active", false);
    });

    if (activeDay == null) {
      if (routeBounds.current && routeBounds.current.isValid()) {
        if (groups.length === 1) {
          mapInstance.setView(groups[0].coords, 9);
        } else {
          mapInstance.fitBounds(routeBounds.current, { padding: [48, 48], maxZoom: 9 });
        }
      }
      return;
    }

    const group = groups.find((candidate) => candidate.days.includes(activeDay));
    if (!group) return;
    const marker = markers.current[group.key];
    if (marker) {
      const el = marker.getElement();
      el?.querySelector(".bahari-route-pin")?.classList.add("is-active");
      mapInstance.flyTo(group.coords, 10, { duration: 0.65 });
      marker.openPopup();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDay, stopsKey]);

  const statusText =
    routingStatus === "road"
      ? copy.statusRoad
      : routingStatus === "partial"
        ? copy.statusPartial
        : routingStatus === "loading"
          ? copy.statusLoading
          : copy.statusFallback;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-card">
      <style jsx global>{`
        .bahari-route-pin-wrap { background: transparent; border: 0; }
        .bahari-route-pin {
          display: flex; width: 30px; height: 30px; align-items: center; justify-content: center;
          border: 2px solid white; border-radius: 999px; background: hsl(var(--foreground)); color: white;
          font-weight: 600; font-size: 11px; box-shadow: 0 2px 8px hsl(var(--foreground) / .2);
        }
        .bahari-route-pin--endpoint {
          width: 36px; height: 36px; background: hsl(var(--primary)); font-size: 12px;
        }
        .bahari-route-pin.is-active { background: hsl(var(--primary)); transform: scale(1.18); }
        .leaflet-container { width: 100%; background: hsl(var(--secondary)); z-index: 0; }
        .leaflet-container .leaflet-tile,
        .leaflet-container .leaflet-tile-container img { max-width: none !important; max-height: none !important; }
        .leaflet-container img { max-width: none !important; }
        .leaflet-control-attribution { font-size: 7px !important; line-height: 1.15 !important; background: hsl(var(--background) / .55) !important; color: hsl(var(--muted-foreground)) !important; box-shadow: none !important; padding: 0 2px !important; }
        .leaflet-control-attribution a { color: hsl(var(--muted-foreground)) !important; text-decoration: none !important; }
        .bahari-route-popup { line-height: 1.6; min-width: 150px; }
        .bahari-route-popup-button { display: inline-block; margin-top: 7px; color: hsl(var(--foreground)); font-weight: 700; cursor: pointer; }
      `}</style>
      <div className="relative">
        <div
          ref={element}
          role="application"
          aria-label={copy.ariaLabel.replace("{title}", safariTitle)}
          className="h-[360px] w-full sm:h-[480px]"
        />
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/90 text-sm text-muted-foreground" role="status">
            {copy.loading}
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface p-6 text-center text-sm text-muted-foreground">
            <strong>{copy.errorTitle}</strong>
            <span>{copy.errorBody}</span>
          </div>
        )}
      </div>
      {/* Strings come from the i18n catalogue; keep the DOM auto-translator
          from reverting dynamic status text to its first-rendered value. */}
      <div data-no-auto-translate="true" className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span>{copy.legend}</span>
        <span>{statusText}</span>
      </div>
    </div>
  );
}

type RouteResultShape = { segments: RouteSegment[]; status: RoutingStatus };
