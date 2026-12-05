'use client';

import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import { LionWithJeepLoader } from '@/components/loading';

export default function BookingPageClient({ selectedTour }: { selectedTour: string }) {
  const router = useRouter();

  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] bg-background px-4 py-24">
        <div className="mx-auto max-w-3xl">
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 pt-20">
            <LionWithJeepLoader />
            <p className="font-sans text-sm text-muted-foreground">Preparing your booking form…</p>
          </div>
        </div>
      </main>
      <Footer />
      <BookingModal isOpen onClose={() => router.push('/')} selectedTour={selectedTour} />
    </>
  );
}
