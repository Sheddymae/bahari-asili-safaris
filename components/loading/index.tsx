import { SafariJeepLoader } from './SafariJeepLoader';
import { BoardingPassLoader } from './BoardingPassLoader';
import { LionWithJeepLoader } from './LionWithJeepLoader';

export { SafariJeepLoader };
export { BoardingPassLoader };
export { LionWithJeepLoader };

/**
 * PageLoading — full-page loading skeleton with Bahari Asili Safaris branding.
 * Use as a page-level loading state while content fetches.
 */
export function PageLoading({ variant = 'lion-jeep' }: { variant?: 'lion-jeep' | 'safari-jeep' | 'boarding-pass' }) {
  const Loaders: Record<string, React.ComponentType<{ className?: string }>> = {
    'lion-jeep': LionWithJeepLoader,
    'safari-jeep': SafariJeepLoader,
    'boarding-pass': BoardingPassLoader,
  };
  const Loader = Loaders[variant] || LionWithJeepLoader;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 pt-20">
      <Loader />
      <p className="font-sans text-sm text-muted-foreground">Loading your Bahari Asili experience…</p>
    </div>
  );
}
