'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BellRing, Inbox, RefreshCw, Search, TrendingUp, Wallet } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import {
  PaymentBadge,
  SkeletonCards,
  SkeletonRows,
  StatusBadge,
  formatDate,
  formatMoney,
} from '@/components/admin/reservations/StatusBadge';
import { RESERVATION_STATUSES, STATUS_LABELS } from '@/lib/reservation-status';

type Reservation = {
  id: number;
  booking_ref?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  whatsapp?: string;
  safari_name?: string;
  booking_type?: string;
  arrival_date?: string;
  adults?: number;
  children?: number;
  booking_status?: string;
  reservation_status?: string;
  payment_status?: string;
  total_price?: number | string | null;
  amount_paid?: number | string | null;
  balance_due?: number | string | null;
  currency?: string;
};

type OverviewStats = {
  new_enquiries?: number;
  pending_quotations?: number;
  awaiting_payment?: number;
  supplier_pending?: number;
  confirmed?: number;
  upcoming_departures?: number;
  outstanding_balance?: number;
  payments_received?: number;
  refunds?: number;
  revenue_confirmed?: number;
};

type OverviewPayload = {
  degraded?: boolean;
  notice?: string | null;
  stats: OverviewStats;
  newEnquiries: Reservation[];
  upcomingDepartures: Reservation[];
  outstandingBalances: Reservation[];
  pendingSupplierItems: Array<{ id: number; booking_id: number; title: string; suppliers?: { name?: string } | null; bookings?: { booking_ref?: string } | null }>;
};

const PAGE_SIZE = 25;

