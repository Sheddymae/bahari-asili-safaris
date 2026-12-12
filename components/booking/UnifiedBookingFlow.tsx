'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Plus,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import NationalitySelect from '@/components/NationalitySelect';
import { Button, buttonClasses } from '@/components/ui/Button';
import { isCountry } from '@/lib/countries';
import { excursions } from '@/lib/tours-data';
import { safaris } from '@/lib/safari-catalogue';
import {
  PRICING_SOURCE,
  TRANSFER_PRICES,
  getExcursionPriceById,
  getTransferPrice,
  resolveSafariPrice,
} from '@/lib/pricing-2027';
import { bookingFlowCopy, type BookingFlowCopy } from '@/lib/booking-flow-i18n';
import { whatsappHref } from '@/lib/contact-info';

/* -------------------------------------------------------------------------- */
/* types                                                                       */
/* -------------------------------------------------------------------------- */

type ServiceType = 'safari' | 'excursion' | 'transfer' | 'hotel' | 'package';
type Vehicle = 'saloon' | 'minivan' | 'landCruiser';
type PaymentMode = 'quote' | 'deposit' | 'full';
type FlowCurrency = 'USD' | 'KES' | 'EUR' | 'GBP';

interface ServiceItem {
  uid: string;
  type: ServiceType;
  ref: string;
  custom: string;
  vehicle: Vehicle;
}

interface CustomerForm {
  firstName: string;
  lastName: string;
  email: string;
  whatsapp: string;
  nationality: string;
}

interface SubmitResult {
  bookingRef: string;
  invoiceDataUrl: string | null;
  invoiceFilename: string | null;
  voucherDataUrl: string | null;
  voucherFilename: string | null;
  emailSent: boolean;
}

const SERVICE_TYPES: ServiceType[] = ['safari', 'excursion', 'transfer', 'hotel', 'package'];
const CURRENCIES: FlowCurrency[] = ['USD', 'KES', 'EUR', 'GBP'];

const intlLocales: Record<string, string> = {
  en: 'en-KE',
  it: 'it-IT',
  fr: 'fr-FR',
  es: 'es-ES',
  de: 'de-DE',
  ar: 'ar',
  zh: 'zh-CN',
  sw: 'sw-KE',
};

/* -------------------------------------------------------------------------- */
/* helpers                                                                     */
/* -------------------------------------------------------------------------- */

function newItem(type: ServiceType = 'safari'): ServiceItem {
  return {
    uid: `${type}-${Math.random().toString(36).slice(2, 9)}`,
    type,
    ref: '',
    custom: '',
    vehicle: 'saloon',
  };
}

function typeLabel(copy: BookingFlowCopy, type: ServiceType): string {
  if (type === 'safari') return copy.typeSafari;
  if (type === 'excursion') return copy.typeExcursion;
  if (type === 'transfer') return copy.typeTransfer;
  if (type === 'hotel') return copy.typeHotel;
  return copy.typePackage;
}

function vehicleLabel(copy: BookingFlowCopy, vehicle: Vehicle): string {
  if (vehicle === 'saloon') return copy.vehicleSaloon;
  if (vehicle === 'minivan') return copy.vehicleMinivan;
  return copy.vehicleLandCruiser;
}

function tierPrice(
  tiers: { p2: number | null; p4: number | null; p6: number | null },
  pax: number,
): number | null {
  if (pax <= 2) return tiers.p2;
  if (pax <= 4) return tiers.p4;
  return tiers.p6;
}

function convertFromUsd(usd: number, currency: FlowCurrency): number | null {
  if (currency === 'USD') return Math.round(usd);
  if (currency === 'KES') return Math.round(usd * PRICING_SOURCE.kesPerUsd);
  if (currency === 'EUR') return Math.round(usd * PRICING_SOURCE.eurPerUsd);
  return null;
}

