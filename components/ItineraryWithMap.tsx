"use client";

import { useCallback, useMemo, useState } from "react";
import ItineraryTimeline from "@/components/ItineraryTimeline";
import SafariRouteMap from "@/components/SafariRouteMap";
import { useLanguage } from "@/contexts/LanguageContext";
import { locationByKey, type Stop } from "@/lib/kenya-safari-locations";

export default function ItineraryWithMap({
  stops,
  safariTitle,
  startKey,
  endKey,
}: {
  stops: Stop[];
  safariTitle: string;
  startKey?: string;
  endKey?: string;
}) {
  const { t } = useLanguage();
  const copy = t.routeMap;
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const [pinnedDay, setPinnedDay] = useState<number | null>(null);
  const activeDay = hoverDay ?? pinnedDay;
  const selectMapDay = useCallback((day: number | null) => setPinnedDay(day), []);
  const selectTimelineDay = useCallback(
    (day: number) => setPinnedDay((current) => (current === day ? null : day)),
    [],
  );

  // The map gets the day stops plus a start base pin (and an explicit end
  // base when the program defines one). The timeline only ever sees days.
  const mapStops = useMemo(() => {
    const result: Stop[] = [];
    const start = locationByKey(startKey ?? "watamu");
    const first = stops[0];
    if (start && first && first.locationKey !== start.key) {
      result.push({
        day: 0,
        kind: "start",
        title: start.name,
        location: start.name,
        coords: start.coords,
        locationKey: start.key,
      });
    }
    result.push(...stops);
    const last = stops[stops.length - 1];
    const end = locationByKey(endKey ?? null);
    if (end && last && end.key !== last.locationKey) {
      result.push({
        day: last.day + 1,
        kind: "end",
        title: end.name,
        location: end.name,
        coords: end.coords,
        locationKey: end.key,
      });
    }
    return result;
  }, [stops, startKey, endKey]);

  if (!stops.length) return null;

  return (
    <div className="mt-10 space-y-8">
      <section aria-labelledby="bahari-route-map-title">
        <div className="mb-4">
          <h2 id="bahari-route-map-title" className="font-poppins text-xl font-semibold text-foreground sm:text-2xl">
            {copy?.sectionTitle ?? "Explore your safari route"}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {copy?.sectionSubtitle ?? "Select a numbered marker or a day below to follow the route across Kenya."}
          </p>
        </div>
        <SafariRouteMap stops={mapStops} safariTitle={safariTitle} activeDay={activeDay} onSelectDay={selectMapDay} />
      </section>
      <section aria-labelledby="bahari-day-plan-title">
        <h2 id="bahari-day-plan-title" className="mb-4 font-poppins text-xl font-semibold text-foreground sm:text-2xl">
          {copy?.dayPlanTitle ?? "Your day-by-day itinerary"}
        </h2>
        <ItineraryTimeline stops={stops} activeDay={activeDay} pinnedDay={pinnedDay} onHoverDay={setHoverDay} onSelectDay={selectTimelineDay} />
      </section>
    </div>
  );
}
