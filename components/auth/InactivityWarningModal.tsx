'use client';

import { useEffect, useRef } from 'react';
import { Clock3 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function InactivityWarningModal({ onStaySignedIn }: { onStaySignedIn: () => void }) {
  const { t } = useLanguage();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
    const previous = document.activeElement as HTMLElement | null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(document.querySelectorAll<HTMLElement>('[role="alertdialog"] button, [role="alertdialog"] a, [role="alertdialog"] input, [role="alertdialog"] [tabindex]:not([tabindex="-1"])')).filter(el => !el.hasAttribute('disabled'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-foreground/60 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-labelledby="inactivity-title" aria-describedby="inactivity-description" aria-live="assertive">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-border">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-foreground">
          <Clock3 className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 id="inactivity-title" className="text-center text-xl font-semibold text-foreground">{t.authSession.inactivityTitle}</h2>
        <p id="inactivity-description" className="mt-2 text-center text-sm leading-6 text-muted-foreground">{t.authSession.inactivityWarning}</p>
        <button ref={buttonRef} type="button" onClick={onStaySignedIn} className="mt-6 w-full rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          {t.authSession.staySignedIn}
        </button>
      </div>
    </div>
  );
}
