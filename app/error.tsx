'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Bahari Asili page error:', error);
  }, [error]);

  return (
    <main className="min-h-screen bg-surface px-6 py-20 flex items-center justify-center">
      <section className="max-w-xl text-center">
        <p className="text-sm font-semibold text-muted-foreground">Bahari Asili Safaris</p>
        <h1 className="mt-3 text-4xl font-semibold text-foreground">Something went wrong</h1>
        <p className="mt-4 text-muted-foreground leading-7">We could not load this page right now. Please try again, or return to the homepage if the problem continues.</p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={() => reset()} className="rounded-xl bg-foreground px-6 py-3 font-semibold text-background hover:bg-foreground">Try again</button>
          <Link href="/" className="rounded-xl border border-border bg-white px-6 py-3 font-semibold text-foreground hover:bg-surface">Back to homepage</Link>
        </div>
      </section>
    </main>
  );
}
