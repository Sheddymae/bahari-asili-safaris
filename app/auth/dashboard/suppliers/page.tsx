'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import { SkeletonCards, formatMoney } from '@/components/admin/reservations/StatusBadge';

type SupplierService = {
  id: number;
  name: string;
  service_type: string;
  unit: string;
  wholesale_price: number | string | null;
  currency: string;
  active: boolean;
};

type Supplier = {
  id: number;
  name: string;
  category: string;
  contact_name?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  website?: string | null;
  address?: string | null;
  country?: string | null;
  default_currency: string;
  payment_terms?: string | null;
  availability_notes?: string | null;
  internal_notes?: string | null;
  active: boolean;
  supplier_services?: SupplierService[];
};

const CATEGORIES = ['hotel', 'lodge', 'camp', 'transfer', 'excursion', 'safari_operator', 'airline', 'other'];
const CURRENCIES = ['USD', 'KES', 'EUR', 'GBP'];
const SERVICE_TYPES = ['safari', 'excursion', 'transfer', 'hotel', 'package', 'other'];
const UNITS = ['per_person', 'per_night', 'per_vehicle', 'per_trip', 'per_group', 'per_day'];

const emptyDraft = {
  name: '',
  category: 'hotel',
  contact_name: '',
  email: '',
  phone: '',
  whatsapp: '',
  website: '',
  address: '',
  country: 'Kenya',
  default_currency: 'USD',
  payment_terms: '',
  availability_notes: '',
  internal_notes: '',
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [draft, setDraft] = useState({ ...emptyDraft });
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState('');
  const [newService, setNewService] = useState({
    name: '',
    service_type: 'hotel',
    unit: 'per_night',
    wholesale_price: '',
    currency: 'USD',
    availability_notes: '',
  });

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(''), 4000);
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      params.set('include_inactive', '1');
      const response = await fetch(`/api/admin/suppliers?${params.toString()}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not load suppliers.');
      setSuppliers(Array.isArray(data.suppliers) ? data.suppliers : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load suppliers.');
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const timer = window.setTimeout(load, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const grouped = useMemo(
    () =>
      CATEGORIES.map((value) => ({
        category: value,
        items: suppliers.filter((supplier) => supplier.category === value),
      })).filter((group) => group.items.length > 0),
    [suppliers],
  );

  function openCreate() {
    setSelected(null);
    setDraft({ ...emptyDraft });
    setShowForm(true);
  }

  function openEdit(supplier: Supplier) {
    setSelected(supplier);
    setDraft({
      name: supplier.name,
      category: supplier.category,
      contact_name: supplier.contact_name || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      whatsapp: supplier.whatsapp || '',
      website: supplier.website || '',
      address: supplier.address || '',
      country: supplier.country || '',
      default_currency: supplier.default_currency || 'USD',
      payment_terms: supplier.payment_terms || '',
      availability_notes: supplier.availability_notes || '',
      internal_notes: supplier.internal_notes || '',
    });
    setShowForm(true);
  }

  async function saveSupplier() {
    if (!draft.name.trim()) {
      notify('A supplier name is required.');
      return;
    }
    setBusy('save');
    try {
      const endpoint = selected ? `/api/admin/suppliers/${selected.id}` : '/api/admin/suppliers';
      const response = await fetch(endpoint, {
        method: selected ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not save the supplier.');
      notify(selected ? 'Supplier updated.' : 'Supplier created.');
      setShowForm(false);
      setSelected(null);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save the supplier.');
    } finally {
      setBusy('');
    }
  }

  async function archiveSupplier(supplier: Supplier) {
    if (!window.confirm(`Delete ${supplier.name}? Suppliers linked to reservations are deactivated instead.`)) return;
    setBusy(`delete-${supplier.id}`);
    try {
      const response = await fetch(`/api/admin/suppliers/${supplier.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not delete the supplier.');
      notify(data.message || (data.deleted ? 'Supplier deleted.' : 'Supplier deactivated.'));
      if (selected?.id === supplier.id) {
        setSelected(null);
        setShowForm(false);
      }
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete the supplier.');
    } finally {
      setBusy('');
    }
  }

  async function addService() {
    if (!selected) return;
    if (!newService.name.trim()) {
      notify('Give the service a name.');
      return;
    }
    setBusy('service-add');
    try {
      const response = await fetch(`/api/admin/suppliers/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_service', ...newService }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not add the service.');
      setNewService({
        name: '',
        service_type: 'hotel',
        unit: 'per_night',
        wholesale_price: '',
        currency: selected.default_currency || 'USD',
        availability_notes: '',
      });
      notify('Service added to the supplier catalogue.');
      await load();
      const refreshed = await fetch(`/api/admin/suppliers/${selected.id}`, { cache: 'no-store' }).then((res) => res.json());
      if (refreshed.success) setSelected(refreshed.supplier);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add the service.');
    } finally {
      setBusy('');
    }
  }

  async function removeService(serviceId: number) {
    if (!selected) return;
    if (!window.confirm('Remove this service from the supplier catalogue?')) return;
    setBusy(`service-${serviceId}`);
    try {
      const response = await fetch(`/api/admin/suppliers/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove_service', service_id: serviceId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not remove the service.');
      notify('Service removed.');
      const refreshed = await fetch(`/api/admin/suppliers/${selected.id}`, { cache: 'no-store' }).then((res) => res.json());
      if (refreshed.success) setSelected(refreshed.supplier);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove the service.');
    } finally {
      setBusy('');
    }
  }

  return (
    <AdminShell title="Suppliers">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Operations</p>
            <h2 className="mt-1 text-2xl font-semibold">Suppliers</h2>
            <p className="max-w-2xl text-sm text-foreground">
              External hotels, lodges, transfer operators and experience providers. Wholesale cost is internal
              only and is never sent to a customer-facing page or document.
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-foreground px-3 py-2 text-sm font-semibold text-background">
              <Plus className="h-4 w-4" /> New supplier
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search supplier name, contact or email…"
              aria-label="Search suppliers"
              className="w-full rounded-xl border border-border bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-foreground"
            />
          </div>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {value.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <div className="rounded-xl border border-border bg-white px-4 py-3 text-sm">
            {error}{' '}
            <button onClick={load} className="font-semibold underline">
              Retry
            </button>
          </div>
        ) : null}

        {loading ? (
          <SkeletonCards count={3} />
        ) : suppliers.length === 0 ? (
          <div className="rounded-2xl border border-border bg-white p-10 text-center">
            <p className="text-sm font-semibold">No suppliers yet.</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add the hotels, lodges and operators you work with so supplier costs and confirmations can be tracked.
            </p>
            <button onClick={openCreate} className="mt-4 rounded-xl bg-foreground px-4 py-2 text-sm font-semibold text-background">
              Add the first supplier
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map((group) => (
              <section key={group.category} className="rounded-2xl border border-border bg-white">
                <header className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h3 className="text-sm font-semibold capitalize">{group.category.replace('_', ' ')}</h3>
                  <span className="text-xs text-muted-foreground">{group.items.length}</span>
                </header>
                <ul>
                  {group.items.map((supplier) => (
                    <li key={supplier.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {supplier.name}
                          {!supplier.active ? (
                            <span className="ml-2 rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                              inactive
                            </span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[supplier.contact_name, supplier.email, supplier.phone].filter(Boolean).join(' · ') || 'No contact details'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {(supplier.supplier_services || []).length} service{(supplier.supplier_services || []).length === 1 ? '' : 's'}
                        </span>
                        <button onClick={() => openEdit(supplier)} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-surface">
                          Manage
                        </button>
                        <button
                          onClick={() => archiveSupplier(supplier)}
                          disabled={busy === `delete-${supplier.id}`}
                          className="rounded-lg border border-border p-1.5 hover:bg-surface disabled:opacity-40"
                          title="Delete or deactivate"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {showForm ? (
        <div className="fixed inset-0 z-[60] bg-foreground/40 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
          <div className="ml-auto flex h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-border p-5">
              <div>
                <p className="text-xs text-muted-foreground">{selected ? `Supplier #${selected.id}` : 'New supplier'}</p>
                <h3 className="text-lg font-semibold">{selected ? selected.name : 'Add a supplier'}</h3>
              </div>
              <button onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-surface" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name">
                  <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Category">
                  <select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm">
                    {CATEGORIES.map((value) => (
                      <option key={value} value={value}>
                        {value.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Contact name">
                  <input value={draft.contact_name} onChange={(event) => setDraft({ ...draft, contact_name: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Email">
                  <input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Phone">
                  <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="WhatsApp">
                  <input value={draft.whatsapp} onChange={(event) => setDraft({ ...draft, whatsapp: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Website">
                  <input value={draft.website} onChange={(event) => setDraft({ ...draft, website: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Country">
                  <input value={draft.country} onChange={(event) => setDraft({ ...draft, country: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Wholesale currency">
                  <select value={draft.default_currency} onChange={(event) => setDraft({ ...draft, default_currency: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm">
                    {CURRENCIES.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Address">
                  <input value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
              </div>
              <div className="mt-3 grid gap-3">
                <Field label="Payment terms">
                  <input value={draft.payment_terms} onChange={(event) => setDraft({ ...draft, payment_terms: event.target.value })} placeholder="e.g. 30% deposit, balance 14 days before arrival" className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Availability notes">
                  <textarea value={draft.availability_notes} onChange={(event) => setDraft({ ...draft, availability_notes: event.target.value })} rows={2} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
                <Field label="Internal notes (never shared)">
                  <textarea value={draft.internal_notes} onChange={(event) => setDraft({ ...draft, internal_notes: event.target.value })} rows={2} className="w-full rounded-lg border border-border p-2.5 text-sm" />
                </Field>
              </div>

              {selected ? (
                <div className="mt-5 rounded-xl border border-border p-3">
                  <h4 className="text-sm font-semibold">Catalogue</h4>
                  <p className="text-xs text-muted-foreground">Wholesale prices are internal. They never appear on the website.</p>
                  <ul className="mt-2 space-y-1.5">
                    {(selected.supplier_services || []).length === 0 ? (
                      <li className="text-xs text-muted-foreground">No services recorded yet.</li>
                    ) : (
                      (selected.supplier_services || []).map((service) => (
                        <li key={service.id} className="flex items-center justify-between gap-2 border-b border-border pb-1.5 text-xs last:border-b-0">
                          <div>
                            <p className="font-medium">{service.name}</p>
                            <p className="text-muted-foreground">
                              {service.service_type} · {service.unit.replace('_', ' ')} ·{' '}
                              {service.wholesale_price != null ? formatMoney(service.wholesale_price, service.currency) : 'Price on request'}
                            </p>
                          </div>
                          <button
                            onClick={() => removeService(service.id)}
                            disabled={busy === `service-${service.id}`}
                            className="rounded border border-border p-1 hover:bg-surface disabled:opacity-40"
                            aria-label="Remove service"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </li>
                      ))
                    )}
                  </ul>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <Field label="Service name">
                      <input value={newService.name} onChange={(event) => setNewService({ ...newService, name: event.target.value })} className="w-full rounded-lg border border-border p-2 text-xs" />
                    </Field>
                    <Field label="Type">
                      <select value={newService.service_type} onChange={(event) => setNewService({ ...newService, service_type: event.target.value })} className="w-full rounded-lg border border-border p-2 text-xs">
                        {SERVICE_TYPES.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Unit">
                      <select value={newService.unit} onChange={(event) => setNewService({ ...newService, unit: event.target.value })} className="w-full rounded-lg border border-border p-2 text-xs">
                        {UNITS.map((value) => (
                          <option key={value} value={value}>
                            {value.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Wholesale price">
                        <input type="number" min="0" step="0.01" value={newService.wholesale_price} onChange={(event) => setNewService({ ...newService, wholesale_price: event.target.value })} className="w-full rounded-lg border border-border p-2 text-xs" />
                      </Field>
                      <Field label="Currency">
                        <select value={newService.currency} onChange={(event) => setNewService({ ...newService, currency: event.target.value })} className="w-full rounded-lg border border-border p-2 text-xs">
                          {CURRENCIES.map((value) => (
                            <option key={value} value={value}>
                              {value}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                  </div>
                  <button
                    onClick={addService}
                    disabled={busy === 'service-add'}
                    className="mt-2 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-surface disabled:opacity-40"
                  >
                    {busy === 'service-add' ? 'Adding…' : 'Add service'}
                  </button>
                </div>
              ) : null}
            </div>

            <footer className="flex items-center justify-end gap-2 border-t border-border p-4">
              <button onClick={() => setShowForm(false)} className="rounded-lg border border-border px-3 py-2 text-sm font-semibold">
                Cancel
              </button>
              <button
                onClick={saveSupplier}
                disabled={busy === 'save'}
                className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background disabled:opacity-50"
              >
                {busy === 'save' ? 'Saving…' : selected ? 'Save changes' : 'Create supplier'}
              </button>
            </footer>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="fixed bottom-5 right-5 z-[80] max-w-sm rounded-xl bg-foreground px-4 py-3 text-sm font-medium text-background shadow-xl">
          {toast}
        </div>
      ) : null}
    </AdminShell>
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
