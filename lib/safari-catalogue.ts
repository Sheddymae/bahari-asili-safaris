export { safaris as coreSafaris, excursions, DEFAULT_INCLUDED, DEFAULT_EXCLUDED } from '@/lib/tours-data';
import { safaris as coreSafaris, applyItineraryLocationKeys } from '@/lib/tours-data';
import { safariCatalogueAdditions } from '@/lib/safari-catalogue-additions';
import { regionalSafaris } from '@/lib/regional-safaris';

// Public catalogue = existing products + new destination-based products.
// Existing IDs are preserved so historical bookings and URLs remain stable.
// Every itinerary day is stamped with a locale-independent locationKey so
// route-map stop resolution never depends on translated titles.
export const safaris = applyItineraryLocationKeys([
  ...coreSafaris,
  ...safariCatalogueAdditions,
  ...regionalSafaris,
]);
