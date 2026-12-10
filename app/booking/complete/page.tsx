import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ReservationLookup from './ReservationLookup';

export const metadata: Metadata = {
  title: 'Your reservation',
  description: 'View the status, payments and documents for your Bahari Asili Safaris booking.',
  robots: { index: false, follow: false },
};

interface CompletePageProps {
  searchParams: Promise<{ ref?: string; email?: string; status?: string }>;
}

export default async function BookingCompletePage({ searchParams }: CompletePageProps) {
  const params = await searchParams;
  const ref = String(params.ref || '').trim();
  const email = String(params.email || '').trim();
  const status = String(params.status || '').trim();

  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] bg-background px-4 py-16 md:py-24">
        <ReservationLookup initialRef={ref} initialEmail={email} paymentStatus={status} />
      </main>
      <Footer />
    </>
  );
}
