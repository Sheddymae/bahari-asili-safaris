'use client';

import { useEffect, useMemo, useState } from 'react';
import { Building2, MapPin } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { SafariAccommodation, SafariAccommodationRole } from '@/lib/accommodation-types';
import { getAccommodationI18n, type AccommodationI18n } from '@/lib/accommodation-i18n';
import LodgeGallery from '@/components/LodgeGallery';

interface SafariAccommodationSectionProps {
  safariSlug: string;
  /** Lodge names from the static safari catalogue (may include generic placeholders). */
  lodges: string[];
  initialAccommodations: SafariAccommodation[];
  initialLocale: string;
}

const normalizeName = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

function roleLabel(role: SafariAccommodationRole, labels: AccommodationI18n): string {
  if (role === 'alternative') return labels.roleAlternative;
  if (role === 'premium_upgrade') return labels.rolePremiumUpgrade;
  return labels.roleIncluded;
}

/**
 * "Where You'll Stay" section on the safari detail page.
 *
 * Accommodation records are matched to the itinerary's lodge names so every
 * safari keeps showing every name it already advertised. Matched lodges become
 * cards with role, location and their verified photo gallery (if any); names
 * without a database record (generic placeholders like "Samburu lodge/camp")
 * stay as plain chips exactly as before.
 */
export default function SafariAccommodationSection({
  safariSlug,
  lodges,
  initialAccommodations,
  initialLocale,
}: SafariAccommodationSectionProps) {
  const { locale } = useLanguage();
  const labels = getAccommodationI18n(locale);
  const [accommodations, setAccommodations] = useState<SafariAccommodation[]>(initialAccommodations);

  useEffect(() => {
    setAccommodations(initialAccommodations);
  }, [initialAccommodations]);

  useEffect(() => {
    if (locale === initialLocale) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    fetch(
      `/api/accommodations?safari=${encodeURIComponent(safariSlug)}&locale=${encodeURIComponent(locale)}`,
      { signal: controller.signal },
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!active || !data?.success || !Array.isArray(data.accommodations)) return;
        setAccommodations(data.accommodations as SafariAccommodation[]);
      })
      .catch(() => {})
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [safariSlug, locale, initialLocale]);

  const { matched, unmatched } = useMemo(() => {
    const byName = new Map<string, SafariAccommodation>();
    for (const item of accommodations) {
      byName.set(normalizeName(item.accommodation.name), item);
    }
    const used = new Set<string>();
    const matchedItems: SafariAccommodation[] = [];
    const unmatchedNames: string[] = [];
    for (const lodge of lodges) {
      const link = byName.get(normalizeName(lodge));
      if (link) {
        if (!used.has(link.id)) {
          used.add(link.id);
          matchedItems.push(link);
        }
      } else if (!unmatchedNames.includes(lodge)) {
        unmatchedNames.push(lodge);
      }
    }
    // Any linked lodge not present in the static lodges array (added via admin)
    // is still shown, so database edits are never hidden.
    for (const link of accommodations) {
      if (!used.has(link.id)) {
        used.add(link.id);
        matchedItems.push(link);
      }
    }
    return { matched: matchedItems, unmatched: unmatchedNames };
  }, [accommodations, lodges]);

  if (matched.length === 0 && unmatched.length === 0) return null;

  return (
    <section className="mt-10 rounded-xl border border-border bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-1.5">
        <Building2 className="h-4 w-4 text-teal" aria-hidden="true" />
        <h2 className="font-sans text-lg font-semibold text-foreground">{labels.title}</h2>
      </div>

      {matched.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {matched.map((item) => {
            const location = item.accommodation.destination || item.accommodation.park;
            const description =
              item.accommodation.shortDescription || item.accommodation.description;
            return (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-warm p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-sans text-base font-semibold text-foreground">
                      {item.accommodation.name}
                    </h3>
                    {location && (
                      <p className="mt-1 flex items-center gap-1 font-sans text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                        {location}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-white px-2.5 py-1 font-sans text-xs font-semibold text-foreground">
                    {roleLabel(item.role, labels)}
                  </span>
                </div>
                {description && (
                  <p className="font-sans text-sm leading-relaxed text-foreground">{description}</p>
                )}
                <LodgeGallery
                  images={item.images}
                  lodgeName={item.accommodation.name}
                  labels={labels}
                />
              </li>
            );
          })}
        </ul>
      )}

      {unmatched.length > 0 && (
        <div className={matched.length > 0 ? 'mt-4' : undefined}>
          {matched.length > 0 && (
            <p className="mb-2 font-sans text-sm font-medium text-muted-foreground">
              {labels.otherLodges}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {unmatched.map((lodge) => (
              <span
                key={lodge}
                className="rounded-lg border border-border bg-warm px-3 py-1.5 font-sans text-sm text-foreground"
              >
                {lodge}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
