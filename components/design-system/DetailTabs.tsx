'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type DetailTab = {
  /** Used as the URL hash (#id) and as the DOM id of the panel. */
  id: string;
  label: string;
  content: ReactNode;
  /** Extra hashes that should open this tab (e.g. legacy anchors like #cost, #faq). */
  aliases?: string[];
  /**
   * When true the panel is only mounted after its first visit (use for heavy
   * content such as maps). Other panels are always in the DOM so search
   * engines and screen readers can still read them.
   */
  mountOnVisit?: boolean;
  /** Drops the tab entirely, e.g. no pricing record. */
  hidden?: boolean;
};

/**
 * Tabbed content area for safari and excursion pages.
 *
 * - One panel visible at a time, so the page never becomes a long scroll.
 * - Tab state is mirrored to the URL hash, so tabs are linkable and the old
 *   in-page anchors (#pricing, #faq, ...) keep working.
 * - Inactive panels stay in the DOM (`hidden`) for SEO, except `mountOnVisit`.
 * - WAI-ARIA tabs pattern with arrow/Home/End keyboard support.
 */
export function DetailTabs({
  tabs,
  label,
  className,
  onChange,
}: {
  tabs: DetailTab[];
  label: string;
  className?: string;
  onChange?: (id: string) => void;
}) {
  const visibleTabs = tabs.filter((tab) => !tab.hidden);
  const [active, setActive] = useState(visibleTabs[0]?.id ?? '');
  const [visited, setVisited] = useState<Set<string>>(() => new Set([visibleTabs[0]?.id ?? '']));
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabsKey = visibleTabs.map((tab) => tab.id).join('|');

  const resolveHash = useCallback(
    (hash: string) => {
      const clean = hash.replace(/^#/, '');
      if (!clean) return null;
      const direct = visibleTabs.find((tab) => tab.id === clean);
      if (direct) return direct.id;
      return visibleTabs.find((tab) => tab.aliases?.includes(clean))?.id ?? null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tabsKey],
  );

  const select = useCallback(
    (id: string, opts: { updateHash?: boolean; scroll?: boolean } = {}) => {
      const { updateHash = true, scroll = false } = opts;
      setActive(id);
      setVisited((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
      onChange?.(id);
      if (updateHash && typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#${id}`);
      }
      if (scroll && rootRef.current) {
        const top = rootRef.current.getBoundingClientRect().top + window.scrollY - 72;
        if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
      }
    },
    [onChange],
  );

  // Open the tab named in the URL on load, and follow hash changes.
  useEffect(() => {
    const apply = () => {
      const hash = window.location.hash.replace(/^#/, '');
      const id = resolveHash(hash);
      if (!id) return;
      select(id, { updateHash: false });
      // Legacy/inner anchors (#cost, #faq...) open their tab, then scroll to the section.
      if (hash !== id) {
        requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: 'start' }));
      }
    };
    apply();
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, [resolveHash, select]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = visibleTabs.findIndex((tab) => tab.id === active);
    if (index < 0) return;
    const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    let next = index;
    if (event.key === 'ArrowRight') next = index + (isRtl ? -1 : 1);
    else if (event.key === 'ArrowLeft') next = index + (isRtl ? 1 : -1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = visibleTabs.length - 1;
    else return;
    event.preventDefault();
    next = (next + visibleTabs.length) % visibleTabs.length;
    const id = visibleTabs[next].id;
    select(id, { scroll: true });
    tabRefs.current[id]?.focus();
  };

  // Keep the active tab visible in the horizontally scrolling tab bar.
  useEffect(() => {
    tabRefs.current[active]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [active]);

  return (
    <div ref={rootRef} className={className}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="sticky top-16 z-30 -mx-4 flex gap-1 overflow-x-auto border-b border-border bg-white/95 px-4 backdrop-blur [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {visibleTabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={tab.id}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id, { scroll: true })}
              className={cn(
                'relative inline-flex min-h-12 shrink-0 items-center px-4 font-sans text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                selected ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-x-3 bottom-0 h-0.5 rounded-full transition-colors',
                  selected ? 'bg-teal' : 'bg-transparent',
                )}
              />
            </button>
          );
        })}
      </div>

      <div className="pt-6 sm:pt-8">
        {visibleTabs.map((tab) => {
          const selected = tab.id === active;
          const mount = !tab.mountOnVisit || visited.has(tab.id);
          return (
            <div
              key={tab.id}
              id={tab.id}
              role="tabpanel"
              aria-labelledby={`tab-${tab.id}`}
              hidden={!selected}
              tabIndex={0}
              className="scroll-mt-32 focus-visible:outline-none"
            >
              {mount ? tab.content : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
