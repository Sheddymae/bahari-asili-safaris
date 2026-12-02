'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';

import { useLanguage } from '@/contexts/LanguageContext';

const STORAGE_PREFIX = 'bahari-fallback-note-dismissed:';

/** Internal/app areas where the customer-facing language notice does not apply. */
const EXCLUDED_PREFIXES = ['/admin', '/auth', '/dashboard', '/account', '/login', '/signup'];

/**
 * Single, layout-level notice shown once for non-English locales when the page
 * content is only available in English. Replaces the per-component strings that
 * were previously injected into unrelated UI (cookie banner, nav buttons, …).
 *
 * Dismissal is per session and per path, so moving to another page shows the
 * notice again (the condition still applies) without nagging on the same page.
 */
export function FallbackLanguageBanner() {
  const { locale, t } = useLanguage();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(true);
  const [mounted, setMounted] = useState(false);

  const note = t?.legal?.englishOnlyNote ?? '';
  const isExcludedPath = Boolean(pathname && EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix)));
  const visible = mounted && locale !== 'en' && !isExcludedPath && note.trim().length > 0 && !dismissed;

  useEffect(() => {
    setMounted(true);
    if (locale === 'en' || !pathname) {
      setDismissed(true);
      return;
    }
    try {
      setDismissed(window.sessionStorage.getItem(`${STORAGE_PREFIX}${pathname}`) === '1');
    } catch {
      setDismissed(false);
    }
  }, [locale, pathname]);

  const dismiss = () => {
    setDismissed(true);
    try {
      if (pathname) window.sessionStorage.setItem(`${STORAGE_PREFIX}${pathname}`, '1');
    } catch {
      /* sessionStorage can be unavailable; dismissal still applies for this render */
    }
  };

  if (!visible) return null;

  return (
    <div
      data-no-auto-translate="true"
      className="relative z-[60] border-b border-border bg-surface"
      role="region"
      aria-label={note}
    >
      <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-3 sm:items-center sm:px-6 lg:px-8">
        <p className="min-w-0 flex-1 font-sans text-sm leading-6 text-foreground">{note}</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss notice"
          className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
