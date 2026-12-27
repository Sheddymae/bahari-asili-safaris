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
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
const FOCUS_RING_ON_DARK =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2';

const PLAN_HREF = '/build-your-safari';
const LOCALE_PREFIX = /^\/(?:en|it|fr|es|de|ar|zh|sw)(?=\/|$)/;

type Item = { label: string; href: string };
type AuthMode = 'signin' | 'signup';

const linkBase =
  'relative py-2 text-sm font-medium transition-colors motion-reduce:transition-none after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary after:transition-transform hover:after:scale-x-100 focus-visible:outline-none focus-visible:after:scale-x-100';

const menuItemBase =
  'flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 font-sans text-sm transition-colors motion-reduce:transition-none';

export default function Navbar() {
  const { t } = useLanguage();
  const { user, signOut, loading } = useAuth();
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [safarisOpen, setSafarisOpen] = useState(false);
  const [excursionsOpen, setExcursionsOpen] = useState(false);
  const [experiencesOpen, setExperiencesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authModal, setAuthModal] = useState<{ open: boolean; mode: AuthMode }>({
    open: false,
    mode: 'signin',
  });

  const experiencesRef = useRef<HTMLLIElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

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
    setSafarisOpen(false);
    setExcursionsOpen(false);
    setExperiencesOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const menu = mobileMenuRef.current;
    const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusFirst = () => menu?.querySelector<HTMLElement>(focusableSelector)?.focus();
    const frame = window.requestAnimationFrame(focusFirst);

    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !menu) return;
      const items = Array.from(menu.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (item) => item.offsetParent !== null
      );
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !menu.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !menu.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', trapFocus);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', trapFocus);
      menuTriggerRef.current?.focus();
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      setSafarisOpen(false);
      setExcursionsOpen(false);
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
    ? 'text-foreground hover:text-foreground/70'
    : 'text-white hover:text-white/80';
  const iconTone = solid
    ? 'text-foreground hover:bg-surface'
    : 'text-white hover:bg-white/15';
  const phoneHref = `tel:${t.footer.phone.replace(/[^+\d]/g, '')}`;
  const displayName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || t.nav.myAccount;

  const openAuth = (mode: AuthMode) => {
    setMenuOpen(false);
    setAccountOpen(false);
    setAuthModal({ open: true, mode });
  };

  const closeMobile = useCallback(() => {
    setMenuOpen(false);
    setSafarisOpen(false);
    setExcursionsOpen(false);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 motion-reduce:transition-none ${
          solid
            ? 'border-b border-[var(--brand-border)] bg-white/95 shadow-[0_1px_0_0_hsl(var(--border))] backdrop-blur'
            : 'bg-gradient-to-b from-black/70 via-black/35 to-transparent'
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
                            className={`${menuItemBase} ${FOCUS_RING} text-foreground hover:bg-surface focus-visible:bg-surface`}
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
            {!menuOpen && <LanguageSwitcher tone={tone} />}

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
                            <span className="block truncate font-sans text-sm font-semibold text-foreground">
                              {displayName}
                            </span>
                            <span className="block truncate font-sans text-xs text-muted-foreground">
                              {user.email}
                            </span>
                          </div>
                          <Link
                            role="menuitem"
                            href="/dashboard"
                            prefetch
                            className={`${menuItemBase} ${FOCUS_RING} mt-1 text-foreground hover:bg-surface focus-visible:bg-surface`}
                          >
                            <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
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
                            className={`${menuItemBase} ${FOCUS_RING} text-foreground hover:bg-surface focus-visible:bg-surface`}
                          >
                            {t.nav.signIn}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openAuth('signup')}
                            className={`${menuItemBase} ${FOCUS_RING} text-foreground hover:bg-surface focus-visible:bg-surface`}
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
              className={`hidden h-10 items-center rounded-full bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground transition-colors motion-reduce:transition-none hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:inline-flex`}
            >
              {t.nav.planMySafari}
            </Link>

            <button
              ref={menuTriggerRef}
              type="button"
              aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
              className={`grid h-10 w-10 place-items-center rounded-lg transition-colors motion-reduce:transition-none lg:hidden ${iconTone} ${focusRing}`}
            >
              {menuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
            </button>
          </div>
        </div>

      </header>
      {menuOpen && (
{menuOpen && (
          <div
            id="mobile-menu"
            ref={mobileMenuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className="fixed inset-x-0 bottom-0 top-16 z-[60] h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain bg-[#FAF9F6] px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 text-[#171717] shadow-[0_18px_40px_rgba(0,0,0,0.12)] lg:hidden"
          >
            <div className="mx-auto flex min-h-full w-full max-w-xl flex-col">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#77736D]">
                  {t.nav.destinations}
                </p>
                <div className="flex items-center gap-2">
                  <LanguageSwitcher tone="dark" />
                  <button
                    type="button"
                    onClick={closeMobile}
                    aria-label={t.nav.closeMenu}
                    className="grid h-11 w-11 place-items-center rounded-full text-[#171717] transition-colors hover:bg-[#EEEAE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <nav aria-label="Mobile primary navigation" className="flex-1">
                <ul className="divide-y divide-[#E7E3DC] border-y border-[#E7E3DC]">
                  <li>
                    <Link
                      href="/"
                      prefetch
                      onClick={closeMobile}
                      aria-current={normalizedPath === '/' ? 'page' : undefined}
                      className="flex min-h-[62px] items-center gap-4 py-3 text-[21px] font-semibold tracking-[-0.035em] text-[#171717] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="w-6 text-[10px] font-medium tabular-nums text-[#99948C]">01</span>
                      <span className="flex-1">{t.nav.home}</span>
                      <span aria-hidden="true" className="text-lg font-normal text-[#99948C]">↗</span>
                    </Link>
                  </li>

                  <li className="py-1">
                    <button
                      type="button"
                      aria-expanded={safarisOpen}
                      aria-controls="mobile-safaris-submenu"
                      onClick={() => {
                        setSafarisOpen((open) => !open);
                        setExcursionsOpen(false);
                      }}
                      className="flex min-h-[62px] w-full items-center gap-4 py-3 text-left text-[21px] font-semibold tracking-[-0.035em] text-[#171717] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="w-6 text-[10px] font-medium tabular-nums text-[#99948C]">02</span>
                      <span className="flex-1">{t.nav.tours}</span>
                      <ChevronDown className={`h-5 w-5 text-[#77736D] transition-transform motion-reduce:transition-none ${safarisOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    {safarisOpen && (
                      <ul id="mobile-safaris-submenu" className="mb-3 ml-10 space-y-1 border-l border-[#D8D2C8] pl-4">
                        <li>
                          <Link href="/tours" prefetch onClick={closeMobile} className="flex min-h-11 items-center text-sm font-medium text-[#5F5B55] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                            {t.tours.all}
                          </Link>
                        </li>
                      </ul>
                    )}
                  </li>

                  <li className="py-1">
                    <button
                      type="button"
                      aria-expanded={excursionsOpen}
                      aria-controls="mobile-excursions-submenu"
                      onClick={() => {
                        setExcursionsOpen((open) => !open);
                        setSafarisOpen(false);
                      }}
                      className="flex min-h-[62px] w-full items-center gap-4 py-3 text-left text-[21px] font-semibold tracking-[-0.035em] text-[#171717] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="w-6 text-[10px] font-medium tabular-nums text-[#99948C]">03</span>
                      <span className="flex-1">{t.nav.excursions}</span>
                      <ChevronDown className={`h-5 w-5 text-[#77736D] transition-transform motion-reduce:transition-none ${excursionsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    {excursionsOpen && (
                      <ul id="mobile-excursions-submenu" className="mb-3 ml-10 space-y-1 border-l border-[#D8D2C8] pl-4">
                        {experiences.map((item) => (
                          <li key={item.href}>
                            <Link href={item.href} prefetch onClick={closeMobile} className="flex min-h-11 items-center text-sm font-medium text-[#5F5B55] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                              {item.label}
                            </Link>
                          </li>
                        ))}
                        <li>
                          <Link href="/services" prefetch onClick={closeMobile} className="flex min-h-11 items-center text-sm font-medium text-[#5F5B55] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                            {t.nav.services}
                          </Link>
                        </li>
                      </ul>
                    )}
                  </li>

                  <li>
                    <Link
                      href="/destinations"
                      prefetch
                      onClick={closeMobile}
                      aria-current={isActive('/destinations') ? 'page' : undefined}
                      className="flex min-h-[62px] items-center gap-4 py-3 text-[21px] font-semibold tracking-[-0.035em] text-[#171717] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="w-6 text-[10px] font-medium tabular-nums text-[#99948C]">04</span>
                      <span className="flex-1">{t.nav.destinations}</span>
                      <span aria-hidden="true" className="text-lg font-normal text-[#99948C]">↗</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/about"
                      prefetch
                      onClick={closeMobile}
                      aria-current={isActive('/about') ? 'page' : undefined}
                      className="flex min-h-[62px] items-center gap-4 py-3 text-[21px] font-semibold tracking-[-0.035em] text-[#171717] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="w-6 text-[10px] font-medium tabular-nums text-[#99948C]">05</span>
                      <span className="flex-1">{t.nav.about}</span>
                      <span aria-hidden="true" className="text-lg font-normal text-[#99948C]">↗</span>
                    </Link>
                  </li>
                </ul>
              </nav>

              <div className="mt-7 border-t border-[#E7E3DC] pt-5">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#77736D]">
                  {t.nav.planMySafari}
                </p>
                <Link
                  href={PLAN_HREF}
                  prefetch
                  onClick={closeMobile}
                  className="inline-flex min-h-14 w-full items-center justify-between rounded-full bg-[#FF7A00] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#E96F00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00] focus-visible:ring-offset-2"
                >
                  {t.nav.planMySafari}
                  <span aria-hidden="true" className="text-lg">↗</span>
                </Link>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-[#55514B]">
                  <Link href="/contact" prefetch onClick={closeMobile} className="min-h-11 inline-flex items-center hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    {t.nav.contact}
                  </Link>
                  <a
                    href={`https://wa.me/${t.footer.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={closeMobile}
                    className="min-h-11 inline-flex items-center gap-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    WhatsApp <span aria-hidden="true">↗</span>
                  </a>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E7E3DC] pt-4 text-xs text-[#77736D]">
                  <span>Bahari Asili Safaris</span>
                </div>
              </div>
            </div>
          </div>
      )}
      <AuthModal
        isOpen={authModal.open}
        onClose={() => setAuthModal({ open: false, mode: 'signin' })}
        defaultMode={authModal.mode}
      />
    </>
  );
}
