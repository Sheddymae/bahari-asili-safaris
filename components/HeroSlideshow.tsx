'use client';

import Image from 'next/image';
import { useEffect, useState, type ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

const SLIDE_DURATION_MS = 6000;
const FADE_DURATION_MS = 1200;

export default function HeroSlideshow({ children }: { children?: ReactNode }) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [hasReducedMotion, setHasReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setHasReducedMotion(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    const update = () => setIsPageVisible(document.visibilityState === 'visible');
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  const slides = [
    { src: '/images/hero/safari-adventure.webp', alt: t.hero.alt1 },
    { src: '/images/hero/amboseli-elephants.webp', alt: t.hero.alt2 },
    { src: '/images/hero/zanzibar-beach.webp', alt: t.hero.alt3 },
    { src: '/images/hero/luxury-safari-lodge.webp', alt: t.hero.alt4 },
  ];

  const isPaused = isHovered || isFocused || !isPageVisible || hasReducedMotion;

  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [isPaused, slides.length]);

  const visibleSlides = hasReducedMotion ? slides.slice(0, 1) : slides;

  return (
    <section
      id="home"
      className="relative isolate min-h-screen w-full overflow-hidden bg-foreground"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsFocused(false);
      }}
    >
      {visibleSlides.map((slide, index) => {
        const isActive = hasReducedMotion ? index === 0 : index === activeIndex;
        return (
          <Image
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            fill
            priority={index === 0}
            fetchPriority={index === 0 ? 'high' : undefined}
            quality={75}
            sizes="100vw"
            className="object-cover object-center"
            style={{
              opacity: isActive ? 1 : 0,
              transform: isActive && !hasReducedMotion ? 'scale(1.05)' : 'scale(1)',
              transition: hasReducedMotion
                ? 'none'
                : `opacity ${FADE_DURATION_MS}ms ease, transform ${SLIDE_DURATION_MS}ms linear`,
            }}
          />
        );
      })}

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-black/25" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/25 to-black/20" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/45 via-transparent to-transparent" />

      {children}

      {!hasReducedMotion && (
        <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 gap-1 sm:bottom-36" role="group" aria-label={t.hero.goToSlide}>
          {slides.map((slide, index) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`${t.hero.goToSlide} ${index + 1}: ${slide.alt}`}
              aria-current={activeIndex === index ? 'true' : undefined}
              className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full transition-colors ${activeIndex === index ? 'bg-primary' : 'bg-white/70'}`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
