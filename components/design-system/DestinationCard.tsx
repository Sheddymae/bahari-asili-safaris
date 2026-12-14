import Image from 'next/image';
import Link from 'next/link';

import { cn } from '@/lib/utils';

export interface DestinationCardProps {
  href: string;
  image: string;
  imageAlt: string;
  name: string;
  /** Small line above the name, e.g. "Travel to". */
  kicker?: string;
  sizes?: string;
  className?: string;
}

/**
 * Full-bleed photo tile used for destinations. One link, one job: open the
 * destination guide. The scrim keeps the white label readable on any photo.
 */
export function DestinationCard({
  href,
  image,
  imageAlt,
  name,
  kicker,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  className,
}: DestinationCardProps) {
  return (
    <Link
      href={href}
      prefetch
      className={cn(
        'group relative flex min-h-[13rem] flex-col justify-end overflow-hidden rounded-2xl border border-border bg-surface p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        className,
      )}
    >
      <Image
        src={image}
        alt={imageAlt}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.03]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
      />
      <div className="relative">
        {kicker ? (
          <span className="block font-sans text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-white">
            {kicker}
          </span>
        ) : null}
        <span className="mt-1 block font-sans text-xl font-semibold leading-tight text-white sm:text-2xl">
          {name}
        </span>
      </div>
    </Link>
  );
}
