'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Check, FileText, Mail, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import {
  PaymentBadge,
  SkeletonCards,
  StatusBadge,
  formatDate,
  formatMoney,
} from '@/components/admin/reservations/StatusBadge';
import { RESERVATION_STATUSES, STATUS_LABELS, type ReservationStatus } from '@/lib/reservation-status';

type Reservation = Record<string, any>;

type ServiceItem = {
  id: number;
  service_type: string;
  title: string;
  description?: string | null;
  supplier_id?: number | null;
  supplier_cost?: number | string | null;
  supplier_currency?: string | null;
  quantity: number | string;
  unit_price: number | string;
  currency: string;
  total_price: number | string;
  start_date?: string | null;
  end_date?: string | null;
  supplier_confirmation_status: string;
  supplier_booking_ref?: string | null;
  suppliers?: { id?: number; name?: string; category?: string } | null;
};

type Supplier = { id: number; name: string; category: string; default_currency: string };

type PaymentRow = {
  id: number;
  receipt_number: string;
  amount: number | string;
  currency: string;
  method: string;
  status: string;
  direction?: string;
  provider?: string | null;
  reference?: string | null;
  created_at?: string;
};

const PAYMENT_METHODS = ['Cash', 'Bank', 'M-Pesa', 'Card', 'Link', 'PayPal'] as const
;

