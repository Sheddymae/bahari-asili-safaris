'use client';

import { useEffect, useMemo, type ComponentType } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CalendarCheck2, CalendarDays, CircleDollarSign, Clock3, Package, Plus, RefreshCw, TrendingUp, Users, Wallet } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import { formatKES, guests, safeDate, useAdminData } from '@/components/admin/useAdminData';

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) { return <div className={`rounded-2xl border border-border bg-white p-5 shadow-sm ${className}`}>{children}</div>; }

export default function DashboardPage() {
  const router = useRouter();
  useEffect(() => {
    ['/auth/dashboard/bookings','/auth/dashboard/calendar','/auth/dashboard/packages','/auth/dashboard/travelers','/auth/dashboard/analytics'].forEach((href) => router.prefetch(href));
  }, [router]);
  const { reservations, stats, loading, error, reload } = useAdminData();
  const upcoming = useMemo(() => [...reservations].filter(b => b.arrival_date && b.reservation_status !== 'cancelled').sort((a,b) => new Date(a.arrival_date || 0).getTime()-new Date(b.arrival_date || 0).getTime()).slice(0,5), [reservations]);
  const recent = reservations.slice(0,5);
  const totalGuests = stats?.guests ?? reservations.reduce((n,b) => n + guests(b), 0);
  const packageCount = new Set(reservations.map(b => b.safari_name || 'Custom Safari')).size;

  return <AdminShell title="Travel Agency Dashboard" badge={stats?.pending}>
    <div className="space-y-6">
      <section className="rounded-3xl bg-foreground p-6 text-background shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div><p className="mb-2 text-sm font-medium text-background/70">Good day, Admin</p><h2 className="text-2xl font-semibold sm:text-3xl">Your operations at a glance.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-background/80">Manage bookings, travelers, safari packages, schedules and performance from dedicated workspaces.</p></div>
          <div className="flex flex-wrap gap-2"><button onClick={() => router.push('/auth/dashboard/bookings')} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Plus className="h-4 w-4" />View Bookings</button><button onClick={() => router.push('/auth/dashboard/calendar')} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-background ring-1 ring-white/20"><CalendarDays className="h-4 w-4" />Open Calendar</button></div>
        </div>
      </section>

      {error && <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground">{error}</div>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {([[CalendarCheck2,'Total Bookings',stats?.total ?? '—','bg-surface text-foreground'],[Users,'Guests',totalGuests || '—','bg-surface text-foreground'],[CircleDollarSign,'Paid Revenue',stats ? formatKES(stats.revenue) : '—','bg-surface text-foreground'],[Wallet,'Outstanding',stats ? formatKES(stats.outstandingBalance) : '—','bg-surface text-foreground']] as [ComponentType<{className?:string}>,string,string|number,string][]).map(([Icon,label,value,tone],i) => <Card key={String(label)}><div className="flex items-start justify-between"><div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></div><span className="rounded-full bg-surface px-2 py-1 text-[10px] font-semibold text-muted-foreground">{i === 3 && stats?.outstandingBalance ? 'Action needed' : 'Live'}</span></div><p className="mt-4 text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></Card>)}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card><div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Recent Bookings</h3><p className="text-xs text-muted-foreground">Latest reservations requiring attention.</p></div><button onClick={() => router.push('/auth/dashboard/bookings')} className="text-xs font-semibold text-muted-foreground">View all <ArrowRight className="inline h-3 w-3" /></button></div>
          {loading ? <p className="py-10 text-center text-sm text-foreground">Loading...</p> : recent.length === 0 ? <p className="py-10 text-center text-sm text-foreground">No bookings yet.</p> : <div className="divide-y divide-border">{recent.map(b => <button key={b.id} onClick={() => router.push(`/auth/dashboard/bookings?booking=${b.id}`)} className="flex w-full items-center justify-between gap-4 py-3 text-left hover:bg-surface"><div className="min-w-0"><p className="truncate text-sm font-semibold">{b.first_name} {b.last_name}</p><p className="truncate text-xs text-muted-foreground">{b.safari_name || 'Custom Safari'} · {safeDate(b.arrival_date)}</p></div><div className="text-right"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${b.reservation_status === 'confirmed' || b.reservation_status === 'completed' ? 'bg-foreground text-background' : b.reservation_status === 'cancelled' ? 'bg-surface text-muted-foreground' : 'bg-surface text-foreground'}`}>{b.reservation_status || 'pending'}</span><p className="mt-1 text-xs font-medium">{formatKES(b.total_price)}</p></div></button>)}</div>}
        </Card>
        <Card><div className="mb-4"><h3 className="font-semibold">Operations Today</h3><p className="text-xs text-muted-foreground">Live workload indicators.</p></div><div className="grid grid-cols-2 gap-3">{([[Clock3,'Pending approvals',stats?.pending || 0,'/auth/dashboard/bookings'],[CalendarCheck2,'Confirmed trips',stats?.confirmed || 0,'/auth/dashboard/calendar'],[Package,'Active packages',packageCount,'/auth/dashboard/packages'],[TrendingUp,'Completed trips',stats?.completed || 0,'/auth/dashboard/analytics']] as [ComponentType<{className?:string}>,string,number,string][]).map(([Icon,label,value,href]) => <button key={String(label)} onClick={() => router.push(String(href))} className="rounded-xl border border-border p-4 text-left hover:border-border hover:bg-surface/30"><Icon className="h-4 w-4 text-foreground" /><p className="mt-3 text-xs text-muted-foreground">{label}</p><p className="mt-1 text-xl font-semibold">{String(value)}</p></button>)}</div></Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card><div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Upcoming Trips</h3><p className="text-xs text-muted-foreground">Next scheduled journeys.</p></div><button onClick={() => router.push('/auth/dashboard/calendar')} className="text-xs font-semibold text-muted-foreground">Calendar <ArrowRight className="inline h-3 w-3" /></button></div>{upcoming.length ? <div className="space-y-3">{upcoming.map(b => <div key={b.id} className="flex items-center gap-3 rounded-xl bg-surface p-3"><div className="rounded-lg bg-surface px-2 py-2 text-center"><p className="text-[9px] font-semibold text-muted-foreground">{b.arrival_date ? new Date(b.arrival_date).toLocaleDateString('en-US',{month:'short'}) : '—'}</p><p className="text-lg font-semibold text-foreground">{b.arrival_date ? new Date(b.arrival_date).getDate() : '—'}</p></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{b.safari_name || 'Custom Safari'}</p><p className="text-xs text-muted-foreground">{b.first_name} {b.last_name} · {guests(b)} guests</p></div><span className="text-[10px] font-semibold capitalize text-muted-foreground">{b.reservation_status}</span></div>)}</div> : <p className="py-8 text-sm text-foreground">No upcoming trips.</p>}</Card>
        <Card><div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">Quick Actions</h3><p className="text-xs text-muted-foreground">Common administration tasks.</p></div><RefreshCw className="h-4 w-4 text-foreground" /></div><div className="grid grid-cols-2 gap-3"><button onClick={() => router.push('/auth/dashboard/bookings')} className="rounded-xl border border-border p-4 text-left hover:bg-surface"><Plus className="h-4 w-4" /><p className="mt-2 text-sm font-semibold">New booking</p></button><button onClick={() => reload()} className="rounded-xl border border-border p-4 text-left hover:bg-surface"><RefreshCw className="h-4 w-4" /><p className="mt-2 text-sm font-semibold">Refresh data</p></button><button onClick={() => router.push('/auth/dashboard/travelers')} className="rounded-xl border border-border p-4 text-left hover:bg-surface"><Users className="h-4 w-4" /><p className="mt-2 text-sm font-semibold">Find traveler</p></button><button onClick={() => router.push('/auth/dashboard/analytics')} className="rounded-xl border border-border p-4 text-left hover:bg-surface"><TrendingUp className="h-4 w-4" /><p className="mt-2 text-sm font-semibold">View analytics</p></button></div></Card>
      </section>
    </div>
  </AdminShell>;
}
