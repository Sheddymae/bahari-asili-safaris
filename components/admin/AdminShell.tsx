 'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArchiveRestore, BarChart3, Bell, BookOpen, CalendarCheck2, CalendarDays, ChevronDown, ChevronRight, CircleDollarSign, FileSpreadsheet, FileText, Image as ImageIcon, LayoutDashboard, LogOut, Menu, MapPinned, Newspaper, Package, PanelLeftClose, PanelLeftOpen, ReceiptText, ScrollText, Users, WalletCards, Waves, X, FolderOpen } from 'lucide-react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';

const nav = [
  { section: 'Workspace', href: '/auth/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { section: 'Workspace', href: '/auth/dashboard/reservations', label: 'Reservations', icon: CalendarCheck2 },
  { section: 'Workspace', href: '/auth/dashboard/bookings', label: 'Bookings', icon: WalletCards },
  { section: 'Workspace', href: '/auth/dashboard/suppliers', label: 'Suppliers', icon: Users },
  { section: 'Workspace', href: '/auth/dashboard/bin', label: 'Recycle Bin', icon: ArchiveRestore },
  { section: 'Workspace', href: '/auth/dashboard/calendar', label: 'Calendar', icon: CalendarDays },
  { section: 'Workspace', href: '/auth/dashboard/travelers', label: 'Travelers', icon: Users },
  { section: 'Workspace', href: '/auth/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { section: 'Workspace', href: '/auth/dashboard/pricing', label: 'Safari Pricing', icon: CircleDollarSign },
  { section: 'Content', href: '/auth/dashboard/packages', label: 'Safaris', icon: Package },
  { section: 'Content', href: '/auth/dashboard/excursions', label: 'Excursions', icon: MapPinned },
  { section: 'Content', href: '/auth/dashboard/safari-blu', label: 'Safari Blu', icon: Waves },
  { section: 'Content', href: '/auth/dashboard/blog', label: 'Blog', icon: BookOpen },
  { section: 'Content', href: '/auth/dashboard/articles', label: 'Articles', icon: FileText },
  { section: 'Content', href: '/auth/dashboard/news', label: 'News', icon: Newspaper },
  { section: 'Content', href: '/auth/dashboard/media', label: 'Media', icon: ImageIcon },
  { section: 'Documents', href: '/auth/dashboard/business-documents', label: 'Business Documents', icon: FolderOpen },
  { section: 'Documents', href: '/auth/dashboard/quotations', label: 'Quotations', icon: FileSpreadsheet },
  { section: 'Documents', href: '/auth/dashboard/invoices', label: 'Invoices', icon: FileText },
  { section: 'Documents', href: '/auth/dashboard/vouchers', label: 'Vouchers', icon: ScrollText },
  { section: 'Documents', href: '/auth/dashboard/itineraries', label: 'Itineraries', icon: MapPinned },
  { section: 'Documents', href: '/auth/dashboard/payments', label: 'Payments', icon: WalletCards },
  { section: 'Documents', href: '/auth/dashboard/documents', label: 'Visa Documents', icon: ReceiptText },
];

const sections = ['Workspace', 'Content', 'Documents'];
const defaultOpen = { Workspace: true, Content: true, Documents: false };
type SectionName = keyof typeof defaultOpen;

export default function AdminShell({ children, title, badge }: { children: React.ReactNode; title: string; badge?: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState<Record<SectionName, boolean>>(defaultOpen);
  const [identity, setIdentity] = useState<{ username: string; role: string } | null>(null);

  useEffect(() => {
    let mounted = true;
    try {
      const savedCollapsed = window.localStorage.getItem('bahari-admin-sidebar-collapsed');
      const savedSections = window.localStorage.getItem('bahari-admin-sidebar-sections');
      if (savedCollapsed === '1') setCollapsed(true);
      if (savedSections) { const parsed = JSON.parse(savedSections) as Partial<Record<SectionName, boolean>>; setOpenSections(current => ({ ...current, ...parsed })); }
    } catch { /* optional preferences */ }
    fetch('/api/admin/session').then(async r => { if (!r.ok) throw new Error('Unauthorized'); return r.json(); }).then(data => mounted && setIdentity({ username: data.username || 'Admin', role: data.role || 'owner' })).catch(() => router.push('/auth/login'));
    return () => { mounted = false; };
  }, [router]);

  useEffect(() => { try { window.localStorage.setItem('bahari-admin-sidebar-collapsed', collapsed ? '1' : '0'); } catch {} }, [collapsed]);
  useEffect(() => { try { window.localStorage.setItem('bahari-admin-sidebar-sections', JSON.stringify(openSections)); } catch {} }, [openSections]);
  useEffect(() => { const activeSection = nav.find(item => item.href !== '/auth/dashboard' && pathname.startsWith(item.href))?.section as SectionName | undefined; if (activeSection) setOpenSections(current => current[activeSection] ? current : { ...current, [activeSection]: true }); }, [pathname]);
  async function logout() { await fetch('/api/admin/logout', { method: 'POST' }).catch(() => undefined); router.push('/auth/login'); }
  const active = (href: string) => href === '/auth/dashboard' ? pathname === href : pathname.startsWith(href);
  const groupedNav = useMemo(() => Object.fromEntries(sections.map(section => [section, nav.filter(item => item.section === section)])), []);
  function toggleSection(section: SectionName) { setOpenSections(current => ({ ...current, [section]: !current[section] })); }

  return <div className="min-h-screen bg-surface text-foreground">
    <aside className={`fixed inset-y-0 left-0 z-50 border-r border-border bg-white transition-all duration-200 lg:translate-x-0 ${collapsed ? 'w-[76px]' : 'w-64'} ${open ? 'translate-x-0' : '-translate-x-full'}`}><div className="flex h-full flex-col"><div className={`flex h-[76px] items-center border-b border-border ${collapsed ? 'justify-center px-2' : 'gap-3 px-5'}`}>{collapsed ? (
      <Link href="/" prefetch>
        <Image
          src="/images/logo/logo-icon.png"
          alt="Bahari Asili Safaris"
          width={32}
          height={32}
          className="h-8 w-8"
        />
      </Link>
    ) : (
      <Link href="/" prefetch className="flex h-10 items-center gap-3">
        <Image
          src="/images/logo/logo-horizontal.png"
          alt="Bahari Asili Safaris"
          width={120}
          height={40}
          className="h-8 w-auto"
        />
        <div className="min-w-0">
          <p className="font-semibold tracking-tight">Bahari Asili</p>
          <p className="text-xs text-muted-foreground">Safaris</p>
        </div>
      </Link>
    )}<button onClick={() => setOpen(false)} className="ml-auto rounded-lg p-2 hover:bg-surface lg:hidden" aria-label="Close navigation"><X className="h-5 w-5" /></button></div><div className="flex-1 overflow-y-auto px-3 pt-5">{sections.map(section => { const sectionOpen = openSections[section as SectionName]; const items = groupedNav[section as SectionName] || []; const hasActive = items.some(item => active(item.href)); return <div key={section} className="mb-4">{collapsed ? <div className="mb-2 border-t border-border pt-3 first:border-t-0 first:pt-0" aria-hidden="true" /> : <button onClick={() => toggleSection(section as SectionName)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-surface" aria-expanded={sectionOpen}><span className="text-[10px] font-semibold text-muted-foreground">{section}</span>{sectionOpen ? <ChevronDown className="h-3.5 w-3.5 text-foreground" /> : <ChevronRight className="h-3.5 w-3.5 text-foreground" />}</button>}{(sectionOpen || collapsed || hasActive) && <nav className="space-y-1" aria-label={`${section} navigation`}>{items.map(({ href, label, icon: Icon }) => <button key={href} onClick={() => { router.push(href); setOpen(false); }} title={collapsed ? label : undefined} aria-label={collapsed ? label : undefined} className={`group flex w-full items-center rounded-xl py-2.5 text-sm font-medium transition ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'} ${active(href) ? 'bg-foreground text-background shadow-sm' : 'text-foreground hover:bg-surface'}`}><Icon className="h-4 w-4 shrink-0" />{!collapsed && <><span className="min-w-0 flex-1 truncate text-left">{label}</span>{label === 'Bookings' && badge ? <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${active(href) ? 'bg-white/20' : 'bg-surface text-muted-foreground'}`}>{badge}</span> : null}</>}</button>)}</nav>}</div>; })}</div><div className="border-t border-border p-3"><button onClick={() => setCollapsed(value => !value)} className="mb-2 hidden w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-surface lg:flex" title={collapsed ? 'Expand navigation' : 'Collapse navigation'}>{collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <><PanelLeftClose className="h-4 w-4" />Collapse navigation</>}</button>{!collapsed && <div className="mb-3 rounded-xl bg-surface p-3"><p className="truncate text-xs font-semibold">Signed in as {identity?.username || 'Admin'}</p><p className="mt-1 text-[11px] capitalize text-muted-foreground">{identity?.role || 'admin'}</p></div>}<button onClick={logout} title={collapsed ? 'Logout' : undefined} className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium text-foreground hover:bg-surface hover:text-foreground ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'}`}><LogOut className="h-4 w-4" />{!collapsed && 'Logout'}</button></div></div></aside>
    {open && <button className="fixed inset-0 z-40 bg-foreground/30 lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation overlay" />}
    <div className={collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}><header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur"><div className="flex h-[76px] items-center gap-3 px-4 sm:px-6 xl:px-8"><button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-surface lg:hidden" aria-label="Open navigation"><Menu className="h-5 w-5" /></button><div className="min-w-0 flex-1"><p className="text-xs text-muted-foreground">Bahari Asili Safaris</p><h1 className="truncate text-lg font-semibold">{title}</h1></div><button onClick={() => router.push('/auth/dashboard/bookings')} className="relative rounded-xl border border-border p-2.5 text-foreground hover:bg-surface" aria-label="Open bookings"><Bell className="h-5 w-5" />{badge ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" /> : null}</button><div className="hidden items-center gap-2 sm:flex"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-sm font-semibold text-foreground">{(identity?.username || 'A').slice(0, 1).toUpperCase()}</div><div className="hidden xl:block"><p className="text-xs font-semibold">{identity?.username || 'Admin'}</p><p className="text-[10px] capitalize text-muted-foreground">{identity?.role || 'admin'}</p></div></div></div></header><main className="mx-auto max-w-[1500px] p-4 sm:p-6 xl:p-8">{children}</main></div>
  </div>;
}
