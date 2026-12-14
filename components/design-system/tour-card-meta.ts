import type { Excursion, Safari } from '@/lib/tours-data';
import { getTourCardI18n } from '@/lib/tour-card-i18n';

export type TourCardMetaIcon = 'clock' | 'activity' | 'age' | 'group' | 'private';

export interface TourCardMetaItem {
  icon: TourCardMetaIcon;
  label: string;
}

type SafariFacts = Pick<Safari, 'popular' | 'private' | 'activityLevel' | 'minimumAge'>;

type ExcursionFacts = Pick<Excursion, 'popular' | 'groupSize' | 'minimumAge'>;

/**
 * Card facts are derived from the catalogue only. A field that is missing simply
 * drops out, so no card ever shows an invented activity level, group size or age.
 */
export function safariCardMeta(safari: SafariFacts, locale: string): {
  badge?: string;
  meta: TourCardMetaItem[];
} {
  const copy = getTourCardI18n(locale);
  const meta: TourCardMetaItem[] = [];

  const level = safari.activityLevel;
  if (typeof level === 'number' && level >= 1) {
    meta.push({
      icon: 'activity',
      label: level <= 2 ? copy.easy : level === 3 ? copy.moderate : copy.active,
    });
  }

  if (typeof safari.minimumAge === 'number' && safari.minimumAge > 0) {
    meta.push({ icon: 'age', label: copy.minimumAge.replace('{age}', String(safari.minimumAge)) });
  }

  if (safari.private) {
    meta.push({ icon: 'private', label: copy.privateTour });
  }

  return { badge: safari.popular ? copy.popular : undefined, meta };
}

export function excursionCardMeta(excursion: ExcursionFacts, locale: string): {
  badge?: string;
  meta: TourCardMetaItem[];
} {
  const copy = getTourCardI18n(locale);
  const meta: TourCardMetaItem[] = [];

  if (excursion.groupSize) {
    meta.push({ icon: 'group', label: excursion.groupSize });
  }

  if (typeof excursion.minimumAge === 'number' && excursion.minimumAge > 0) {
    meta.push({ icon: 'age', label: copy.minimumAge.replace('{age}', String(excursion.minimumAge)) });
  }

  return { badge: excursion.popular ? copy.popular : undefined, meta };
}
