'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { AccommodationImage } from '@/lib/accommodation-types';
import { formatAccommodationLabel, type AccommodationI18n } from '@/lib/accommodation-i18n';

/**
 * Verified photo gallery for one lodge.
 *
 * Only images whose verification_status is 'verified' are rendered. The API
 * already filters to verified images (RLS and service layer), and the filter
 * here is a second line of defence so an unverified/generic image can never
 * appear under a lodge name.
 */
export default function LodgeGallery({
  images,
  lodgeName,
  labels,
}: {
  images: AccommodationImage[];
  lodgeName: string;
  labels: Pick<
    AccommodationI18n,
    'galleryLabel' | 'openPhoto' | 'closeGallery' | 'previousPhoto' | 'nextPhoto' | 'photoCredit'
  >;
}) {
  const verified = images.filter(
    (image) => image.verificationStatus === 'verified' && Boolean(image.publicUrl),
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const close = useCallback(() => setActiveIndex(null), []);
  const showPrev = useCallback(
    () =>
      setActiveIndex((current) =>
        current === null ? null : (current - 1 + verified.length) % verified.length,
      ),
    [verified.length],
  );
  const showNext = useCallback(
    () =>
      setActiveIndex((current) =>
        current === null ? null : (current + 1) % verified.length,
      ),
    [verified.length],
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowLeft') showPrev();
      if (event.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeIndex, close, showPrev, showNext]);

  if (verified.length === 0) return null;

  const active = activeIndex === null ? null : verified[activeIndex] ?? null;
  const galleryAriaLabel = formatAccommodationLabel(labels.galleryLabel, { name: lodgeName });

  return (
    <div>
      <ul
        aria-label={galleryAriaLabel}
        className={verified.length === 1 ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'}
      >
        {verified.map((image, index) => (
          <li key={image.id}>
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={formatAccommodationLabel(labels.openPhoto, { name: lodgeName })}
              className="group relative block w-full overflow-hidden rounded-lg border border-border bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span className={verified.length === 1 ? 'relative block aspect-[16/10]' : 'relative block aspect-[4/3]'}>
                <Image
                  src={image.publicUrl}
                  alt={image.altText?.trim() ? image.altText : lodgeName}
                  fill
                  loading="lazy"
                  sizes={
                    verified.length === 1
                      ? '(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw'
                      : '(min-width: 1024px) 190px, (min-width: 640px) 25vw, 50vw'
                  }
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </span>
            </button>
          </li>
        ))}
      </ul>

      {active && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-4 backdrop-blur-sm"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-label={galleryAriaLabel}
        >
          <button
            ref={closeButtonRef}
            type="button"
            data-no-glow
            onClick={close}
            aria-label={labels.closeGallery}
            className="absolute end-4 top-4 z-10 rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-7 w-7" aria-hidden="true" />
          </button>

          {verified.length > 1 && (
            <button
              type="button"
              data-no-glow
              onClick={(event) => {
                event.stopPropagation();
                showPrev();
              }}
              aria-label={labels.previousPhoto}
              className="absolute start-2 z-10 rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:start-6"
            >
              <ChevronLeft className="h-8 w-8" aria-hidden="true" />
            </button>
          )}

          <div
            className="flex w-full max-w-4xl flex-col items-center gap-3"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative h-[65vh] w-full">
              <Image
                src={active.publicUrl}
                alt={active.altText?.trim() ? active.altText : lodgeName}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>
            {(active.caption || active.credit || active.photographer) && (
              <div className="max-w-2xl text-center">
                {active.caption && (
                  <p className="font-sans text-sm text-white/90 sm:text-base">{active.caption}</p>
                )}
                {(active.credit || active.photographer) && (
                  <p className="mt-1 font-sans text-xs text-white/70">
                    {formatAccommodationLabel(labels.photoCredit, {
                      credit: active.credit || active.photographer || '',
                    })}
                  </p>
                )}
              </div>
            )}
          </div>

          {verified.length > 1 && (
            <button
              type="button"
              data-no-glow
              onClick={(event) => {
                event.stopPropagation();
                showNext();
              }}
              aria-label={labels.nextPhoto}
              className="absolute end-2 z-10 rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:end-6"
            >
              <ChevronRight className="h-8 w-8" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
