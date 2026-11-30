'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, ChevronDown, User, LogOut, Phone } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import AuthModal from '@/components/AuthModal';
import LanguageSwitcher from '@/components/LanguageSwitcher';

const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-focus)] focus-visible:ring-offset-2';
const FOCUS_RING_ON_DARK = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950';

export default function Navbar() {
  const { t } = useLanguage();
  const { user, signOut, loading } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [authModal, setAuthModal] = useState<{ open: boolean; mode: 'signin' | 'signup' }>({ open: false, mode: 'signin' });

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const close = () => setIsUserMenuOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsMobileOpen(false);
      setIsUserMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const navLinks = useMemo(() => [
    { label: t.nav.tours, href: '/tours' },
    { label: t.nav.destinations, href: '/destinations' },
    { label: t.nav.services, href: '/services' },
    { label: t.nav.excursions, href: '/excursions' },
    { label: t.nav.about, href: '/about' },
    { label: t.nav.contact, href: '/contact' },
  ], [t]);

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || t.nav.myAccount;
  const phoneHref = `tel:${t.footer.phone.replace(/[^+\d]/g, '')}`;
  const focusRing = isScrolled ? FOCUS_RING : FOCUS_RING_ON_DARK;
  const headerText = isScrolled ? 'text-[var(--brand-text)]' : 'text-white';
  const headerHover = isScrolled ? 'hover:text-[var(--brand-primary-deep)]' : 'hover:text-white';

  const handleMobileNavClick = useCallback(() => setIsMobileOpen(false), []);

  return (
    <>
      <nav
        className={`fixed inset-x-0 top-0 z-50 border-b transition-all duration-300 motion-reduce:transition-none will-change-transform ${
          isScrolled
            ? 'border-[var(--brand-border)] bg-white/95 py-2.5 shadow-sm backdrop-blur sm:py-3'
            : 'border-white/10 bg-gradient-to-b from-ink-950/70 via-ink-950/35 to-transparent py-3 sm:py-4'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            prefetch
            className={`flex shrink-0 rounded-[var(--radius-sm)] transition-opacity motion-reduce:transition-none hover:opacity-80 ${focusRing}`}
          >
            <Image
              src={isScrolled ? '/images/logo/logo-horizontal.png' : '/images/logo/logo-white.png'}
              alt="Bahari Asili Safaris"
              width={160}
              height={73}
              sizes="160px"
              priority
              className="h-8 w-auto sm:h-10"
            />
          </Link>

          <div className="hidden min-w-0 flex-1 items-center justify-center gap-4 xl:flex 2xl:gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                prefetch
                className={`nav-link whitespace-nowrap font-inter text-xs font-medium 2xl:text-sm ${headerText} ${headerHover} ${focusRing}`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={phoneHref}
              aria-label={`${t.nav.callUs} ${t.footer.phone}`}
              className={`hidden min-h-11 items-center gap-2 rounded-full px-2 font-inter text-xs font-medium xl:inline-flex ${headerText} ${headerHover} ${focusRing}`}
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="hidden 2xl:inline">{t.footer.phone}</span>
            </a>

            <LanguageSwitcher onDark={!isScrolled} />

            <div className="hidden items-center gap-2 xl:flex">
              {!loading && (user ? (
                <div className="relative" onClick={(event) => event.stopPropagation()}>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    aria-haspopup="true"
                    aria-expanded={isUserMenuOpen}
                    className={`flex min-h-11 items-center gap-2 rounded-full border-2 px-4 font-inter text-sm font-semibold transition-colors motion-reduce:transition-none ${
                      isScrolled
                        ? 'border-[var(--brand-primary-deep)] bg-white text-[var(--brand-primary-deep)] hover:bg-[var(--brand-primary-deep)] hover:text-white'
                        : 'border-white text-white hover:bg-white hover:text-[var(--brand-text)]'
                    } ${focusRing}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)]">
                      <User className="h-3.5 w-3.5 text-[var(--brand-on-primary)]" />
                    </span>
                    {t.authSession.myDashboard}
                    <ChevronDown className={`h-3 w-3 transition-transform motion-reduce:transition-none ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-full z-50 mt-2 min-w-[220px] overflow-hidden rounded-[var(--radius-md)] border border-[var(--brand-border)] bg-white shadow-[var(--shadow-lg)]">
                      <div className="border-b border-[var(--brand-border)] px-4 py-3">
                        <p className="truncate font-inter text-sm font-semibold text-[var(--brand-text)]">{displayName}</p>
                        <p className="truncate font-inter text-xs text-[var(--brand-text-muted)]">{user.email}</p>
                      </div>
                      <Link href="/dashboard" className={`flex w-full items-center gap-2 px-4 py-3 font-inter text-sm text-[var(--brand-text)] transition-colors hover:bg-[var(--brand-sand)] motion-reduce:transition-none ${FOCUS_RING}`}>
                        <User className="h-4 w-4 text-[var(--brand-text-muted)]" />
                        {t.authSession.myDashboard}
                      </Link>
                      <button onClick={() => { signOut(); setIsUserMenuOpen(false); }} className={`flex w-full items-center gap-2 border-t border-[var(--brand-border)] px-4 py-3 font-inter text-sm text-destructive transition-colors hover:bg-destructive/10 motion-reduce:transition-none ${FOCUS_RING}`}>
                        <LogOut className="h-4 w-4" />
                        {t.nav.signOut}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAuthModal({ open: true, mode: 'signin' })}
                    className={`min-h-11 rounded-full px-3 font-inter text-sm font-medium transition-colors motion-reduce:transition-none ${headerText} ${headerHover} ${focusRing}`}
                  >
                    {t.nav.signIn}
                  </button>
                  <button
                    onClick={() => setAuthModal({ open: true, mode: 'signup' })}
                    className={`min-h-11 rounded-full border-2 px-4 font-inter text-sm font-semibold transition-colors motion-reduce:transition-none ${
                      isScrolled
                        ? 'border-[var(--brand-primary-deep)] bg-white text-[var(--brand-primary-deep)] hover:bg-[var(--brand-primary-deep)] hover:text-white'
                        : 'border-white text-white hover:bg-white hover:text-[var(--brand-text)]'
                    } ${focusRing}`}
                  >
                    {t.nav.register}
                  </button>
                </div>
              ))}
            </div>

            <Link
              href="/build-your-safari"
              prefetch
              className={`hidden min-h-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--brand-primary)] px-4 font-inter text-xs font-semibold text-[var(--brand-on-primary)] transition-colors motion-reduce:transition-none hover:bg-[var(--brand-primary-hover)] sm:inline-flex ${FOCUS_RING}`}
            >
              {t.nav.planMySafari}
            </Link>

            <button
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              aria-label={isMobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={isMobileOpen}
              aria-controls={isMobileOpen ? 'mobile-menu' : undefined}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-sm)] xl:hidden ${headerText} ${headerHover} ${focusRing}`}
            >
              {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {isMobileOpen && (
          <div id="mobile-menu" className="mx-4 mt-3 max-h-[calc(100vh-5rem)] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--brand-border)] bg-white/95 p-2 shadow-[var(--shadow-lg)] backdrop-blur animate-in slide-in-from-top-2 xl:hidden">
            <div className="space-y-1 px-2 py-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch
                  onClick={handleMobileNavClick}
                  className={`block rounded-[var(--radius-sm)] px-3 py-2.5 font-inter text-sm font-medium text-[var(--brand-text)] transition-colors hover:bg-[var(--brand-sand)] hover:text-[var(--brand-primary-deep)] motion-reduce:transition-none ${FOCUS_RING}`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="space-y-2 border-t border-[var(--brand-border)] px-2 py-3">
              <Link
                href="/build-your-safari"
                prefetch
                onClick={handleMobileNavClick}
                className={`flex min-h-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--brand-primary)] px-4 font-inter text-sm font-semibold text-[var(--brand-on-primary)] transition-colors hover:bg-[var(--brand-primary-hover)] motion-reduce:transition-none ${FOCUS_RING}`}
              >
                {t.nav.planMySafari}
              </Link>
              <a href={phoneHref} className={`flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--brand-border)] px-4 font-inter text-sm font-medium text-[var(--brand-text)] transition-colors hover:bg-[var(--brand-sand)] motion-reduce:transition-none ${FOCUS_RING}`}>
                <Phone className="h-4 w-4" aria-hidden="true" />
                {t.nav.callUs} · {t.footer.phone}
              </a>
              {user ? (
                <>
                  <div className="flex items-center gap-3 px-3 py-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)]">
                      <User className="h-4 w-4 text-[var(--brand-on-primary)]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-inter text-sm font-semibold text-[var(--brand-text)]">{displayName}</span>
                      <span className="block truncate font-inter text-xs text-[var(--brand-text-muted)]">{user.email}</span>
                    </span>
                  </div>
                  <Link href="/dashboard" onClick={handleMobileNavClick} className={`flex min-h-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--brand-primary-deep)] px-4 font-inter text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-primary)] hover:text-[var(--brand-on-primary)] motion-reduce:transition-none ${FOCUS_RING}`}>
                    {t.authSession.myDashboard}
                  </Link>
                  <button onClick={signOut} className={`flex min-h-11 w-full items-center justify-center rounded-[var(--radius-sm)] border border-destructive/30 px-4 font-inter text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 motion-reduce:transition-none ${FOCUS_RING}`}>
                    {t.nav.signOut}
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => { setIsMobileOpen(false); setAuthModal({ open: true, mode: 'signin' }); }} className={`flex min-h-11 w-full items-center justify-center rounded-[var(--radius-sm)] border border-[var(--brand-border)] px-4 font-inter text-sm font-medium text-[var(--brand-text)] transition-colors hover:bg-[var(--brand-sand)] motion-reduce:transition-none ${FOCUS_RING}`}>
                    {t.nav.signIn}
                  </button>
                  <button onClick={() => { setIsMobileOpen(false); setAuthModal({ open: true, mode: 'signup' }); }} className={`flex min-h-11 w-full items-center justify-center rounded-[var(--radius-sm)] bg-[var(--brand-primary-deep)] px-4 font-inter text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-primary)] hover:text-[var(--brand-on-primary)] motion-reduce:transition-none ${FOCUS_RING}`}>
                    {t.nav.register}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
      <AuthModal isOpen={authModal.open} onClose={() => setAuthModal({ open: false, mode: 'signin' })} defaultMode={authModal.mode} />
    </>
  );
}
