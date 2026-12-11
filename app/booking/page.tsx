import BookingPageClient from './BookingPageClient';
import { safaris, excursions } from '@/lib/tours-data';

interface BookingPageProps {
  searchParams: Promise<{ tour?: string; program?: string; season?: 'low' | 'high' }>;
}

export default async function BookingPage({ searchParams }: BookingPageProps) {
  const { tour, program, season } = await searchParams;
  const tourId = String(program || tour || '').trim();
  const safari = safaris.find((item) => item.id === tourId);
  const excursion = excursions.find((item) => item.id === tourId);
  const selectedTour = safari?.name || excursion?.name || tourId || '';

  return <BookingPageClient selectedTour={selectedTour} selectedSeason={season === 'high' ? 'high' : season === 'low' ? 'low' : undefined} />;
}
