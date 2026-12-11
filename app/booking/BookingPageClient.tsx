'use client';

import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import UnifiedBookingFlow from '@/components/booking/UnifiedBookingFlow';

export default function BookingPageClient({ selectedTour, selectedSeason }: { selectedTour: string; selectedSeason?: 'low' | 'high' }) {
  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] bg-background px-4 py-16 md:py-24">
        <UnifiedBookingFlow initialTour={selectedTour} initialSeason={selectedSeason} />
      </main>
      <Footer />
    </>
  );
}
