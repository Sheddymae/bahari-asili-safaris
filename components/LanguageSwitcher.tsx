'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { useLanguage } from '@/contexts/LanguageContext';
import type { Locale } from '@/lib/i18n';
import { localizedPath } from '@/lib/i18n-routing';

type LanguageOption = {
  code: Locale;
  native: string;
  flag: string;
};

// Established selector order and flag mapping. These are proper nouns, not
// translatable copy; the control label comes from t.nav.switchLanguage.
const LANGUAGES: LanguageOption[] = [
  { code: 'de', native: 'Deutsch', flag: 'de' },
  { code: 'fr', native: 'Français', flag: 'fr' },
  { code: 'it', native: 'Italiano', flag: 'it' },
  { code: 'en', native: 'English', flag: 'gb' },
  { code: 'sw', native: 'Kiswahili', flag: 'ke' },
  { code: 'ar', native: 'العربية', flag: 'sa' },
  { code: 'zh', native: '中文', flag: 'cn' },
  { code: 'es', native: 'Español', flag: 'es' },
];

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export default function LanguageSwitcher({ tone = 'dark' }: { tone?: 'light' | 'dark' }) {
  const { locale, setLocale, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => {
    const index = LANGUAGES.findIndex((language) => language.code === locale);
    return index >= 0 ? index : 0;
  });

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingFocusRef = useRef(false);

  const current = LANGUAGES[activeIndex] || LANGUAGES[0];

  useEffect(() => {
    const index = LANGUAGES.findIndex((language) => language.code === locale);
    if (index >= 0) setActiveIndex(index);
  }, [locale]);

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      clearHoverTimer();
      setOpen(false);
      if (restoreFocus) triggerRef.current?.focus();
    },
    [clearHoverTimer]
  );

  const openMenu = useCallback(
    (focusSelected = false) => {
      clearHoverTimer();
      pendingFocusRef.current = focusSelected;
      setOpen(true);
    },
    [clearHoverTimer]
  );

  useEffect(() => {
    if (!open || !pendingFocusRef.current) return;
    pendingFocusRef.current = false;
    optionRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  useEffect(() => clearHoverTimer, [clearHoverTimer]);

  const selectLanguage = useCallback(
    (code: Locale) => {
      setLocale(code);
      setOpen(false);
      const targetPath = localizedPath(window.location.pathname, code);
      window.location.assign(`${targetPath}${window.location.search}${window.location.hash}`);
    },
    [setLocale]
  );

  const moveActive = useCallback((nextIndex: number) => {
    const bounded = (nextIndex + LANGUAGES.length) % LANGUAGES.length;
    setActiveIndex(bounded);
    optionRefs.current[bounded]?.focus();
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        closeMenu(true);
      }
      return;
    }
    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      if (!open) {
        openMenu(true);
        return;
      }
      if (event.key === 'Home') moveActive(0);
      else if (event.key === 'End') moveActive(LANGUAGES.length - 1);
      else moveActive(activeIndex + (event.key === 'ArrowDown' ? 1 : -1));
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  };

  const handleMouseLeave = () => {
    hoverTimerRef.current = setTimeout(() => {
      if (wrapperRef.current && !wrapperRef.current.contains(document.activeElement)) setOpen(false);
    }, 140);
  };

  const triggerTone =
    tone === 'light'
      ? `text-white hover:bg-white/15 focus-visible:ring-white`
      : `text-foreground hover:bg-surface`;

  return (
    <div
      ref={wrapperRef}
      data-no-auto-translate="true"
      className="relative z-[70] shrink-0"
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      onMouseEnter={() => openMenu(false)}
      onMouseLeave={handleMouseLeave}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? 'navbar-language-options' : undefined}
        aria-label={`${t.nav.switchLanguage}: ${current.native}`}
        onClick={() => (open ? closeMenu() : openMenu(true))}
        className={`inline-flex h-11 min-w-[76px] items-center justify-center gap-2 rounded-full border border-current/15 px-3 text-sm font-semibold transition-colors motion-reduce:transition-none ${FOCUS_RING} ${triggerTone}`}
      >
        <span
          className={`fi fi-${current.flag} fis h-[22px] w-[22px] overflow-hidden rounded-full`}
          aria-hidden="true"
        />
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">{current.code}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform motion-reduce:transition-none ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="navbar-language-options"
          role="listbox"
          aria-label={t.nav.switchLanguage}
          className="absolute end-0 top-full z-[80] mt-2 max-h-[min(65dvh,26rem)] w-56 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card p-2 shadow-[0_16px_40px_rgba(0,0,0,0.18)]"
        >
          {LANGUAGES.map((language, index) => {
            const selected = language.code === locale;
            return (
              <button
                key={language.code}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                role="option"
                aria-selected={selected}
                tabIndex={index === activeIndex ? 0 : -1}
                onClick={() => selectLanguage(language.code)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-start font-sans text-sm transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selected
                    ? 'bg-surface font-semibold text-foreground'
                    : 'text-foreground hover:bg-surface focus-visible:bg-surface'
                }`}
              >
                <span
                  className={`fi fi-${language.flag} fis h-5 w-5 shrink-0 overflow-hidden rounded-full`}
                  aria-hidden="true"
                />
                <span className="flex-1">{language.native}</span>
                {selected && <Check className="h-4 w-4" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
