'use client';

import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'bahari-wishlist';

/**
 * Saved packages live in localStorage and are read through useSyncExternalStore
 * so every card on the page stays in sync without context or re-fetching.
 *
 * The store is module-level and defensive: private browsing, blocked storage and
 * malformed JSON all degrade to an in-memory list instead of throwing.
 */
const EMPTY: string[] = [];

let listeners = new Set<() => void>();
let cache: string[] = EMPTY;
let rawCache: string | null = null;
let primed = false;
let memoryOnly: string[] | null = null;
let storageUsable: boolean | null = null;

function canUseStorage(): boolean {
  if (storageUsable !== null) return storageUsable;
  if (typeof window === 'undefined') return false;
  try {
    const probe = `${STORAGE_KEY}:probe`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    storageUsable = true;
  } catch {
    storageUsable = false;
  }
  return storageUsable;
}

function readRaw(): string | null {
  if (!canUseStorage()) return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    storageUsable = false;
    return null;
  }
}

function parse(raw: string | null): string[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    const clean = value.filter((id): id is string => typeof id === 'string' && id.length > 0);
    return clean.length ? clean : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): string[] {
  if (typeof window === 'undefined') return EMPTY;
  if (!canUseStorage()) return memoryOnly ?? EMPTY;

  const raw = readRaw();
  if (!primed || raw !== rawCache) {
    rawCache = raw;
    cache = parse(raw);
    primed = true;
  }
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    // Another tab changed the list: force the next snapshot to re-read storage.
    primed = false;
    listener();
  };

  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

export interface Wishlist {
  ids: string[];
  isSaved: (href: string) => boolean;
  toggle: (href: string) => void;
}

export function useWishlist(): Wishlist {
  const ids = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);

  const isSaved = useCallback((href: string) => ids.includes(href), [ids]);

  const toggle = useCallback((href: string) => {
    if (!href) return;
    const current = getSnapshot();
    const next = current.includes(href) ? current.filter((id) => id !== href) : [...current, href];

    cache = next;
    primed = true;

    const serialised = JSON.stringify(next);
    if (canUseStorage()) {
      try {
        window.localStorage.setItem(STORAGE_KEY, serialised);
        rawCache = serialised;
      } catch {
        storageUsable = false;
        memoryOnly = next;
        rawCache = null;
      }
    } else {
      memoryOnly = next;
      rawCache = null;
    }

    emit();
  }, []);

  return { ids, isSaved, toggle };
}
