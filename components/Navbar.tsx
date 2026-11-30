'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, LogOut, Menu, Phone, User, X } from 'lucide-react';

import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import AuthModal from '@/components/AuthModal';
import LanguageSwitcher from '@/components/LanguageSwitcher';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)] focus-visible:ring-offset-2';
const FOCUS_RING_ON_DARK =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950';

const PLAN_HREF = '/build-your-safari';
const LOCALE_PREFIX = /^\/(?:en|it|fr|es|de|ar|zh|sw)(?=\/|$)/;

type Item = { label: string; href: string };
type AuthMode = 'signin' | 'signup';

const linkBase =
  'relative py-2 text-sm font-medium transition-colors motion-reduce:transition-none after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary after:transition-transform hover:after:scale-x-100 focus-visible:outline-none focus-visible:after:scale-x-100';

const menuItemBase =
  'flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 font-inter text-sm transition-colors motion-reduce:transition-none';

export default function Navbar() {
  const { t } = useLanguage();
  const { user, signOut, loading } = useAuth();
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [experiencesOpen, setExperiencesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authModal, setAuthModal] = useState<{ open: boolean; mode: AuthMode }>({
    open: false,
    mode: 'signin',
  });

  const experiencesRef = useRef<HTMLLIElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setExperiencesOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      setExperiencesOpen(false);
      setAccountOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (experiencesRef.current && !experiencesRef.current.contains(target)) {
        setExperiencesOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const primary = useMemo<Item[]>(
    () => [
      { label: t.nav.tours, href: '/tours' },
      { label: t.nav.destinations, href: '/destinations' },
    ],
    [t]
  );
  const experiences = useMemo<Item[]>(
    () => [
      { label: t.nav.excursions, href: '/excursions' },
      { label: t.nav.transfers, href: '/transfers' },
    ],
    [t]
  );
  const secondary = useMemo<Item[]>(
    () => [
      { label: t.nav.about, href: '/about' },
      { label: t.nav.contact, href: '/contact' },
    ],
    [t]
  );

  const normalizedPath = pathname.replace(LOCALE_PREFIX, '') || '/';
  const isActive = useCallback(
    (href: string) => normalizedPath === href || normalizedPath.startsWith(`${href}/`),
    [normalizedPath]
  );

  const solid = scrolled || menuOpen;
  const tone = solid ? 'dark' : 'light';
  const focusRing = solid ? FOCUS_RING : FOCUS_RING_ON_DARK;
  const linkTone = solid
    ? 'text-[var(--brand-text)] hover:text-[var(--brand-primary-deep)]'
    : 'text-white hover:text-white/80';
  const iconTone = solid
    ? 'text-[var(--brand-text)] hover:bg-[var(--brand-sand)]'
    : 'text-white hover:bg-white/15';
  const phoneHref = `tel:${t.footer.phone.replace(/[^+\d]/g, '')}`;
  const displayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || t.nav.myAccount;

  const openAuth = (mode: AuthMode) => {
    setMenuOpen(false);
    setAccountOpen(false);
    setAuthModal({ open: true, mode });
  };

  const closeMobile = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 motion-reduce:transition-none ${
          solid
            ? 'border-b border-[var(--brand-border)] bg-white/95 shadow-[0_1px_0_0_hsl(var(--border))] backdrop-blur'
            : 'bg-gradient-to-b from-ink-950/70 via-ink-950/35 to-transparent'
        }`}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-[height] duration-300 motion-reduce:transition-none sm:px-6 lg:px-8 ${
            solid ? 'h-16' : 'h-16 lg:h-20'
          }`}
        >
          <Link
            href="/"
            prefetch
            aria-label="Bahari Asili Safaris"
            className={`shrink-0 rounded-[var(--radius-sm)] transition-opacity motion-reduce:transition-none hover:opacity-80 ${focusRing}`}
          >
            <Image
              src={solid ? '/images/logo/logo-horizontal.png' : '/images/logo/logo-white.png'}
              alt="Bahari Asili Safaris"
              width={160}
              height={73}
              sizes="160px"
              priority
              className="h-9 w-auto lg:h-10"
            />
          </Link>

          <nav aria-label="Bahari Asili Safaris" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              {primary.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className={`${linkBase} ${linkTone} ${isActive(item.href) ? 'after:scale-x-100' : ''}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}

              <li
                ref={experiencesRef}
                className="relative"
                onMouseEnter={() => setExperiencesOpen(true)}
                onMouseLeave={() => setExperiencesOpen(false)}
              >
                <Link
                  href="/services"
                  prefetch
                  aria-haspopup="true"
                  aria-expanded={experiencesOpen}
                  aria-controls={experiencesOpen ? 'navbar-experiences-menu' : undefined}
                  aria-current={isActive('/services') ? 'page' : undefined}
                  onFocus={() => setExperiencesOpen(true)}
                  onBlur={(event) => {
                    if (!experiencesRef.current?.contains(event.relatedTarget as Node | null)) {
                      setExperiencesOpen(false);
                    }
                  }}
                  className={`${linkBase} ${linkTone} inline-flex items-center gap-1 ${
                    isActive('/services') ? 'after:scale-x-100' : ''
                  }`}
                >
                  {t.nav.services}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${
                      experiencesOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </Link>
                {experiencesOpen && (
                  <div
                    id="navbar-experiences-menu"
                    className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3"
                  >
                    <ul className="w-56 rounded-xl border border-line bg-card p-1.5 shadow-xl">
                      {experiences.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            prefetch
                            className={`${menuItemBase} ${FOCUS_RING} text-[var(--brand-text)] hover:bg-[var(--brand-surface-soft)] focus-visible:bg-[var(--brand-surface-soft)]`}
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>

              {secondary.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className={`${linkBase} ${linkTone} ${isActive(item.href) ? 'after:scale-x-100' : ''}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher tone={tone} />

            <div
              ref={accountRef}
              className="relative hidden lg:block"
              onMouseEnter={() => setAccountOpen(true)}
              onMouseLeave={() => setAccountOpen(false)}
              onBlur={(event) => {
                if (!accountRef.current?.contains(event.relatedTarget as Node | null)) {
                  setAccountOpen(false);
                }
              }}
            >
              {!loading &&
                (user ? (
                  <>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={accountOpen}
                      aria-controls={accountOpen ? 'navbar-account-menu' : undefined}
                      aria-label={t.authSession.myDashboard}
                      onFocus={() => setAccountOpen(true)}
                      onClick={() => setAccountOpen((open) => !open)}
                      className={`grid h-10 w-10 place-items-center rounded-lg transition-colors motion-reduce:transition-none ${iconTone} ${focusRing}`}
                    >
                      <User className="h-5 w-5" aria-hidden="true" />
                    </button>
                    {accountOpen && (
                      <div id="navbar-account-menu" className="absolute right-0 top-full z-50 pt-2">
                        <div role="menu" className="w-56 rounded-xl border border-line bg-card p-1.5 shadow-xl">
                          <div role="presentation" className="border-b border-line px-3 py-2">
                            <span className="block truncate font-inter text-sm font-semibold text-[var(--brand-text)]">
                              {displayName}
                            </span>
                            <span className="block truncate font-inter text-xs text-[var(--brand-text-muted)]">
                              {user.email}
                            </span>
                          </div>
                          <Link
                            role="menuitem"
                            href="/dashboard"
                            prefetch
                            className={`${menuItemBase} ${FOCUS_RING} mt-1 text-[var(--brand-text)] hover:bg-[var(--brand-surface-soft)] focus-visible:bg-[var(--brand-surface-soft)]`}
                          >
                            <User className="h-4 w-4 text-[var(--brand-text-muted)]" aria-hidden="true" />
                            {t.authSession.myDashboard}
                          </Link>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setAccountOpen(false);
                              void signOut();
                            }}
                            className={`${menuItemBase} ${FOCUS_RING} text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10`}
                          >
                            <LogOut className="h-4 w-4" aria-hidden="true" />
                            {t.nav.signOut}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={accountOpen}
                      aria-controls={accountOpen ? 'navbar-account-menu' : undefined}
                      aria-label={t.nav.myAccount}
                      onFocus={() => setAccountOpen(true)}
                      onClick={() => setAccountOpen((open) => !open)}
                      className={`grid h-10 w-10 place-items-center rounded-lg transition-colors motion-reduce:transition-none ${iconTone} ${focusRing}`}
                    >
                      <User className="h-5 w-5" aria-hidden="true" />
                    </button>
                    {accountOpen && (
                      <div id="navbar-account-menu" className="absolute right-0 top-full z-50 pt-2">
                        <div role="menu" className="w-44 rounded-xl border border-line bg-card p-1.5 shadow-xl">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openAuth('signin')}
                            className={`${menuItemBase} ${FOCUS_RING} text-[var(--brand-text)] hover:bg-[var(--brand-surface-soft)] focus-visible:bg-[var(--brand-surface-soft)]`}
                          >
                            {t.nav.signIn}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openAuth('signup')}
                            className={`${menuItemBase} ${FOCUS_RING} text-[var(--brand-text)] hover:bg-[var(--brand-surface-soft)] focus-visible:bg-[var(--brand-surface-soft)]`}
                          >
                            {t.nav.register}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ))}
            </div>

            <Link
              href={PLAN_HREF}
              prefetch
              className={`hidden h-10 items-center rounded-lg bg-primary px-5 font-inter text-sm font-semibold text-white transition-colors motion-reduce:transition-none hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:inline-flex ${solid ? '' : 'focus-visible:ring-offset-ink-950'}`}
            >
              {t.nav.planMySafari}
            </Link>

            <button
              type="button"
              aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'mobile-menu' : undefined}
              onClick={() => setMenuOpen((open) => !open)}
              className={`grid h-10 w-10 place-items-center rounded-lg transition-colors motion-reduce:transition-none lg:hidden ${iconTone} ${focusRing}`}
            >
              {menuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-white px-4 pb-8 pt-2 lg:hidden"
          >
            <ul className="divide-y divide-line">
              {primary.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    onClick={closeMobile}
                    className={`block py-4 font-inter text-lg font-medium text-[var(--brand-text)] ${FOCUS_RING}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="py-2">
                <Link
                  href="/services"
                  prefetch
                  onClick={closeMobile}
                  className={`block py-2 font-inter text-lg font-medium text-[var(--brand-text)] ${FOCUS_RING}`}
                >
                  {t.nav.services}
                </Link>
                <ul className="pb-2 pl-4">
                  {experiences.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch
                        onClick={closeMobile}
                        className={`block py-2 font-inter text-base text-[var(--brand-text-muted)] ${FOCUS_RING}`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
              {secondary.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    onClick={closeMobile}
                    className={`block py-4 font-inter text-lg font-medium text-[var(--brand-text)] ${FOCUS_RING}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <a
                href={phoneHref}
                className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line font-inter text-sm font-semibold text-[var(--brand-text)] ${FOCUS_RING}`}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {t.nav.callUs} · {t.footer.phone}
              </a>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              {!loading &&
                (user ? (
                  <>
                    <Link
                      href="/dashboard"
                      prefetch
                      onClick={closeMobile}
                      className={`col-span-2 inline-flex h-12 items-center justify-center rounded-xl border border-line font-inter text-sm font-semibold text-[var(--brand-text)] ${FOCUS_RING}`}
                    >
                      {t.authSession.myDashboard}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        closeMobile();
                        void signOut();
                      }}
                      className={`col-span-2 inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-destructive/30 font-inter text-sm font-semibold text-destructive ${FOCUS_RING}`}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {t.nav.signOut}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openAuth('signin')}
                      className={`inline-flex h-12 items-center justify-center rounded-xl border border-line font-inter text-sm font-semibold text-[var(--brand-text)] ${FOCUS_RING}`}
                    >
                      {t.nav.signIn}
                    </button>
                    <button
                      type="button"
                      onClick={() => openAuth('signup')}
                      className={`inline-flex h-12 items-center justify-center rounded-xl border border-line font-inter text-sm font-semibold text-[var(--brand-text)] ${FOCUS_RING}`}
                    >
                      {t.nav.register}
                    </button>
                  </>
                ))}
            </div>

            <Link
              href={PLAN_HREF}
              prefetch
              onClick={closeMobile}
              className={`mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl bg-primary font-inter text-sm font-semibold text-white transition-colors motion-reduce:transition-none hover:bg-primary-hover ${FOCUS_RING}`}
            >
              {t.nav.planMySafari}
            </Link>
          </div>
        )}
      </header>
      <AuthModal
        isOpen={authModal.open}
        onClose={() => setAuthModal({ open: false, mode: 'signin' })}
        defaultMode={authModal.mode}
      />
    </>
  );
}