export default function ReservationsPage() {
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const response = await fetch('/api/admin/reservations/overview', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not load the overview.');
      setOverview(data as OverviewPayload);
    } catch (err) {
      setOverviewError(err instanceof Error ? err.message : 'Could not load the overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadReservations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
      if (search) params.set('search', search);
      if (status) params.set('booking_status', status);
      if (paymentStatus) params.set('payment_status', paymentStatus);
      if (type) params.set('booking_type', type);
      if (from) params.set('from', from);
      if (to) params.set('to', to);

      const response = await fetch(`/api/admin/reservations?${params.toString()}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not load reservations.');
      setReservations(Array.isArray(data.reservations) ? data.reservations : []);
      setTotal(Number(data.total) || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load reservations.');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus, type, from, to]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilterCount = useMemo(
    () => [status, paymentStatus, type, from, to].filter(Boolean).length,
    [status, paymentStatus, type, from, to],
  );

  function resetFilters() {
    setStatus('');
    setPaymentStatus('');
    setType('');
    setFrom('');
    setTo('');
    setSearchInput('');
    setSearch('');
    setPage(1);
  }

  const cards = [
    { label: 'New enquiries', value: overview?.stats.new_enquiries ?? 0, icon: Inbox },
    { label: 'Pending quotations', value: overview?.stats.pending_quotations ?? 0, icon: TrendingUp },
    { label: 'Awaiting payment', value: overview?.stats.awaiting_payment ?? 0, icon: Wallet },
    { label: 'Supplier confirmations', value: overview?.stats.supplier_pending ?? 0, icon: BellRing },
  ];

  return (
    <AdminShell title="Reservations" badge={overview?.stats.new_enquiries}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Operations</p>
            <h2 className="mt-1 text-2xl font-semibold">Reservations</h2>
            <p className="max-w-2xl text-sm text-foreground">
              Every enquiry, quotation, payment and supplier confirmation in one place. A payment never
              confirms a booking on its own — supplier services must be confirmed first.
            </p>
          </div>
          <button
            onClick={() => {
              loadOverview();
              loadReservations();
            }}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold hover:bg-surface"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>

        {overviewError ? (
          <div className="rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground">
            {overviewError}{' '}
            <button onClick={loadOverview} className="font-semibold underline">
              Retry
            </button>
          </div>
        ) : overviewLoading ? (
          <SkeletonCards count={4} />
        ) : (
          <>
            {overview?.degraded && overview.notice ? (
              <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground">
                {overview.notice}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-2xl border border-border bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-muted-foreground">{label}</p>
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label="Confirmed" value={String(overview?.stats.confirmed ?? 0)} />
              <Metric label="Departures · next 30 days" value={String(overview?.stats.upcoming_departures ?? 0)} />
              <Metric label="Outstanding balance" value={formatMoney(overview?.stats.outstanding_balance ?? 0, 'KES')} />
              <Metric label="Payments received" value={formatMoney(overview?.stats.payments_received ?? 0, 'KES')} />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <Panel
                title="New enquiries"
                empty="No new enquiries. New website requests appear here immediately."
                action={<Link href="#all" className="text-xs font-semibold underline">View all</Link>}
              >
                {(overview?.newEnquiries || []).map((row) => (
                  <QueueRow key={row.id} reservation={row} subtitle={row.safari_name || 'Enquiry'} />
                ))}
              </Panel>

              <Panel
                title="Supplier confirmations pending"
                empty="No supplier services are waiting on a confirmation."
              >
                {(overview?.pendingSupplierItems || []).map((item) => (
                  <Link
                    key={item.id}
                    href={`/auth/dashboard/reservations/${item.booking_id}`}
                    className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-b-0 hover:bg-surface"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.suppliers?.name || 'Supplier'} · {item.bookings?.booking_ref || `#${item.booking_id}`}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                ))}
              </Panel>

              <Panel title="Upcoming departures" empty="No departures in the next few weeks.">
                {(overview?.upcomingDepartures || []).map((row) => (
                  <QueueRow
                    key={row.id}
                    reservation={row}
                    subtitle={`${formatDate(row.arrival_date)} · ${row.booking_status ? STATUS_LABELS[row.booking_status as keyof typeof STATUS_LABELS] : ''}`}
                  />
                ))}
              </Panel>

              <Panel title="Outstanding balances" empty="Every reservation is settled.">
                {(overview?.outstandingBalances || []).map((row) => (
                  <QueueRow
                    key={row.id}
                    reservation={row}
                    subtitle={`${formatMoney(row.balance_due, row.currency || 'KES')} due of ${formatMoney(row.total_price, row.currency || 'KES')}`}
                  />
                ))}
              </Panel>
            </div>
          </>
        )}

        <div id="all" className="rounded-2xl border border-border bg-white p-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative xl:col-span-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search reference, name, email, phone, service…"
                aria-label="Search reservations"
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm outline-none focus:border-foreground focus:bg-white"
              />
            </div>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by reservation status"
              className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm"
            >
              <option value="">All reservation statuses</option>
              {RESERVATION_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
            <select
              value={paymentStatus}
              onChange={(event) => {
                setPaymentStatus(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by payment status"
              className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm"
            >
              <option value="">All payment statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partially paid</option>
              <option value="paid">Paid</option>
            </select>
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by service type"
              className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm"
            >
              <option value="">All service types</option>
              <option value="safari">Safari</option>
              <option value="excursion">Excursion</option>
              <option value="transfer">Transfer</option>
              <option value="hotel">Hotel</option>
              <option value="custom">Custom</option>
            </select>
            <label className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground">
              From
              <input
                type="date"
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
                className="w-full bg-transparent text-sm text-foreground outline-none"
              />
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground">
              To
              <input
                type="date"
                value={to}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
                className="w-full bg-transparent text-sm text-foreground outline-none"
              />
            </label>
            <button
              onClick={resetFilters}
              className="rounded-xl border border-border px-3 py-2.5 text-sm font-semibold hover:bg-surface"
            >
              Reset{activeFilterCount ? ` (${activeFilterCount})` : ''}
            </button>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground">
            {error}{' '}
            <button onClick={loadReservations} className="font-semibold underline">
              Retry
            </button>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-border bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Travel date</th>
                  <th className="px-4 py-3">Guests</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <SkeletonRows rows={8} columns={10} />
                ) : reservations.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-16 text-center">
                      <p className="text-sm font-semibold">No reservations match these filters.</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Clear the filters, or wait for the next website enquiry to arrive.
                      </p>
                    </td>
                  </tr>
                ) : (
                  reservations.map((row) => (
                    <tr key={row.id} className="border-b border-border last:border-b-0 hover:bg-surface/60">
                      <td className="px-4 py-3 font-semibold">
                        <Link href={`/auth/dashboard/reservations/${row.id}`} className="underline-offset-2 hover:underline">
                          {row.booking_ref || `#${row.id}`}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">
                          {row.first_name} {row.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">{row.email || row.whatsapp || '—'}</p>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3">
                        {row.safari_name || 'Custom'}
                        <span className="ml-2 rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                          {row.booking_type || 'safari'}
                        </span>
                      </td>
                      <td className="px-4 py-3">{formatDate(row.arrival_date)}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {Number(row.adults || 0) + Number(row.children || 0)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{formatMoney(row.total_price, row.currency || 'KES')}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(row.balance_due, row.currency || 'KES')}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.booking_status || row.reservation_status} />
                      </td>
                      <td className="px-4 py-3">
                        <PaymentBadge status={row.payment_status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/auth/dashboard/reservations/${row.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-surface"
                        >
                          Manage <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>
              {total} reservation{total === 1 ? '' : 's'} · page {page} of {pageCount}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                disabled={page >= pageCount}
                className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Panel({
  title,
  empty,
  action,
  children,
}: {
  title: string;
  empty: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <section className="rounded-2xl border border-border bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      <div className="mt-2">
        {hasChildren ? children : <p className="py-4 text-xs text-muted-foreground">{empty}</p>}
      </div>
    </section>
  );
}

function QueueRow({ reservation, subtitle }: { reservation: Reservation; subtitle: string }) {
  return (
    <Link
      href={`/auth/dashboard/reservations/${reservation.id}`}
      className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-b-0 hover:bg-surface"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {reservation.first_name} {reservation.last_name}
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            {reservation.booking_ref || `#${reservation.id}`}
          </span>
        </p>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <StatusBadge status={reservation.booking_status} />
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </Link>
  );
}