export default function ReservationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [gate, setGate] = useState<{ required: boolean; pending: number; declined: number; confirmed: number } | null>(null);
  const [history, setHistory] = useState<Array<Record<string, any>>>([]);
  const [allowed, setAllowed] = useState<ReservationStatus[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState('');

  // pricing / admin form
  const [total, setTotal] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [depositAmount, setDepositAmount] = useState('');
  const [paymentDeadline, setPaymentDeadline] = useState('');
  const [notes, setNotes] = useState('');

  // payment form
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentReference, setPaymentReference] = useState('');

  // status form
  const [nextStatus, setNextStatus] = useState('');
  const [statusReason, setStatusReason] = useState('');

  // service form
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [serviceDraft, setServiceDraft] = useState({
    title: '',
    service_type: 'hotel',
    supplier_id: '',
    supplier_cost: '',
    supplier_currency: 'USD',
    quantity: '1',
    unit_price: '',
    currency: 'USD',
    start_date: '',
    end_date: '',
  });

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(''), 4000);
  }

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [reservationRes, servicesRes, confirmationRes, statusRes, suppliersRes] = await Promise.all([
        fetch(`/api/admin/reservations/${id}`, { cache: 'no-store' }),
        fetch(`/api/admin/reservations/${id}/services`, { cache: 'no-store' }),
        fetch(`/api/admin/reservations/${id}/confirmation`, { cache: 'no-store' }),
        fetch(`/api/admin/reservations/${id}/status`, { cache: 'no-store' }),
        fetch('/api/admin/suppliers', { cache: 'no-store' }),
      ]);

      const reservationData = await reservationRes.json();
      if (!reservationRes.ok || !reservationData.success) {
        throw new Error(reservationData.error || 'Could not load the reservation.');
      }
      const booking = reservationData.reservation as Reservation;
      setReservation(booking);
      setPayments(Array.isArray(reservationData.payments) ? reservationData.payments : []);

      setTotal(booking.total_price == null ? '' : String(booking.total_price));
      setCurrency(booking.currency || 'USD');
      setDepositAmount(booking.deposit_amount == null ? '' : String(booking.deposit_amount));
      setPaymentDeadline(booking.payment_deadline || '');
      setNotes(booking.admin_notes || '');

      const servicesData = await servicesRes.json();
      setItems(Array.isArray(servicesData.items) ? servicesData.items : []);

      const confirmationData = await confirmationRes.json();
      if (confirmationData.success) setGate(confirmationData.gate || null);

      const statusData = await statusRes.json();
      if (statusData.success) {
        setHistory(Array.isArray(statusData.history) ? statusData.history : []);
        setAllowed(Array.isArray(statusData.allowed) ? statusData.allowed : []);
      }

      const suppliersData = await suppliersRes.json();
      if (suppliersData.success) setSuppliers(Array.isArray(suppliersData.suppliers) ? suppliersData.suppliers : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the reservation.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const itemsSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.total_price || 0), 0),
    [items],
  );

  async function savePricing() {
    if (!reservation) return;
    setBusy('save');
    try {
      const price = Number(total);
      if (!Number.isFinite(price) || price < 0) throw new Error('Enter a valid total price.');
      const deposit = depositAmount === '' ? null : Number(depositAmount);
      if (deposit != null && (!Number.isFinite(deposit) || deposit < 0)) throw new Error('Enter a valid deposit.');

      const response = await fetch(`/api/admin/reservations/${reservation.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          total_price: price,
          total_amount: price,
          currency,
          admin_notes: notes,
          deposit_amount: deposit,
          deposit_required: deposit != null && deposit > 0,
          payment_deadline: paymentDeadline || null,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Save failed.');
      setReservation(data.reservation);
      notify('Reservation pricing saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy('');
    }
  }

  async function recordPayment() {
    if (!reservation) return;
    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      notify('Enter a payment amount greater than zero.');
      return;
    }
    if (!paymentMethod) {
      notify('Select a payment method.');
      return;
    }
    setBusy('payment');
    try {
      const response = await fetch(`/api/admin/reservations/${reservation.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'record_payment',
          amount,
          payment_method: paymentMethod,
          reference: paymentReference || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Payment could not be recorded.');
      setPaymentAmount('');
      setPaymentReference('');
      notify('Payment recorded. A payment does not confirm the booking on its own.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Payment could not be recorded.');
    } finally {
      setBusy('');
    }
  }

  async function changeStatus() {
    if (!reservation || !nextStatus) return;
    setBusy('status');
    try {
      const response = await fetch(`/api/admin/reservations/${reservation.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, reason: statusReason || undefined }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Status change failed.');
      setNextStatus('');
      setStatusReason('');
      notify(`Status set to ${STATUS_LABELS[nextStatus as ReservationStatus]}.`);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status change failed.');
    } finally {
      setBusy('');
    }
  }

  async function addService() {
    if (!reservation) return;
    setBusy('service-add');
    try {
      if (!serviceDraft.title.trim()) throw new Error('Give the service a title.');
      const response = await fetch(`/api/admin/reservations/${reservation.id}/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: serviceDraft.title,
          service_type: serviceDraft.service_type,
          supplier_id: serviceDraft.supplier_id || null,
          supplier_cost: serviceDraft.supplier_cost || null,
          supplier_currency: serviceDraft.supplier_currency,
          quantity: serviceDraft.quantity || 1,
          unit_price: serviceDraft.unit_price || 0,
          currency: serviceDraft.currency,
          start_date: serviceDraft.start_date || null,
          end_date: serviceDraft.end_date || null,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not add the service.');
      setServiceDraft({
        title: '',
        service_type: 'hotel',
        supplier_id: '',
        supplier_cost: '',
        supplier_currency: 'USD',
        quantity: '1',
        unit_price: '',
        currency: serviceDraft.currency,
        start_date: '',
        end_date: '',
      });
      setShowServiceForm(false);
      notify('Service added.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add the service.');
    } finally {
      setBusy('');
    }
  }

  async function removeService(itemId: number) {
    if (!reservation) return;
    if (!window.confirm('Remove this service from the reservation?')) return;
    setBusy(`service-${itemId}`);
    try {
      const response = await fetch(`/api/admin/reservations/${reservation.id}/services?id=${itemId}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not remove the service.');
      notify('Service removed.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove the service.');
    } finally {
      setBusy('');
    }
  }

  async function recalculate() {
    if (!reservation) return;
    setBusy('recalculate');
    try {
      const response = await fetch(`/api/admin/reservations/${reservation.id}/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'recalculate' }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not recalculate.');
      notify(`Total recalculated from ${data.itemCount} service line(s).`);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not recalculate.');
    } finally {
      setBusy('');
    }
  }

  async function supplierAction(action: 'request' | 'record', itemId?: number, status = 'confirmed', supplierRef?: string) {
    if (!reservation) return;
    setBusy(`supplier-${itemId || 'all'}-${action}`);
    try {
      const response = await fetch(`/api/admin/reservations/${reservation.id}/confirmation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, item_id: itemId, status, supplier_booking_ref: supplierRef || undefined }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Supplier action failed.');
      notify(data.message || 'Supplier confirmation updated.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Supplier action failed.');
    } finally {
      setBusy('');
    }
  }

  async function generateDocument(action: string) {
    if (!reservation) return;
    setBusy(`doc-${action}`);
    try {
      const response = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: reservation.id, action }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Document generation failed.');
      if (data.url) window.open(data.url, '_blank', 'noopener,noreferrer');
      notify('Document generated.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Document generation failed.');
    } finally {
      setBusy('');
    }
  }

  if (loading) {
    return (
      <AdminShell title="Reservation">
        <div className="space-y-4">
          <SkeletonCards count={4} />
          <SkeletonCards count={2} />
        </div>
      </AdminShell>
    );
  }

  if (error || !reservation) {
    return (
      <AdminShell title="Reservation">
        <div className="rounded-2xl border border-border bg-white p-8 text-center">
          <p className="text-sm font-semibold">{error || 'Reservation not found.'}</p>
          <div className="mt-4 flex justify-center gap-2">
            <button onClick={load} className="rounded-xl border border-border px-3 py-2 text-sm font-semibold">
              Retry
            </button>
            <Link href="/auth/dashboard/reservations" className="rounded-xl bg-foreground px-3 py-2 text-sm font-semibold text-background">
              Back to reservations
            </Link>
          </div>
        </div>
      </AdminShell>
    );
  }

  const status = (reservation.booking_status || 'new_enquiry') as ReservationStatus;
  const balance = reservation.balance_due ?? Math.max(0, Number(reservation.total_price || 0) - Number(reservation.amount_paid || 0));

  return (
    <AdminShell title={reservation.booking_ref || 'Reservation'}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link href="/auth/dashboard/reservations" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> All reservations
            </Link>
            <h2 className="mt-2 text-2xl font-semibold">{reservation.booking_ref || `#${reservation.id}`}</h2>
            <p className="text-sm text-foreground">
              {reservation.first_name} {reservation.last_name} · {reservation.safari_name || 'Custom'} ·{' '}
              {formatDate(reservation.arrival_date)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={status} />
              <PaymentBadge status={reservation.payment_status} />
              <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold uppercase text-muted-foreground">
                {reservation.booking_type || 'safari'}
              </span>
              {gate?.pending ? (
                <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold">
                  {gate.pending} supplier confirmation{gate.pending === 1 ? '' : 's'} pending
                </span>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 self-start">
            <Link
              href="/auth/dashboard/quotations"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold"
            >
              <FileText className="h-4 w-4" /> Quotations
            </Link>
            <Link
              href={`/auth/dashboard/business-documents?booking=${encodeURIComponent(reservation.booking_ref || '')}`}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold"
            >
              <FileText className="h-4 w-4" /> Documents
            </Link>
            <button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Total" value={formatMoney(reservation.total_price, reservation.currency)} />
          <Metric label="Paid" value={formatMoney(reservation.amount_paid, reservation.currency)} />
          <Metric label="Balance" value={formatMoney(balance, reservation.currency)} />
          <Metric label="Departure" value={formatDate(reservation.arrival_date)} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
          <div className="space-y-4">
            {/* Services */}
            <section className="rounded-2xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Services &amp; suppliers</h3>
                  <p className="text-xs text-muted-foreground">
                    One row per service. Supplier cost is internal and never shown to the customer.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={recalculate}
                    disabled={busy === 'recalculate' || items.length === 0}
                    className="rounded-lg border border-border px-3 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    Recalculate total
                  </button>
                  <button
                    onClick={() => setShowServiceForm((value) => !value)}
                    className="inline-flex items-center gap-1 rounded-lg bg-foreground px-3 py-2 text-xs font-semibold text-background"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add service
                  </button>
                </div>
              </div>

              {showServiceForm ? (
                <div className="mt-3 rounded-xl border border-border bg-surface p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label="Title">
                      <input
                        value={serviceDraft.title}
                        onChange={(event) => setServiceDraft({ ...serviceDraft, title: event.target.value })}
                        placeholder="e.g. Watamu hotel — 3 nights"
                        className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                      />
                    </Field>
                    <Field label="Type">
                      <select
                        value={serviceDraft.service_type}
                        onChange={(event) => setServiceDraft({ ...serviceDraft, service_type: event.target.value })}
                        className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                      >
                        {['safari', 'excursion', 'transfer', 'hotel', 'package', 'other'].map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Supplier">
                      <select
                        value={serviceDraft.supplier_id}
                        onChange={(event) => setServiceDraft({ ...serviceDraft, supplier_id: event.target.value })}
                        className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                      >
                        <option value="">No supplier (Bahari-owned)</option>
                        {suppliers.map((supplier) => (
                          <option key={supplier.id} value={supplier.id}>
                            {supplier.name} · {supplier.category}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Supplier cost">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={serviceDraft.supplier_cost}
                          onChange={(event) => setServiceDraft({ ...serviceDraft, supplier_cost: event.target.value })}
                          className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                        />
                      </Field>
                      <Field label="Cost currency">
                        <select
                          value={serviceDraft.supplier_currency}
                          onChange={(event) => setServiceDraft({ ...serviceDraft, supplier_currency: event.target.value })}
                          className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                        >
                          {['USD', 'KES', 'EUR', 'GBP'].map((value) => (
                            <option key={value} value={value}>
                              {value}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <Field label="Quantity">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={serviceDraft.quantity}
                        onChange={(event) => setServiceDraft({ ...serviceDraft, quantity: event.target.value })}
                        className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Selling unit price">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={serviceDraft.unit_price}
                          onChange={(event) => setServiceDraft({ ...serviceDraft, unit_price: event.target.value })}
                          className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                        />
                      </Field>
                      <Field label="Sell currency">
                        <select
                          value={serviceDraft.currency}
                          onChange={(event) => setServiceDraft({ ...serviceDraft, currency: event.target.value })}
                          className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                        >
                          {['USD', 'KES', 'EUR', 'GBP'].map((value) => (
                            <option key={value} value={value}>
                              {value}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <Field label="Start date">
                      <input
                        type="date"
                        value={serviceDraft.start_date}
                        onChange={(event) => setServiceDraft({ ...serviceDraft, start_date: event.target.value })}
                        className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                      />
                    </Field>
                    <Field label="End date">
                      <input
                        type="date"
                        value={serviceDraft.end_date}
                        onChange={(event) => setServiceDraft({ ...serviceDraft, end_date: event.target.value })}
                        className="w-full rounded-lg border border-border bg-white p-2.5 text-sm"
                      />
                    </Field>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={addService}
                      disabled={busy === 'service-add'}
                      className="rounded-lg bg-foreground px-3 py-2 text-xs font-semibold text-background disabled:opacity-50"
                    >
                      {busy === 'service-add' ? 'Adding…' : 'Add service'}
                    </button>
                    <button onClick={() => setShowServiceForm(false)} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}

              {Array.isArray(reservation.itinerary_snapshot?.requested_items) &&
              reservation.itinerary_snapshot.requested_items.length > 0 ? (
                <div className="mt-3 rounded-xl border border-border bg-surface p-3">
                  <p className="text-xs font-semibold">Requested by the customer</p>
                  <ul className="mt-2 space-y-1 text-xs">
                    {(reservation.itinerary_snapshot.requested_items as Array<Record<string, any>>).map(
                      (requested, index) => (
                        <li key={`${requested.type}-${index}`} className="flex items-start justify-between gap-3">
                          <span>
                            <span className="font-medium">{requested.title || requested.custom || requested.type}</span>
                            <span className="ml-1 uppercase text-muted-foreground">
                              {requested.type}
                              {requested.vehicle ? ` · ${requested.vehicle}` : ''}
                            </span>
                          </span>
                          <span className="whitespace-nowrap tabular-nums text-muted-foreground">
                            {requested.indicative_total_usd != null
                              ? `≈ ${formatMoney(requested.indicative_total_usd, 'USD')}`
                              : 'On request'}
                          </span>
                        </li>
                      ),
                    )}
                  </ul>
                  {reservation.itinerary_snapshot.requested_payment ? (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Payment preference: {reservation.itinerary_snapshot.requested_payment.mode} ·{' '}
                      {reservation.itinerary_snapshot.requested_payment.currency}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Indicative figures come from the 2027 price list. The quotation is authoritative.
                  </p>
                </div>
              ) : null}

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-3">Service</th>
                      <th className="py-2 pr-3">Supplier</th>
                      <th className="py-2 pr-3">Cost</th>
                      <th className="py-2 pr-3">Qty</th>
                      <th className="py-2 pr-3">Sell</th>
                      <th className="py-2 pr-3">Confirmation</th>
                      <th className="py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-muted-foreground">
                          No service lines yet. Add each service (and its supplier) to itemise this reservation.
                        </td>
                      </tr>
                    ) : (
                      items.map((item) => (
                        <tr key={item.id} className="border-b border-border last:border-b-0 align-top">
                          <td className="py-2.5 pr-3">
                            <p className="font-medium">{item.title}</p>
                            <p className="text-[11px] uppercase text-muted-foreground">{item.service_type}</p>
                          </td>
                          <td className="py-2.5 pr-3 text-xs">{item.suppliers?.name || 'Bahari-owned'}</td>
                          <td className="py-2.5 pr-3 text-xs tabular-nums">
                            {item.supplier_cost != null
                              ? formatMoney(item.supplier_cost, item.supplier_currency || item.currency)
                              : '—'}
                          </td>
                          <td className="py-2.5 pr-3 text-xs tabular-nums">{Number(item.quantity)}</td>
                          <td className="py-2.5 pr-3 text-xs tabular-nums">
                            {formatMoney(item.total_price, item.currency)}
                            <span className="ml-1 text-muted-foreground">
                              ({formatMoney(item.unit_price, item.currency)} ea)
                            </span>
                          </td>
                          <td className="py-2.5 pr-3">
                            <ConfirmationChip status={item.supplier_confirmation_status} />
                            {item.supplier_booking_ref ? (
                              <p className="mt-1 text-[10px] text-muted-foreground">Ref {item.supplier_booking_ref}</p>
                            ) : null}
                          </td>
                          <td className="py-2.5">
                            <div className="flex items-center justify-end gap-1">
                              {item.supplier_id ? (
                                <>
                                  <button
                                    title="Mark supplier confirmed"
                                    onClick={() => supplierAction('record', item.id, 'confirmed')}
                                    disabled={busy.startsWith('supplier-')}
                                    className="rounded-lg border border-border p-1.5 hover:bg-surface disabled:opacity-40"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    title="Mark supplier declined"
                                    onClick={() => supplierAction('record', item.id, 'declined')}
                                    disabled={busy.startsWith('supplier-')}
                                    className="rounded-lg border border-border p-1.5 hover:bg-surface disabled:opacity-40"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              ) : null}
                              <button
                                title="Remove service"
                                onClick={() => removeService(item.id)}
                                disabled={busy === `service-${item.id}`}
                                className="rounded-lg border border-border p-1.5 hover:bg-surface disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-xs">
                <span className="text-muted-foreground">Services subtotal</span>
                <span className="font-semibold tabular-nums">{formatMoney(itemsSubtotal, reservation.currency)}</span>
              </div>

              {gate?.required ? (
                <div className="mt-3 rounded-xl border border-border p-3 text-xs">
                  <p className="font-semibold">Supplier confirmation gate</p>
                  <p className="mt-1 text-muted-foreground">
                    {gate.confirmed} confirmed · {gate.pending} pending · {gate.declined} declined. The reservation
                    cannot be marked confirmed while any supplier is pending or declined.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      onClick={() => supplierAction('request')}
                      disabled={busy.startsWith('supplier-')}
                      className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Request all confirmations
                    </button>
                    <button
                      onClick={() => supplierAction('record', undefined, 'confirmed')}
                      disabled={busy.startsWith('supplier-')}
                      className="rounded-lg bg-foreground px-3 py-1.5 font-semibold text-background disabled:opacity-40"
                    >
                      Record all as confirmed
                    </button>
                  </div>
                </div>
              ) : null}
            </section>

            {/* Payments */}
            <section className="rounded-2xl border border-border bg-white p-4">
              <h3 className="text-sm font-semibold">Payments</h3>
              <p className="text-xs text-muted-foreground">
                Record verified offline payments here. Online payments are credited automatically by the webhook
                after server-side verification.
              </p>

              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(event) => setPaymentAmount(event.target.value)}
                  placeholder="Amount"
                  aria-label="Payment amount"
                  className="rounded-lg border border-border p-2.5 text-sm"
                />
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  aria-label="Payment method"
                  className="rounded-lg border border-border p-2.5 text-sm"
                >
                  <option value="">Payment method</option>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
                <input
                  value={paymentReference}
                  onChange={(event) => setPaymentReference(event.target.value)}
                  placeholder="Transaction reference"
                  aria-label="Transaction reference"
                  className="rounded-lg border border-border p-2.5 text-sm"
                />
                <button
                  onClick={recordPayment}
                  disabled={busy === 'payment'}
                  className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-semibold text-background disabled:opacity-50"
                >
                  {busy === 'payment' ? 'Recording…' : 'Record'}
                </button>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[620px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-3">Receipt</th>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Method</th>
                      <th className="py-2 pr-3">Reference</th>
                      <th className="py-2 pr-3">Amount</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-xs text-muted-foreground">
                          No payments recorded yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((payment) => (
                        <tr key={payment.id} className="border-b border-border last:border-b-0">
                          <td className="py-2 pr-3 font-medium">{payment.receipt_number}</td>
                          <td className="py-2 pr-3 text-xs">{formatDate(payment.created_at)}</td>
                          <td className="py-2 pr-3 text-xs">
                            {payment.method}
                            {payment.provider ? <span className="ml-1 text-muted-foreground">({payment.provider})</span> : null}
                          </td>
                          <td className="py-2 pr-3 text-xs">{payment.reference || '—'}</td>
                          <td className="py-2 pr-3 tabular-nums">{formatMoney(payment.amount, payment.currency)}</td>
                          <td className="py-2 text-xs capitalize">
                            {payment.direction === 'refund' ? 'Refund · ' : ''}
                            {payment.status}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* History */}
            <section className="rounded-2xl border border-border bg-white p-4">
              <h3 className="text-sm font-semibold">Status history</h3>
              <ul className="mt-2 space-y-2">
                {history.length === 0 ? (
                  <li className="text-xs text-muted-foreground">No transitions recorded yet.</li>
                ) : (
                  history.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-center gap-2 border-b border-border pb-2 text-xs last:border-b-0">
                      <span className="font-semibold">{STATUS_LABELS[entry.to_status as ReservationStatus] || entry.to_status}</span>
                      <span className="text-muted-foreground">
                        from {entry.from_status ? STATUS_LABELS[entry.from_status as ReservationStatus] || entry.from_status : '—'}
                      </span>
                      <span className="text-muted-foreground">· {formatDate(entry.created_at)}</span>
                      {entry.changed_by ? <span className="text-muted-foreground">· {entry.changed_by}</span> : null}
                      {entry.reason ? <span className="w-full text-muted-foreground">{entry.reason}</span> : null}
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>

          <div className="space-y-4">
            {/* Status */}
            <section className="rounded-2xl border border-border bg-white p-4">
              <h3 className="text-sm font-semibold">Lifecycle</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {STATUS_LABELS[status]}. Only valid transitions are offered.
              </p>
              <div className="mt-3 space-y-2">
                <select
                  value={nextStatus}
                  onChange={(event) => setNextStatus(event.target.value)}
                  aria-label="Next status"
                  className="w-full rounded-lg border border-border p-2.5 text-sm"
                >
                  <option value="">Choose next status…</option>
                  {allowed
                    .filter((value) => value !== status && RESERVATION_STATUSES.includes(value))
                    .map((value) => (
                      <option key={value} value={value}>
                        {STATUS_LABELS[value]}
                      </option>
                    ))}
                </select>
                <textarea
                  value={statusReason}
                  onChange={(event) => setStatusReason(event.target.value)}
                  rows={2}
                  placeholder="Reason or internal note (required for cancellations)"
                  className="w-full rounded-lg border border-border p-2.5 text-sm"
                />
                <button
                  onClick={changeStatus}
                  disabled={!nextStatus || busy === 'status'}
                  className="w-full rounded-lg bg-foreground px-3 py-2 text-sm font-semibold text-background disabled:opacity-50"
                >
                  {busy === 'status' ? 'Updating…' : 'Update status'}
                </button>
                {status !== 'confirmed' && reservation.supplier_confirmation_required ? (
                  <p className="text-[11px] text-muted-foreground">
                    Confirmation requires every supplier to be confirmed and at least a deposit recorded.
                  </p>
                ) : null}
              </div>
            </section>

            {/* Pricing */}
            <section className="rounded-2xl border border-border bg-white p-4">
              <h3 className="text-sm font-semibold">Pricing &amp; payment terms</h3>
              <div className="mt-3 grid gap-2">
                <Field label="Total (quotation is authoritative)">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={total}
                    onChange={(event) => setTotal(event.target.value)}
                    className="w-full rounded-lg border border-border p-2.5 text-sm"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Currency">
                    <select
                      value={currency}
                      onChange={(event) => setCurrency(event.target.value)}
                      className="w-full rounded-lg border border-border p-2.5 text-sm"
                    >
                      {['USD', 'KES', 'EUR', 'GBP'].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Deposit">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={depositAmount}
                      onChange={(event) => setDepositAmount(event.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-border p-2.5 text-sm"
                    />
                  </Field>
                </div>
                <Field label="Payment deadline">
                  <input
                    type="date"
                    value={paymentDeadline || ''}
                    onChange={(event) => setPaymentDeadline(event.target.value)}
                    className="w-full rounded-lg border border-border p-2.5 text-sm"
                  />
                </Field>
                <Field label="Internal notes (never shown to the customer)">
                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-border p-2.5 text-sm"
                  />
                </Field>
                <button
                  onClick={savePricing}
                  disabled={busy === 'save'}
                  className="rounded-lg bg-foreground px-3 py-2 text-sm font-semibold text-background disabled:opacity-50"
                >
                  {busy === 'save' ? 'Saving…' : 'Save pricing'}
                </button>
              </div>
            </section>

            {/* Customer */}
            <section className="rounded-2xl border border-border bg-white p-4">
              <h3 className="text-sm font-semibold">Customer</h3>
              <dl className="mt-2 space-y-1.5 text-xs">
                {[
                  ['Email', reservation.email],
                  ['WhatsApp', reservation.whatsapp],
                  ['Nationality', reservation.nationality],
                  ['Travellers', `${reservation.adults || 0} adults, ${reservation.children || 0} children`],
                  ['Pickup', reservation.pickup_location],
                  ['Hotel', reservation.hotel_name],
                  ['Created', formatDate(reservation.created_at)],
                  ['Quotation ref', reservation.quotation_ref],
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium">{value ? String(value) : '—'}</dd>
                  </div>
                ))}
              </dl>
              {reservation.message ? (
                <p className="mt-3 rounded-lg bg-surface p-2.5 text-xs text-foreground">{reservation.message}</p>
              ) : null}
            </section>

            {/* Documents */}
            <section className="rounded-2xl border border-border bg-white p-4">
              <h3 className="text-sm font-semibold">Documents</h3>
              <p className="text-xs text-muted-foreground">Generated from the same PDF generators the site already uses.</p>
              <div className="mt-3 grid gap-2">
                {[
                  ['invoice', 'Invoice'],
                  ['voucher', 'Voucher'],
                  ['receipt', 'Payment receipt'],
                  ['itinerary', 'Itinerary'],
                  ['visa_support', 'Visa support letter'],
                ].map(([action, label]) => (
                  <button
                    key={action}
                    onClick={() => generateDocument(action)}
                    disabled={busy === `doc-${action}`}
                    className="inline-flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-surface disabled:opacity-40"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5" /> {label}
                    </span>
                    <span className="text-muted-foreground">{busy === `doc-${action}` ? 'Working…' : 'Generate'}</span>
                  </button>
                ))}
                <Link
                  href={`/api/admin/export?search=${encodeURIComponent(reservation.booking_ref || '')}`}
                  className="inline-flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-surface"
                >
                  <span className="inline-flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5" /> Export row (CSV)
                  </span>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>

      {toast ? (
        <div className="fixed bottom-5 right-5 z-[80] max-w-sm rounded-xl bg-foreground px-4 py-3 text-sm font-medium text-background shadow-xl">
          {toast}
        </div>
      ) : null}
    </AdminShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[11px] font-semibold text-muted-foreground">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

function ConfirmationChip({ status }: { status: string }) {
  const label =
    status === 'confirmed' ? 'Confirmed' : status === 'declined' ? 'Declined' : status === 'pending' ? 'Pending' : 'Not required';
  const className =
    status === 'confirmed'
      ? 'border-foreground bg-foreground text-background'
      : status === 'pending'
        ? 'border-primary/40 bg-primary/10 text-foreground'
        : status === 'declined'
          ? 'border-border bg-white text-muted-foreground'
          : 'border-border bg-surface text-muted-foreground';
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${className}`}>{label}</span>;
}