function formatMoney(value: number, currency: FlowCurrency, locale: string): string {
  const digits = 0;
  return new Intl.NumberFormat(intlLocales[locale] || intlLocales.en, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function nightsBetween(arrival: string, end: string): number {
  if (!arrival || !end) return 0;
  const start = new Date(`${arrival}T00:00:00Z`).getTime();
  const finish = new Date(`${end}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(finish) || finish <= start) return 0;
  return Math.round((finish - start) / 86400000);
}

function travelMonth(arrival: string): number {
  const month = new Date(`${arrival}T00:00:00`).getMonth();
  return Number.isNaN(month) ? 1 : month + 1;
}

/**
 * Indicative price for one service line, in USD, straight from the published
 * 2027 workbook. Returns `null` when the workbook does not publish a price —
 * the flow then says "price on request" rather than inventing a number.
 */
function itemUsd(
  item: ServiceItem,
  adults: number,
  children: number,
  month: number,
): number | null {
  const pax = Math.max(1, adults + children);
  const guestFactor = adults + children * (PRICING_SOURCE.childRate ?? 0.75);

  if (item.type === 'safari') {
    const record = resolveSafariPrice(item.ref);
    if (!record) return null;
    const season = month >= 1 && month <= 6 ? record.low : record.high;
    const perPerson = tierPrice(season, pax) ?? tierPrice(record.low, pax);
    if (perPerson === null) return null;
    return perPerson * guestFactor;
  }

  if (item.type === 'excursion') {
    const record = getExcursionPriceById(item.ref);
    if (!record) return null;
    const perPerson = tierPrice(record, pax);
    if (perPerson === null) return null;
    return perPerson * guestFactor;
  }

  if (item.type === 'transfer') {
    const record = getTransferPrice(item.ref);
    if (!record) return null;
    const perVehicle =
      item.vehicle === 'saloon'
        ? record.saloonUsd
        : item.vehicle === 'minivan'
          ? record.minivanUsd
          : record.landCruiserUsd;
    return perVehicle ?? null;
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* progress                                                                    */
/* -------------------------------------------------------------------------- */

function FlowProgress({ steps, current, ariaLabel }: { steps: string[]; current: number; ariaLabel: string }) {
  return (
    <ol className="mb-10 flex items-center justify-center" aria-label={ariaLabel}>
      {steps.map((label, index) => {
        const isDone = index < current;
        const isActive = index === current;
        return (
          <li key={label} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div
                aria-current={isActive ? 'step' : undefined}
                className={`flex h-8 w-8 items-center justify-center rounded-full font-sans text-xs font-semibold transition-colors sm:h-9 sm:w-9 ${
                  isDone
                    ? 'bg-foreground text-background'
                    : isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-white text-muted-foreground'
                }`}
              >
                {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
              </div>
              <span
                className={`hidden max-w-[84px] text-center font-sans text-[11px] sm:block ${
                  isActive ? 'font-medium text-foreground' : 'text-muted-foreground'
                }`}
              >
                {label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={`mx-1 h-0.5 w-5 sm:mx-2 sm:w-10 ${isDone ? 'bg-foreground' : 'bg-muted'}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/* flow                                                                        */
/* -------------------------------------------------------------------------- */

export default function UnifiedBookingFlow({ initialTour = '', initialSeason }: { initialTour?: string; initialSeason?: 'low' | 'high' }) {
  const { t, locale } = useLanguage();
  const { user, session } = useAuth();
  const copy = bookingFlowCopy[locale] ?? bookingFlowCopy.en;

  const [step, setStep] = useState(0);
  const [items, setItems] = useState<ServiceItem[]>(() => {
    const matchSafari = safaris.find((safari) => safari.name === initialTour || safari.id === initialTour);
    const matchExcursion = excursions.find((excursion) => excursion.nameIt === initialTour || excursion.name === initialTour || excursion.id === initialTour);
    if (matchSafari) return [{ ...newItem('safari'), ref: matchSafari.id }];
    if (matchExcursion) return [{ ...newItem('excursion'), ref: matchExcursion.id }];
    return [newItem()];
  });

  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [kidsAges, setKidsAges] = useState<string[]>([]);
  const [arrivalDate, setArrivalDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pickup, setPickup] = useState('');
  const [hotelName, setHotelName] = useState('');
  const [notes, setNotes] = useState('');

  const [currency, setCurrency] = useState<FlowCurrency>(locale === 'sw' ? 'KES' : 'USD');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('quote');

  const [customer, setCustomer] = useState<CustomerForm>(() => {
    const fullName = (user?.user_metadata?.full_name as string) || '';
    return {
      firstName: fullName.split(' ')[0] || '',
      lastName: fullName.split(' ').slice(1).join(' ') || '',
      email: user?.email || '',
      whatsapp: (user?.user_metadata?.whatsapp as string) || '',
      nationality: (user?.user_metadata?.nationality as string) || '',
    };
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState<SubmitResult | null>(null);

  useEffect(() => {
    setKidsAges((previous) => {
      const next = [...previous];
      while (next.length < children) next.push('');
      next.length = children;
      return next;
    });
  }, [children]);

  /* ----------------------------- derived state ---------------------------- */

  const month = initialSeason === 'low' ? 1 : initialSeason === 'high' ? 7 : travelMonth(arrivalDate);
  const estimate = useMemo(() => {
    let total = 0;
    let hasPricedItem = false;
    let hasUnpricedItem = false;
    for (const item of items) {
      const usd = itemUsd(item, adults, children, month);
      if (usd === null) {
        hasUnpricedItem = true;
        continue;
      }
      hasPricedItem = true;
      total += usd;
    }
    const converted = hasPricedItem ? convertFromUsd(total, currency) : null;
    return {
      total: converted,
      hasPricedItem,
      hasUnpricedItem,
      complete: hasPricedItem && !hasUnpricedItem,
    };
  }, [items, adults, children, month, currency]);

  const nights = nightsBetween(arrivalDate, endDate);

  /* ------------------------------- mutations ------------------------------ */

  const updateItem = useCallback((uid: string, patch: Partial<ServiceItem>) => {
    setItems((previous) => previous.map((item) => (item.uid === uid ? { ...item, ...patch } : item)));
  }, []);

  const addItem = () => setItems((previous) => [...previous, newItem()]);
  const removeItem = (uid: string) =>
    setItems((previous) => (previous.length === 1 ? previous : previous.filter((item) => item.uid !== uid)));

  /* ------------------------------ validation ------------------------------ */

  const serviceTitle = useCallback(
    (item: ServiceItem): string => {
      if (item.type === 'safari') {
        return safaris.find((safari) => safari.id === item.ref)?.name || item.custom.trim();
      }
      if (item.type === 'excursion') {
        const match = excursions.find((excursion) => excursion.id === item.ref);
        return match ? (locale === 'it' ? match.nameIt : match.name) : item.custom.trim();
      }
      if (item.type === 'transfer') {
        const route = getTransferPrice(item.ref)?.route || '';
        return route ? `${copy.typeTransfer} · ${route} · ${vehicleLabel(copy, item.vehicle)}` : item.custom.trim();
      }
      return item.custom.trim();
    },
    [copy, locale],
  );

  const validate = useCallback(
    (target: number): boolean => {
      const next: Record<string, string> = {};

      if (target === 0) {
        const usable = items.filter((item) => {
          if (item.type === 'safari' || item.type === 'excursion' || item.type === 'transfer') return !!item.ref;
          return item.custom.trim().length > 0;
        });
        if (usable.length === 0) next.services = copy.noService;
      }

      if (target === 1) {
        const today = new Date().toISOString().slice(0, 10);
        if (!arrivalDate) next.arrivalDate = copy.completeFields;
        else if (arrivalDate < today) next.arrivalDate = copy.completeFields;
        if (endDate && arrivalDate && endDate < arrivalDate) next.endDate = copy.completeFields;
        if (adults < 1 || adults > 30) next.adults = copy.completeFields;
        if (children > 0 && kidsAges.some((age) => age === '')) next.kidsAges = copy.completeFields;
      }

      if (target === 3) {
        if (!customer.firstName.trim() || !customer.lastName.trim()) next.name = copy.completeFields;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) next.email = copy.invalidEmail;
        if (!isCountry(customer.nationality.trim())) next.nationality = copy.invalidNationality;
      }

      setErrors(next);
      return Object.keys(next).length === 0;
    },
    [items, arrivalDate, endDate, adults, children, kidsAges, customer, copy],
  );

  const goNext = () => {
    if (!validate(step)) return;
    setStep((current) => Math.min(current + 1, copy.steps.length - 1));
  };
  const goBack = () => {
    setErrors({});
    setStep((current) => Math.max(current - 1, 0));
  };

  /* -------------------------------- submit -------------------------------- */

  const submit = async () => {
    if (!validate(3)) return;
    if (submitting) return;

    setSubmitting(true);
    setSubmitError('');

    const primary = items[0];
    const primaryName = (() => {
      if (primary.type === 'safari') {
        return safaris.find((safari) => safari.id === primary.ref)?.name || primary.custom.trim() || copy.typeSafari;
      }
      if (primary.type === 'excursion') {
        const match = excursions.find((excursion) => excursion.id === primary.ref);
        // Mirrors the existing booking form, which sends the excursion's
        // original name so the API can classify the booking as an excursion.
        return match?.nameIt || primary.custom.trim() || copy.typeExcursion;
      }
      if (primary.type === 'transfer') {
        const route = getTransferPrice(primary.ref)?.route || primary.custom.trim();
        return `${copy.typeTransfer} — ${route}`;
      }
      if (primary.type === 'hotel') {
        return `${copy.typeHotel} — ${primary.custom.trim()}`;
      }
      return `${copy.typePackage} — ${primary.custom.trim()}`;
    })();

    const bookingItems = items.map((item) => ({
      type: item.type,
      ref: item.ref || null,
      title: serviceTitle(item),
      vehicle: item.type === 'transfer' ? item.vehicle : null,
      custom: item.custom.trim() || null,
      indicative_total_usd: itemUsd(item, adults, children, month),
    }));

    const travelNotes = [
      notes.trim(),
      pickup.trim() ? `${copy.pickup}: ${pickup.trim()}` : '',
      hotelName.trim() ? `${copy.hotel}: ${hotelName.trim()}` : '',
      endDate ? `${copy.endDate}: ${endDate}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const serviceNotes = items
      .map((item, index) => `${index + 1}. ${typeLabel(copy, item.type)}: ${serviceTitle(item)}`)
      .join('\n');

    const itinerary = {
      id: primary.ref || primary.type,
      name: primaryName,
      title: primaryName,
      type: primary.type,
      pricing_season: initialSeason || (month >= 1 && month <= 6 ? 'low' : 'high'),
      booking_items: bookingItems,
      payment_choice: {
        mode: paymentMode,
        currency,
        indicative_total: estimate.total,
        indicative_complete: estimate.complete,
      },
      travel: {
        pickup: pickup.trim() || null,
        hotel: hotelName.trim() || null,
        end_date: endDate || null,
        nights,
      },
    };

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;

      const response = await fetch('/api/booking', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          firstName: customer.firstName.trim(),
          lastName: customer.lastName.trim(),
          email: customer.email.trim(),
          whatsapp: customer.whatsapp.trim(),
          nationality: customer.nationality.trim(),
          adults,
          children,
          kidsAges: kidsAges.filter((age) => age !== '').map((age) => Number(age)),
          arrivalDate,
          safariName: primaryName,
          message: [serviceNotes, travelNotes].filter(Boolean).join('\n\n'),
          userId: user?.id || null,
          locale,
          itinerary,
          travelers: { adults, children, kidsAges: kidsAges.filter((age) => age !== '').map((age) => Number(age)) },
          dates: { arrival: arrivalDate, end: endDate || null },
          currency,
          total: 0,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success || !data.bookingRef) {
        throw new Error(typeof data.error === 'string' ? data.error : copy.errorGeneric);
      }

      const voucherDataUrl = typeof data.voucherDataUrl === 'string' ? data.voucherDataUrl : null;
      const voucherFilename = typeof data.voucherFilename === 'string'
        ? data.voucherFilename
        : `Bahari-Asili-Booking-Voucher-${data.bookingRef}.pdf`;

      setResult({
        bookingRef: String(data.bookingRef),
        invoiceDataUrl: data.invoiceDataUrl || null,
        invoiceFilename: data.invoiceFilename || null,
        voucherDataUrl,
        voucherFilename: voucherDataUrl ? voucherFilename : null,
        emailSent: data.emailSent === true,
      });

      // Start the voucher download from the successful form submission.
      // Keep the visible download link below as a fallback if the browser blocks it.
      if (voucherDataUrl) {
        const voucherLink = document.createElement('a');
        voucherLink.href = voucherDataUrl;
        voucherLink.download = voucherFilename;
        voucherLink.style.display = 'none';
        document.body.appendChild(voucherLink);
        voucherLink.click();
        voucherLink.remove();
      }
    } catch (error) {
      setSubmitError(error instanceof Error && error.message ? error.message : copy.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  /* -------------------------------- success ------------------------------- */

  if (result) {
    const whatsappMessage = `Bahari Asili Safaris — ${result.bookingRef}`;
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-border bg-white p-8 text-center sm:p-12">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-surface">
            <Check className="h-8 w-8 text-foreground" aria-hidden="true" />
          </div>
          <h1 className="mb-3 font-sans text-2xl font-semibold text-foreground">{copy.successTitle}</h1>
          <p className="mb-6 font-sans text-sm text-muted-foreground">{copy.successBody}</p>

          <div className="mx-auto mb-8 max-w-sm rounded-xl border border-border bg-surface px-6 py-4">
            <p className="font-sans text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {copy.referenceLabel}
            </p>
            <p className="mt-1 select-all font-mono text-lg font-semibold text-foreground">{result.bookingRef}</p>
          </div>

          <div className="space-y-3">
            {result.voucherDataUrl && (
              <a
                href={result.voucherDataUrl}
                download={result.voucherFilename || `Bahari-Asili-Booking-Voucher-${result.bookingRef}.pdf`}
                className={buttonClasses('orange', 'lg', 'w-full')}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download booking voucher (PDF)
              </a>
            )}
            {result.invoiceDataUrl && (
              <a
                href={result.invoiceDataUrl}
                download={result.invoiceFilename || `Bahari-Asili-${result.bookingRef}.pdf`}
                className={buttonClasses('orange', 'lg', 'w-full')}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {copy.invoiceLabel}
              </a>
            )}
            <a
              href={`/booking/complete?ref=${encodeURIComponent(result.bookingRef)}&email=${encodeURIComponent(customer.email.trim())}`}
              className={buttonClasses('secondary', 'lg', 'w-full')}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              {copy.viewReservation}
            </a>
            <a
              href={whatsappHref(whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses('ghost', 'md', 'w-full')}
            >
              {copy.whatsapp}
            </a>
          </div>

          <p className="mt-8 font-sans text-xs leading-relaxed text-muted-foreground">{copy.finalQuoteNote}</p>
        </div>
      </div>
    );
  }

  /* --------------------------------- render ------------------------------- */

  const fieldClass =
    'h-11 w-full rounded-lg border border-border bg-white px-3 font-sans text-sm text-foreground outline-none focus:border-foreground focus:ring-2 focus:ring-ring';
  const labelClass = 'mb-1.5 block font-sans text-sm font-medium text-foreground';
  const errorClass = 'mt-1.5 flex items-center gap-1.5 font-sans text-xs text-foreground';

  const stepError = (key: string) =>
    errors[key] ? (
      <p className={errorClass}>
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {errors[key]}
      </p>
    ) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8 text-center">
        <span className="mb-2 block font-sans text-sm font-semibold text-muted-foreground">{copy.eyebrow}</span>
        <h1 className="font-sans text-3xl font-semibold text-foreground sm:text-4xl">{copy.title}</h1>
        <p className="mx-auto mt-3 max-w-xl font-sans text-sm text-muted-foreground">{copy.subtitle}</p>
      </header>

      <p className="mb-2 text-center font-sans text-xs text-muted-foreground">
        {copy.step} {step + 1} {copy.of} {copy.steps.length}
      </p>
      <FlowProgress steps={copy.steps} current={step} ariaLabel={copy.title} />

      <div className="rounded-xl border border-border bg-white p-6 sm:p-10">
        {/* ------------------------------ step 1 ------------------------------ */}
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <h2 className="mb-1 font-sans text-xl font-semibold text-foreground sm:text-2xl">{copy.serviceTitle}</h2>
              <p className="font-sans text-sm text-muted-foreground">{copy.serviceSubtitle}</p>
            </div>

            <div className="space-y-4">
              {items.map((item, index) => (
                <fieldset key={item.uid} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
                  <legend className="px-1 font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {copy.serviceLabel} {index + 1}
                  </legend>

                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass} htmlFor={`${item.uid}-type`}>
                        {copy.serviceType}
                      </label>
                      <select
                        id={`${item.uid}-type`}
                        value={item.type}
                        onChange={(event) =>
                          updateItem(item.uid, {
                            type: event.target.value as ServiceType,
                            ref: '',
                            custom: '',
                          })
                        }
                        className={fieldClass}
                      >
                        {SERVICE_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {typeLabel(copy, type)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={labelClass} htmlFor={`${item.uid}-ref`}>
                        {item.type === 'safari' || item.type === 'excursion' || item.type === 'transfer'
                          ? copy.chooseService
                          : copy.customService}
                      </label>

                      {item.type === 'safari' && (
                        <select
                          id={`${item.uid}-ref`}
                          value={item.ref}
                          onChange={(event) => updateItem(item.uid, { ref: event.target.value })}
                          className={fieldClass}
                        >
                          <option value="">{copy.choosePlaceholder}</option>
                          {safaris.map((safari) => (
                            <option key={safari.id} value={safari.id}>
                              {safari.name}
                            </option>
                          ))}
                        </select>
                      )}

                      {item.type === 'excursion' && (
                        <select
                          id={`${item.uid}-ref`}
                          value={item.ref}
                          onChange={(event) => updateItem(item.uid, { ref: event.target.value })}
                          className={fieldClass}
                        >
                          <option value="">{copy.choosePlaceholder}</option>
                          {excursions.map((excursion) => (
                            <option key={excursion.id} value={excursion.id}>
                              {locale === 'it' ? excursion.nameIt : excursion.name}
                            </option>
                          ))}
                        </select>
                      )}

                      {item.type === 'transfer' && (
                        <select
                          id={`${item.uid}-ref`}
                          value={item.ref}
                          onChange={(event) => updateItem(item.uid, { ref: event.target.value })}
                          className={fieldClass}
                        >
                          <option value="">{copy.choosePlaceholder}</option>
                          {TRANSFER_PRICES.map((transfer) => (
                            <option key={transfer.code} value={transfer.code}>
                              {transfer.route}
                            </option>
                          ))}
                        </select>
                      )}

                      {(item.type === 'hotel' || item.type === 'package') && (
                        <input
                          id={`${item.uid}-ref`}
                          value={item.custom}
                          onChange={(event) => updateItem(item.uid, { custom: event.target.value })}
                          placeholder={copy.customServicePlaceholder}
                          className={fieldClass}
                        />
                      )}
                    </div>

                    {item.type === 'transfer' && (
                      <div>
                        <label className={labelClass} htmlFor={`${item.uid}-vehicle`}>
                          {copy.vehicleType}
                        </label>
                        <select
                          id={`${item.uid}-vehicle`}
                          value={item.vehicle}
                          onChange={(event) => updateItem(item.uid, { vehicle: event.target.value as Vehicle })}
                          className={fieldClass}
                        >
                          <option value="saloon">{copy.vehicleSaloon}</option>
                          <option value="minivan">{copy.vehicleMinivan}</option>
                          <option value="landCruiser">{copy.vehicleLandCruiser}</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="font-sans text-xs text-muted-foreground">{serviceTitle(item)}</p>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(item.uid)}
                        className="inline-flex items-center gap-1 font-sans text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {copy.removeService}
                      </button>
                    )}
                  </div>
                </fieldset>
              ))}
            </div>

            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2.5 font-sans text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {copy.addService}
            </button>
            {stepError('services')}
          </div>
        )}

        {/* ------------------------------ step 2 ------------------------------ */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="mb-1 font-sans text-xl font-semibold text-foreground sm:text-2xl">{copy.travelTitle}</h2>
              <p className="font-sans text-sm text-muted-foreground">{copy.travelSubtitle}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="booking-arrival">
                  {t.booking.arrivalDate} *
                </label>
                <input
                  id="booking-arrival"
                  type="date"
                  value={arrivalDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(event) => setArrivalDate(event.target.value)}
                  className={fieldClass}
                />
                {stepError('arrivalDate')}
              </div>
              <div>
                <label className={labelClass} htmlFor="booking-end">
                  {copy.endDate} <span className="font-normal text-muted-foreground">({copy.optional})</span>
                </label>
                <input
                  id="booking-end"
                  type="date"
                  value={endDate}
                  min={arrivalDate || new Date().toISOString().slice(0, 10)}
                  onChange={(event) => setEndDate(event.target.value)}
                  className={fieldClass}
                />
                {stepError('endDate')}
                {nights > 0 && (
                  <p className="mt-1.5 font-sans text-xs text-muted-foreground">
                    {nights} {copy.nightsLabel}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className={labelClass}>{t.booking.adults}</span>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2">
                  <button
                    type="button"
                    aria-label={t.booking.adults}
                    onClick={() => setAdults((value) => Math.max(1, value - 1))}
                    disabled={adults <= 1}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    −
                  </button>
                  <span className="font-sans text-lg font-semibold text-foreground">{adults}</span>
                  <button
                    type="button"
                    aria-label={t.booking.adults}
                    onClick={() => setAdults((value) => Math.min(30, value + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    +
                  </button>
                </div>
                {stepError('adults')}
              </div>

              <div>
                <span className={labelClass}>{t.booking.children}</span>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2">
                  <button
                    type="button"
                    aria-label={t.booking.children}
                    onClick={() => setChildren((value) => Math.max(0, value - 1))}
                    disabled={children <= 0}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    −
                  </button>
                  <span className="font-sans text-lg font-semibold text-foreground">{children}</span>
                  <button
                    type="button"
                    aria-label={t.booking.children}
                    onClick={() => setChildren((value) => Math.min(10, value + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {children > 0 && (
              <div>
                <p className={labelClass}>{copy.childrenAgesTitle} *</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {kidsAges.map((age, index) => (
                    <div key={index}>
                      <label className="sr-only" htmlFor={`child-age-${index}`}>
                        {copy.childAge} {index + 1}
                      </label>
                      <select
                        id={`child-age-${index}`}
                        value={age}
                        onChange={(event) =>
                          setKidsAges((previous) => {
                            const next = [...previous];
                            next[index] = event.target.value;
                            return next;
                          })
                        }
                        className={fieldClass}
                      >
                        <option value="">{copy.selectAge}</option>
                        {Array.from({ length: 17 }, (_, value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                {stepError('kidsAges')}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="booking-pickup">
                  {copy.pickup} <span className="font-normal text-muted-foreground">({copy.optional})</span>
                </label>
                <input
                  id="booking-pickup"
                  value={pickup}
                  onChange={(event) => setPickup(event.target.value)}
                  placeholder={copy.pickupPlaceholder}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="booking-hotel">
                  {copy.hotel} <span className="font-normal text-muted-foreground">({copy.optional})</span>
                </label>
                <input
                  id="booking-hotel"
                  value={hotelName}
                  onChange={(event) => setHotelName(event.target.value)}
                  placeholder={copy.hotelPlaceholder}
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="booking-notes">
                {t.booking.message}
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={t.booking.messagePlaceholder}
                className="w-full rounded-lg border border-border bg-white px-3 py-2.5 font-sans text-sm text-foreground outline-none focus:border-foreground focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        )}

        {/* ------------------------------ step 3 ------------------------------ */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="mb-1 font-sans text-xl font-semibold text-foreground sm:text-2xl">{copy.pricingTitle}</h2>
              <p className="font-sans text-sm text-muted-foreground">{copy.pricingSubtitle}</p>
            </div>

            <div>
              <label className={labelClass} htmlFor="booking-currency">
                {copy.currency}
              </label>
              <select
                id="booking-currency"
                value={currency}
                onChange={(event) => setCurrency(event.target.value as FlowCurrency)}
                className={`${fieldClass} sm:max-w-xs`}
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-sans text-sm font-medium text-foreground">{copy.estimatedTotal}</span>
                <span className="font-sans text-xl font-semibold text-foreground">
                  {estimate.total !== null
                    ? formatMoney(estimate.total, currency, locale)
                    : copy.priceOnRequest}
                </span>
              </div>
              {estimate.hasUnpricedItem && (
                <p className="mt-2 font-sans text-xs text-muted-foreground">{copy.estimateUnavailable}</p>
              )}
              <p className="mt-3 font-sans text-xs leading-relaxed text-muted-foreground">{copy.finalQuoteNote}</p>
            </div>

            <div className="space-y-3" role="radiogroup" aria-label={copy.pricingTitle}>
              {(
                [
                  { mode: 'quote' as PaymentMode, label: copy.quoteFirst, note: copy.quoteFirstNote },
                  { mode: 'deposit' as PaymentMode, label: copy.depositOption, note: copy.depositNote },
                  { mode: 'full' as PaymentMode, label: copy.fullOption, note: copy.fullNote },
                ]
              ).map((option) => {
                const active = paymentMode === option.mode;
                return (
                  <label
                    key={option.mode}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                      active ? 'border-foreground bg-surface' : 'border-border bg-white hover:border-foreground/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-mode"
                      value={option.mode}
                      checked={active}
                      onChange={() => setPaymentMode(option.mode)}
                      className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
                    />
                    <span>
                      <span className="block font-sans text-sm font-semibold text-foreground">{option.label}</span>
                      <span className="mt-0.5 block font-sans text-xs text-muted-foreground">{option.note}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* ------------------------------ step 4 ------------------------------ */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="mb-1 font-sans text-xl font-semibold text-foreground sm:text-2xl">{copy.customerTitle}</h2>
              <p className="font-sans text-sm text-muted-foreground">{copy.customerSubtitle}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="booking-first-name">
                  {t.booking.firstName} *
                </label>
                <input
                  id="booking-first-name"
                  value={customer.firstName}
                  onChange={(event) => setCustomer({ ...customer, firstName: event.target.value })}
                  placeholder={t.booking.firstNamePlaceholder}
                  autoComplete="given-name"
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="booking-last-name">
                  {t.booking.lastName} *
                </label>
                <input
                  id="booking-last-name"
                  value={customer.lastName}
                  onChange={(event) => setCustomer({ ...customer, lastName: event.target.value })}
                  placeholder={t.booking.lastNamePlaceholder}
                  autoComplete="family-name"
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="booking-email">
                  {t.booking.email} *
                </label>
                <input
                  id="booking-email"
                  type="email"
                  value={customer.email}
                  onChange={(event) => setCustomer({ ...customer, email: event.target.value })}
                  placeholder={t.booking.emailPlaceholder}
                  autoComplete="email"
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="booking-whatsapp">
                  {t.booking.whatsapp}
                </label>
                <input
                  id="booking-whatsapp"
                  type="tel"
                  value={customer.whatsapp}
                  onChange={(event) => setCustomer({ ...customer, whatsapp: event.target.value })}
                  placeholder={t.booking.whatsappPlaceholder}
                  autoComplete="tel"
                  className={fieldClass}
                />
              </div>
            </div>

            <NationalitySelect
              id="booking-nationality"
              value={customer.nationality}
              onChange={(country) => setCustomer({ ...customer, nationality: country })}
              label={t.booking.nationality}
              required
              error={!!errors.nationality}
              errorMessage={errors.nationality}
            />

            {stepError('name')}
            {stepError('email')}
          </div>
        )}

        {/* ------------------------------ step 5 ------------------------------ */}
        {step === 4 && (
          <div className="space-y-8">
            <div>
              <h2 className="mb-1 font-sans text-xl font-semibold text-foreground sm:text-2xl">{copy.reviewTitle}</h2>
              <p className="font-sans text-sm text-muted-foreground">{copy.reviewSubtitle}</p>
            </div>

            <section>
              <h3 className="mb-3 font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {copy.summaryServices}
              </h3>
              <ul className="space-y-2">
                {items.map((item, index) => (
                  <li key={item.uid} className="flex items-start justify-between gap-4 rounded-lg border border-border bg-surface px-4 py-3">
                    <span className="font-sans text-sm text-foreground">
                      <span className="mr-2 text-muted-foreground">{index + 1}.</span>
                      {typeLabel(copy, item.type)} — {serviceTitle(item)}
                    </span>
                    <span className="whitespace-nowrap font-sans text-sm text-foreground">
                      {(() => {
                        const usd = itemUsd(item, adults, children, month);
                        const converted = usd === null ? null : convertFromUsd(usd, currency);
                        return converted === null ? copy.priceOnRequest : formatMoney(converted, currency, locale);
                      })()}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="mb-2 font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {copy.summaryTravel}
                </h3>
                <p className="font-sans text-sm text-foreground">
                  <Calendar className="mr-1.5 inline h-3.5 w-3.5" aria-hidden="true" />
                  {arrivalDate}
                  {endDate ? ` → ${endDate}` : ''}
                </p>
                <p className="mt-1 font-sans text-sm text-foreground">
                  {t.booking.adults}: {adults}
                  {children > 0 ? ` · ${t.booking.children}: ${children}` : ''}
                </p>
                {(pickup || hotelName) && (
                  <p className="mt-1 font-sans text-sm text-muted-foreground">
                    {[pickup, hotelName].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>

              <div>
                <h3 className="mb-2 font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {copy.summaryPayment}
                </h3>
                <p className="font-sans text-sm text-foreground">
                  {paymentMode === 'quote' ? copy.quoteFirst : paymentMode === 'deposit' ? copy.depositOption : copy.fullOption}
                </p>
                <p className="mt-1 font-sans text-sm text-foreground">
                  {estimate.total !== null ? formatMoney(estimate.total, currency, locale) : copy.priceOnRequest}
                </p>
              </div>
            </section>

            <section>
              <h3 className="mb-2 font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {copy.summaryContact}
              </h3>
              <p className="font-sans text-sm text-foreground">
                {customer.firstName} {customer.lastName}
              </p>
              <p className="font-sans text-sm text-muted-foreground">
                {customer.email}
                {customer.whatsapp ? ` · ${customer.whatsapp}` : ''}
              </p>
              <p className="font-sans text-sm text-muted-foreground">{customer.nationality}</p>
            </section>

            {submitError && (
              <div className="flex items-start gap-2 rounded-lg border border-border bg-surface px-4 py-3">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="font-sans text-sm text-foreground">
                  <span className="block font-semibold">{copy.errorTitle}</span>
                  {submitError}
                </p>
              </div>
            )}

            <p className="font-sans text-xs text-muted-foreground">{copy.requiredNote}</p>
          </div>
        )}

        {/* ------------------------------ controls ---------------------------- */}
        <div className="mt-10 flex items-center justify-between gap-3 border-t border-border pt-6">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0 || submitting}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-2 font-sans text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:invisible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {copy.back}
          </button>

          {step < copy.steps.length - 1 ? (
            <Button type="button" variant="orange" size="md" onClick={goNext} className="px-7">
              {copy.next}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="button" variant="orange" size="md" onClick={submit} disabled={submitting} className="px-7">
              {submitting
                ? copy.submitting
                : paymentMode === 'quote'
                  ? copy.submitQuote
                  : copy.submitBooking}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
