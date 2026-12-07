'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, Users, CalendarDays, ChevronDown, MessageCircle, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { trackConversion } from '@/components/Analytics';
import { whatsappHref } from '@/lib/contact-info';
import { useHomeCopy } from '@/components/home/useHomeCopy';
import HeroSlideshow from './HeroSlideshow';
import type { HeroBookingSelection } from './HeroBookingModal';

const locations = ['Tsavo East, Kenya', 'Masai Mara, Kenya', 'Amboseli, Kenya', 'Taita Hills, Kenya', 'Lake Nakuru, Kenya', 'Tsavo West, Kenya', 'Watamu Beach', 'Lamu Island'];

export default function HeroSection({ onBook }: { onBook: (selection: HeroBookingSelection) => void }) {
  const { t, locale } = useLanguage();
  const { c } = useHomeCopy();
  const [location, setLocation] = useState('');
  const [people, setPeople] = useState('2');
  const [date, setDate] = useState('');
  const [isLocOpen, setIsLocOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0, width: 0 });
  const locationButtonRef = useRef<HTMLButtonElement>(null);

  const displayDate = date
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00`))
    : null;

  useEffect(() => {
    const id = window.setTimeout(() => setMounted(true), 250);
    return () => window.clearTimeout(id);
  }, []);

  const updateMenuPosition = useCallback(() => {
    const button = locationButtonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    setMenuPosition({ top: rect.bottom + 6, left: rect.left, width: rect.width });
  }, []);

  useEffect(() => {
    if (!isLocOpen) return;
    updateMenuPosition();
    const handlePosition = () => updateMenuPosition();
    window.addEventListener('resize', handlePosition);
    window.addEventListener('scroll', handlePosition, true);
    return () => {
      window.removeEventListener('resize', handlePosition);
      window.removeEventListener('scroll', handlePosition, true);
    };
  }, [isLocOpen, updateMenuPosition]);

  useEffect(() => {
    if (!isLocOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsLocOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isLocOpen]);

  const getSelection = useCallback((): HeroBookingSelection => ({
    destination: location,
    adults: Math.min(30, Math.max(1, Number.parseInt(people, 10) || 1)),
    arrivalDate: date,
  }), [date, location, people]);

  const handlePlanClick = useCallback(() => {
    trackConversion('booking_started', { location: 'hero' });
    onBook(getSelection());
  }, [getSelection, onBook]);

  const handleBookClick = useCallback(() => {
    trackConversion('booking_started', { location: 'hero_quick_start' });
    onBook(getSelection());
  }, [getSelection, onBook]);

  const dropdown = isLocOpen && typeof document !== 'undefined'
    ? createPortal(
        <div className="fixed z-[10000] max-h-72 overflow-y-auto rounded-xl border border-border bg-white shadow-2xl" style={{ top: menuPosition.top, left: menuPosition.left, width: menuPosition.width }} role="listbox" aria-label={t.bookingOverlay.selectDest}>
          {locations.map((loc) => (
            <button key={loc} type="button" role="option" aria-selected={location === loc} onClick={() => { setLocation(loc); setIsLocOpen(false); }} className="block w-full border-b border-border px-4 py-3 text-left font-sans text-sm text-foreground transition-colors last:border-0 hover:bg-surface hover:text-foreground">
              {loc}
            </button>
          ))}
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <HeroSlideshow>
        <div className="relative z-20 flex min-h-screen flex-col items-center justify-center px-4 pb-28 pt-24 text-center sm:px-6 sm:pb-56 sm:pt-28">
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center">
            <h1 className="font-sans text-balance text-white drop-shadow-xl" style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: 600, lineHeight: 1.04, letterSpacing: '-0.03em' }}>
              {c.hero.title}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl font-sans text-base leading-7 text-white/95 drop-shadow-md sm:text-lg">
              {c.hero.subtitle}
            </p>
            <div className="mx-auto mt-8 flex w-full max-w-lg flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
              <a
                href="/build-your-safari"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-accent px-8 py-3.5 font-sans font-semibold text-white transition-all hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                {c.hero.plan} <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
              </a>
              <a
                href={whatsappHref(c.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackConversion('whatsapp_clicked', { location: 'hero' })}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-8 py-3.5 font-sans font-semibold text-primary-foreground transition-all hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <MessageCircle className="h-5 w-5 text-primary-foreground" aria-hidden="true" />
                {c.hero.whatsapp}
              </a>
            </div>
          </div>
        </div>

        <div className={(mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0') + ' absolute bottom-6 left-1/2 z-30 hidden w-full -translate-x-1/2 px-4 transition-all duration-300 sm:block sm:bottom-8 sm:px-6'} style={{ pointerEvents: mounted ? 'auto' : 'none' }}>
          <div className="mx-auto flex max-w-5xl flex-col items-stretch gap-2 rounded-xl border border-border bg-white p-3 shadow-xl sm:flex-row sm:items-center sm:p-4">
            <div className="relative min-w-0 flex-1">
              <button ref={locationButtonRef} type="button" aria-haspopup="listbox" aria-expanded={isLocOpen} onClick={() => { if (!isLocOpen) updateMenuPosition(); setIsLocOpen((open) => !open); }} className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <MapPin className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block font-sans text-xs font-medium text-muted-foreground">{t.hero.location}</span>
                  <span className={'block truncate font-sans text-sm ' + (location ? 'font-medium text-foreground' : 'text-muted-foreground')}>{location || t.bookingOverlay.selectDest}</span>
                </span>
                <ChevronDown className={'h-3.5 w-3.5 flex-shrink-0 text-muted-foreground transition-transform ' + (isLocOpen ? 'rotate-180' : '')} />
              </button>
            </div>

            <div className="hidden h-10 w-px self-center bg-muted sm:block" />

            <label className="min-w-0 flex-1">
              <span className="flex items-center gap-2 rounded-xl px-4 py-3 transition-colors hover:bg-surface">
                <Users className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block font-sans text-xs font-medium text-muted-foreground">{t.hero.people}</span>
                  <input type="number" min="1" max="30" value={people} onChange={(e) => setPeople(e.target.value)} className="w-full border-none bg-transparent font-sans text-sm font-medium text-foreground outline-none" aria-label={t.hero.people} />
                </span>
              </span>
            </label>

            <div className="hidden h-10 w-px self-center bg-muted sm:block" />

            <label className="relative min-w-0 flex-1 cursor-pointer">
              <span className="flex items-center gap-2 rounded-xl px-4 py-3 transition-colors hover:bg-surface focus-within:ring-2 focus-within:ring-ring">
                <CalendarDays className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block font-sans text-xs font-medium text-muted-foreground">{t.hero.date}</span>
                  <span className={'block truncate font-sans text-sm ' + (displayDate ? 'text-foreground' : 'text-muted-foreground')}>
                    {displayDate || t.hero.date}
                  </span>
                </span>
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* not supported */ } }}
                className="absolute inset-0 h-full w-full cursor-pointer rounded-xl opacity-0"
                aria-label={t.hero.date}
              />
            </label>

            <button
              type="button"
              onClick={handleBookClick}
              className="whitespace-nowrap px-8 py-3.5 font-sans font-semibold bg-accent text-white rounded-full hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-accent transition-all"
            >
              {t.hero.planThisTrip}
            </button>
          </div>
        </div>
      </HeroSlideshow>
      {dropdown}
    </>
  );
}
