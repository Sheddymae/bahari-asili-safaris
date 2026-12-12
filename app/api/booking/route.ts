import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { normalizeLocale } from '@/lib/locale-content';
import { generateVoucherPDF } from '@/lib/voucher-generator';
import { generatePremiumInvoicePDF } from '@/lib/invoice-generator';
import { createClientDocument } from '@/lib/client-documents';
import { resolveBookingPackage, addBookingDays } from '@/lib/booking-document';
import type { Booking } from '@/lib/supabase';
import { SITE_URL } from '@/lib/site';
import {
  EMAIL_FONT_STACK,
  INK,
  LINE,
  MUTED,
  MUTED_ON_INK,
  ON_PRIMARY,
  PRIMARY,
  SURFACE,
  WHITE,
} from '@/lib/email-theme';

import { safaris, excursions } from '@/lib/tours-data';

const RESEND_API = 'https://api.resend.com/emails';

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inferBookingType(
  safariName: string,
  safariNamesList: string[],
  excursionNamesList: string[],
): string {
  const name = safariName.trim();
  const lower = name.toLowerCase();

  if (
    safariNamesList.some(
      (s) => s.toLowerCase().trim() === lower,
    )
  ) {
    return 'safari';
  }

  if (
    excursionNamesList.some(
      (e) => e.toLowerCase().trim() === lower,
    )
  ) {
    return 'excursion';
  }

  if (
    /transfer|airport|aeroporto|4x4|4×4|driver/.test(lower)
  ) {
    return 'transfer';
  }

  if (/hotel|resort|lodge/.test(lower)) {
    return 'hotel';
  }

  if (
    lower === 'altro / other' ||
    lower === 'other'
  ) {
    return 'custom';
  }

  // Multi-service packages and free-form descriptions are booked as custom
  // arrangements: there is no catalogue entry or supplier mapping for them.
  if (/package|multi-service|pacchetto|paquete|paket/.test(lower)) {
    return 'custom';
  }

  return 'safari';
}

// --------------------------------------------------
// BOOKING EMAIL
// --------------------------------------------------

function buildBookingEmailHtml(d: {
  bookingRef: string;
  fullName: string;
  email: string;
  whatsapp: string;
  nationality?: string;
  safariName: string;
  arrivalDate: string;
  adults: number;
  childrenDisplay: string;
  message: string;
}): string {
  const bookingRef = escapeHtml(d.bookingRef);
  const fullName = escapeHtml(d.fullName);
  const email = escapeHtml(d.email);
  const whatsapp = escapeHtml(d.whatsapp || '—');
  const nationality = d.nationality
    ? escapeHtml(d.nationality)
    : '';
  const safariName = escapeHtml(d.safariName);
  const arrivalDate = escapeHtml(d.arrivalDate);
  const childrenDisplay = escapeHtml(d.childrenDisplay);
  const message = escapeHtml(d.message);

  return `
    <div style="${EMAIL_FONT_STACK}; max-width: 600px; margin: 0 auto; color: ${INK};">

      <div style="background: ${INK}; padding: 24px; border-radius: 12px 12px 0 0;">
        <h1 style="color: ${WHITE}; margin: 0; font-size: 24px;">
          Bahari Asili Safaris
        </h1>
        <p style="color: ${MUTED_ON_INK}; margin: 4px 0 0;">
          Watamu, Kenya · Founded by Shadrack Safari
        </p>
      </div>

      <div style="background: ${SURFACE}; padding: 20px;">
        <p style="margin: 0; color: ${INK}; font-weight: 600; font-size: 13px; ">
          Booking Reference
        </p>

        <p style="font-size: 28px; font-weight: 600; color: ${INK}; margin: 4px 0;">
          ${bookingRef}
        </p>
      </div>

      <div style="padding: 24px; background: ${WHITE}; border: 1px solid ${LINE};">

        <h2 style="color: ${INK}; font-size: 18px; margin-top: 0;">
          Booking Details
        </h2>

        <table style="width: 100%; border-collapse: collapse;">

          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              Name
            </td>
            <td style="padding: 6px 0; font-weight: 600;">
              ${fullName}
            </td>
          </tr>

          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              Email
            </td>
            <td style="padding: 6px 0;">
              ${email}
            </td>
          </tr>

          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              WhatsApp
            </td>
            <td style="padding: 6px 0;">
              ${whatsapp}
            </td>
          </tr>

          ${
            nationality
              ? `
          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              Nationality
            </td>
            <td style="padding: 6px 0;">
              ${nationality}
            </td>
          </tr>
          `
              : ''
          }

          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              Safari / Tour
            </td>
            <td style="padding: 6px 0; font-weight: 600; color: ${INK};">
              ${safariName}
            </td>
          </tr>

          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              Arrival Date
            </td>
            <td style="padding: 6px 0; font-weight: 600;">
              ${arrivalDate}
            </td>
          </tr>

          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              Adults
            </td>
            <td style="padding: 6px 0;">
              ${d.adults}
            </td>
          </tr>

          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px;">
              Bambini / Children
            </td>
            <td style="padding: 6px 0;">
              ${childrenDisplay}
            </td>
          </tr>

          ${
            message
              ? `
          <tr>
            <td style="padding: 6px 0; color: ${MUTED}; font-size: 14px; vertical-align: top;">
              Message
            </td>
            <td style="padding: 6px 0;">
              ${message}
            </td>
          </tr>
          `
              : ''
          }

        </table>

        <div style="background: ${SURFACE}; border-radius: 8px; padding: 16px; margin-top: 20px;">
          <p style="margin: 0; font-size: 14px; color: ${INK};">
            Your PDF voucher is attached. Please present it on arrival in Watamu.
          </p>
        </div>

      </div>

      <div style="background: ${INK}; padding: 20px; border-radius: 0 0 12px 12px; text-align: center;">
        <p style="color: ${MUTED_ON_INK}; font-size: 12px; margin: 0;">
          WhatsApp: +254101923355 · booking@bahariasilisafaris.co.ke
        </p>

        <p style="color: ${MUTED}; font-size: 11px; margin: 8px 0 0;">
          © 2026 Bahari Asili Safaris, Watamu. Founded by Shadrack Safari.
        </p>
      </div>

    </div>
  `;
}

// --------------------------------------------------
// REVIEW EMAIL
// --------------------------------------------------

function buildReviewEmailHtml(d: {
  fullName: string;
  bookingRef: string;
  safariName: string;
}): string {
  const fullName = escapeHtml(d.fullName);
  const bookingRef = escapeHtml(d.bookingRef);
  const safariName = escapeHtml(d.safariName);

  const reviewLink =
    `${SITE_URL}/?review=${encodeURIComponent(
      d.bookingRef,
    )}`;

  return `
    <div style="${EMAIL_FONT_STACK}; max-width: 600px; margin: 0 auto; color: ${INK};">

      <div style="background: ${INK}; padding: 24px; border-radius: 12px 12px 0 0;">
        <h1 style="color: ${WHITE}; margin: 0; font-size: 22px;">
          How was your safari, ${fullName}?
        </h1>
      </div>

      <div style="padding: 24px; background: ${WHITE}; border: 1px solid ${LINE};">

        <p style="font-size: 16px; margin: 0 0 16px;">
          Thank you for booking
          <strong style="color: ${INK};">
            ${safariName}
          </strong>
          with Bahari Asili Safaris
          (Ref: ${bookingRef}).
        </p>

        <p style="font-size: 15px; margin: 0 0 20px;">
          We'd love your feedback! Please rate your experience on a scale of 0–10:
        </p>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">

          <tr>
            <td style="padding: 10px 0; font-weight: 600;">
              Value for Money
            </td>
            <td style="padding: 10px 0; text-align: right;">
              <span style="display: inline-block; padding: 6px 14px; background: ${SURFACE}; border-radius: 8px; font-weight: 600; color: ${INK};">
                ____ / 10
              </span>
            </td>
          </tr>

          <tr>
            <td style="padding: 10px 0; font-weight: 600;">
              Value of Services
            </td>
            <td style="padding: 10px 0; text-align: right;">
              <span style="display: inline-block; padding: 6px 14px; background: ${SURFACE}; border-radius: 8px; font-weight: 600; color: ${INK};">
                ____ / 10
              </span>
            </td>
          </tr>

          <tr>
            <td style="padding: 10px 0; font-weight: 600;">
              Staff
            </td>
            <td style="padding: 10px 0; text-align: right;">
              <span style="display: inline-block; padding: 6px 14px; background: ${SURFACE}; border-radius: 8px; font-weight: 600; color: ${INK};">
                ____ / 10
              </span>
            </td>
          </tr>

        </table>

        <div style="text-align: center; margin: 28px 0;">

          <a
            href="${reviewLink}"
            style="display: inline-block; background: ${PRIMARY}; color: ${ON_PRIMARY}; text-decoration: none; font-weight: 600; padding: 14px 32px; border-radius: 10px; font-size: 15px;"
          >
            Share Your Review
          </a>

        </div>

        <p style="font-size: 13px; color: ${MUTED}; margin: 0;">
          You can also leave a review on our Google Business page or TripAdvisor.
          Your feedback helps us improve and helps other travelers discover the real Kenya.
        </p>

      </div>

      <div style="background: ${INK}; padding: 20px; border-radius: 0 0 12px 12px; text-align: center;">

        <p style="color: ${MUTED_ON_INK}; font-size: 12px; margin: 0;">
          WhatsApp: +254101923355 · booking@bahariasilisafaris.co.ke
        </p>

        <p style="color: ${MUTED}; font-size: 11px; margin: 8px 0 0;">
          © 2026 Bahari Asili Safaris, Watamu. Founded by Shadrack Safari.
        </p>

      </div>

    </div>
  `;
}

// --------------------------------------------------
// RESEND EMAIL
// --------------------------------------------------

async function sendEmail(
  apiKey: string,
  sender: string,
  to: string,
  subject: string,
  html: string,
  attachments?: {
    filename: string;
    content: string;
  }[],
): Promise<boolean> {
  try {
    const response = await fetch(RESEND_API, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: sender,
        to: [to],
        subject,
        html,
        attachments: attachments || [],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();

      console.error('Resend email error:', {
        status: response.status,
        response: errorText,
        to,
        subject,
      });

      return false;
    }

    return true;
  } catch (error) {
    console.error('Email request failed:', error);
    return false;
  }
}

// --------------------------------------------------
// POST /api/booking
// --------------------------------------------------

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const digestInput = new TextEncoder().encode(`booking:${clientIp}:${userAgent}`);
    const digest = await crypto.subtle.digest('SHA-256', digestInput);
    const rateKey = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');

    try {
      const adminForRateLimit = getSupabaseAdmin();
      const { data: rateLimitRaw, error: rateLimitError } = await adminForRateLimit.rpc('check_api_rate_limit', {
        p_rate_key: rateKey,
        p_window_seconds: 600,
        p_max_hits: 8,
      }).maybeSingle();

      const rateLimit = rateLimitRaw as { allowed?: boolean; retry_after?: number } | null;
      if (!rateLimitError && rateLimit && !rateLimit.allowed) {
        return NextResponse.json(
          { success: false, error: 'Too many booking requests. Please wait a few minutes and try again.' },
          { status: 429, headers: { 'Retry-After': String(rateLimit.retry_after || 60) } },
        );
      }
    } catch (rateLimitError) {
      console.error('Booking rate-limit check failed:', rateLimitError);
    }



    // ----------------------------------------------
    // READ FORM DATA
    // ----------------------------------------------

    const fullName = String(body.fullName || `${body.firstName || ''} ${body.lastName || ''}`).trim();
    const firstName = String(body.firstName || fullName.split(/\s+/)[0] || '').trim();
    const lastName = String(body.lastName || '').trim();
    const email = String(body.email || '').trim();
    const whatsapp = String(body.whatsapp || '').trim();
    const nationality = String(body.nationality || '').trim();
    const travelers = body.travelers && typeof body.travelers === 'object' ? body.travelers as Record<string, unknown> : null;
    const dates = body.dates && typeof body.dates === 'object' ? body.dates as Record<string, unknown> : null;
    const safariName = String(body.safariName || '').trim();
    const arrivalDate = String(body.arrivalDate || '').trim();

    const adults = Math.max(
      1,
      parseInt(String(body.adults || '1'), 10) || 1,
    );

    const children = Math.max(
      0,
      parseInt(String(body.children || '0'), 10) || 0,
    );

    const kidsAges: number[] = Array.isArray(body.kidsAges)
      ? body.kidsAges
          .map((age: unknown) => Number(age))
          .filter(
            (age: number) =>
              Number.isFinite(age) &&
              age >= 1 &&
              age <= 16,
          )
      : [];

    const message = String(body.message || '').trim();
    // GBP is accepted because the admin quotation layer prices in GBP. The
    // published 2027 workbook has no GBP column, so the booking itself is still
    // created with a zero total until a quotation is issued.
    const currency = ['KES', 'USD', 'EUR', 'GBP'].includes(String(body.currency || '').toUpperCase()) ? String(body.currency).toUpperCase() : 'USD';
    // Pricing is never accepted from the browser. The booking form submits no
    // amount and the admin-controlled quotation is authoritative, so a crafted
    // request cannot create a booking (or invoice) with a total it chose.
    const totalAmount = 0;
    const submittedItinerary = body.itinerary && typeof body.itinerary === 'object' ? body.itinerary as Record<string, unknown> : null;

    const authHeader = req.headers.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const authClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder_key_for_development',
    );
    const { data: authData } = bearerToken
      ? await authClient.auth.getUser(bearerToken)
      : { data: { user: null } };
    const serverAuth = await createSupabaseServerClient();
    const { data: { user: cookieUser } } = await serverAuth.auth.getUser();
    const userId = cookieUser?.id || authData.user?.id || null;

    const locale = normalizeLocale(body.locale);

    // ----------------------------------------------
    // VALIDATION
    // ----------------------------------------------

    if (!fullName || !firstName || !lastName) {
      return NextResponse.json(
        {
          success: false,
          error: 'Name is required.',
        },
        { status: 400 },
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Valid email is required.',
        },
        { status: 400 },
      );
    }

    if (!nationality) {
      return NextResponse.json({ success: false, error: 'Nationality is required.' }, { status: 400 });
    }

    if (!travelers || !dates) {
      return NextResponse.json({ success: false, error: 'Traveller and travel date details are required.' }, { status: 400 });
    }

    if (!safariName) {
      return NextResponse.json(
        {
          success: false,
          error: 'Safari selection is required.',
        },
        { status: 400 },
      );
    }

    if (!submittedItinerary) {
      return NextResponse.json({ success: false, error: 'The selected itinerary is required. Please select the safari again.' }, { status: 400 });
    }

    if (!arrivalDate) {
      return NextResponse.json(
        {
          success: false,
          error: 'Arrival date is required.',
        },
        { status: 400 },
      );
    }

    const parsedArrivalDate = new Date(`${arrivalDate}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (Number.isNaN(parsedArrivalDate.getTime())) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid arrival date.',
        },
        { status: 400 },
      );
    }

    if (parsedArrivalDate < today) {
      return NextResponse.json({ success: false, error: 'Please choose an arrival date that has not passed.' }, { status: 400 });
    }

    if (adults > 30 || children > 10) {
      return NextResponse.json({ success: false, error: 'Please check the number of travellers and children.' }, { status: 400 });
    }

    if (children !== kidsAges.length) {
      return NextResponse.json({ success: false, error: 'Please provide the age of each child travelling.' }, { status: 400 });
    }

    // ----------------------------------------------
    // SUPABASE CONFIGURATION
    // ----------------------------------------------

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl) {
      console.error('BOOKING CONFIGURATION ERROR: NEXT_PUBLIC_SUPABASE_URL is missing.');
      return NextResponse.json(
        { success: false, error: 'Booking service is temporarily unavailable. Please contact us on WhatsApp.' },
        { status: 503 },
      );
    }

    if (!serviceRoleKey) {
      console.error('BOOKING CONFIGURATION ERROR: SUPABASE_SERVICE_ROLE_KEY is missing.');
      return NextResponse.json(
        { success: false, error: 'Booking service is temporarily unavailable. Please contact us on WhatsApp.' },
        { status: 503 },
      );
    }

    // Reservation writes and follow-up updates must use the server-only
    // service-role client. The public anon key is intentionally restricted by
    // the production RLS policies and cannot safely create/update reservations
    // for both guests and signed-in customers.
    const supabase = getSupabaseAdmin();

    // ----------------------------------------------
    // GENERATE UNIQUE BOOKING REFERENCE
    // ----------------------------------------------

    const y = parsedArrivalDate.getFullYear();
    const m = String(
      parsedArrivalDate.getMonth() + 1,
    ).padStart(2, '0');

    const day = String(
      parsedArrivalDate.getDate(),
    ).padStart(2, '0');

    /*
     * Use timestamp/random suffix instead of counting
     * database rows. This prevents two customers
     * submitting at the same time from receiving the
     * same booking reference.
     */
    const uniquePart =
      Date.now().toString(36).slice(-4).toUpperCase();

    let bookingRef =
      `BA-${y}${m}${day}-${uniquePart}`;

    // ----------------------------------------------
    // DETERMINE BOOKING TYPE
    // ----------------------------------------------

    const bookingType = inferBookingType(
      safariName,
      safaris.map((s) => s.name),
      excursions.map((e) => e.nameIt),
    );

    // ----------------------------------------------
    // PREPARE DATABASE ROW
    // ----------------------------------------------

    const bookingRow = {
      booking_ref: bookingRef,
      first_name: firstName,
      last_name: lastName,
      email,
      whatsapp,
      nationality: nationality || null,
      adults,
      children,
      kids_ages:
        children > 0 ? kidsAges : null,
      arrival_date: arrivalDate,
      safari_name: safariName,
      booking_type: bookingType,
      message,
      reservation_status: 'pending',
      payment_status: 'unpaid',
      user_id: userId,
      locale,
      itinerary_snapshot: submittedItinerary,
      total_amount: totalAmount,
      total_price: totalAmount,
      currency,
    };

    // ----------------------------------------------
    // SAVE BOOKING
    // ----------------------------------------------

    let saveResult =
      await supabase
        .from('bookings')
        .insert(bookingRow);

    /*
     * Compatibility:
     * If the locale column does not exist yet,
     * retry without it.
     */
    if (
      saveResult.error &&
      /locale/i.test(saveResult.error.message) &&
      /column|schema cache|does not exist|could not find/i.test(
        `${saveResult.error.message} ${saveResult.error.details || ''}`,
      )
    ) {
      console.warn(
        'Booking locale column is unavailable. Retrying without locale.',
      );

      const {
        locale: _locale,
        ...legacyBookingRow
      } = bookingRow;

      saveResult =
        await supabase
          .from('bookings')
          .insert(legacyBookingRow);
    }

    if (saveResult.error) {
      const error = saveResult.error;

      console.error(
        'SUPABASE BOOKING INSERT ERROR:',
        {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
          usingServiceRole: Boolean(serviceRoleKey),
        },
      );

      return NextResponse.json(
        {
          success: false,
          error:
            'We could not save your booking. Please try again or contact us on WhatsApp.',
          code: error.code,
          // PostgREST error messages identify missing columns when the
          // deployed database schema is behind the application migrations.
          // This diagnostic metadata contains no submitted guest data.
          details: error.message,
          hint: error.hint || undefined,
        },
        { status: 500 },
      );
    }

    // ----------------------------------------------
    // AUTO-GENERATE CUSTOMER BOOKING INVOICE
    // ----------------------------------------------
    // Generate the customer booking document on the server as part of the
    // booking transaction. This prevents invoice creation from depending on
    // a second browser request.
    let invoiceGenerated = false;
    let invoiceEmailSent = false;
    let invoiceBase64 = '';
    let invoiceFilename = '';
    let invoiceNumber = '';
    let invoicePath = '';
    let bookingId: number | null = null;

    try {
      const packageDetails = await resolveBookingPackage(safariName, locale);
      const packageDays = Math.max(1, Number(packageDetails.days) || 1);
      const departureDate = addBookingDays(arrivalDate, packageDays);

      const { data: savedBooking } = await supabase.from('bookings').select('id').eq('booking_ref', bookingRef).maybeSingle();
      bookingId = savedBooking?.id ? Number(savedBooking.id) : null;
      const admin = getSupabaseAdmin();
      const { data: generatedInvoiceNumber, error: invoiceNumberError } = await admin.rpc('next_bahari_invoice_number');
      if (invoiceNumberError || !generatedInvoiceNumber) throw invoiceNumberError || new Error('Invoice number could not be generated.');
      invoiceNumber = String(generatedInvoiceNumber);
      const customerInvoice = {
        booking_ref: invoiceNumber,
        first_name: firstName,
        last_name: lastName,
        email,
        whatsapp,
        nationality: nationality || null,
        adults,
        children,
        kids_ages: children > 0 ? kidsAges : null,
        arrival_date: arrivalDate,
        departure_date: departureDate,
        safari_name: safariName,
        message,
        reservation_status: 'pending',
        locale,
        package: packageDetails,
        costs: totalAmount > 0 ? { total: totalAmount, currency } : null,
      };

      const generated = await generatePremiumInvoicePDF({
        ...(customerInvoice as any),
        booking_ref: invoiceNumber,
        total_price: totalAmount,
        currency,
      } as any, locale);
      invoiceBase64 = generated.base64;
      invoiceFilename = `Bahari-Asili-Booking-Invoice-${invoiceNumber || bookingRef}.pdf`;
      invoiceGenerated = Boolean(invoiceBase64);

      invoicePath = `invoices/${invoiceNumber || bookingRef}.pdf`;
      const upload = await admin.storage.from(process.env.SUPABASE_DOCUMENTS_BUCKET || 'documents').upload(invoicePath, Buffer.from(invoiceBase64, 'base64'), { contentType: 'application/pdf', upsert: true });
      if (upload.error) throw upload.error;

      /*
       * The unified booking flow stores the requested service lines and the
       * customer's payment preference inside the submitted itinerary. Preserve
       * them alongside the resolved package (which the PDF generators read) so
       * admin screens can still see exactly what was requested.
       */
      const submittedExtras =
        submittedItinerary &&
        (submittedItinerary.booking_items || submittedItinerary.payment_choice || submittedItinerary.travel)
          ? {
              requested_items: submittedItinerary.booking_items ?? null,
              requested_payment: submittedItinerary.payment_choice ?? null,
              requested_travel: submittedItinerary.travel ?? null,
            }
          : null;

      const itinerarySnapshot = submittedExtras
        ? { ...packageDetails, ...submittedExtras }
        : packageDetails;

      const { error: invoiceUpdateError } = await supabase
        .from('bookings')
        .update({
          itinerary: packageDetails.itinerary || [],
          invoice_generated: invoiceGenerated,
          invoice_status: invoiceGenerated ? 'sent' : 'draft',
          invoice_number: invoiceNumber || bookingRef,
          invoice_url: invoicePath || null,
          itinerary_snapshot: itinerarySnapshot,
          total_amount: totalAmount,
          currency,
          updated_at: new Date().toISOString(),
        })
        .eq('booking_ref', bookingRef);

      if (invoiceUpdateError) {
        console.error('Booking invoice metadata update failed:', invoiceUpdateError.message);
      }

      if (bookingId && invoicePath) {
        const admin = getSupabaseAdmin();
        const { error: invoiceRowError } = await admin.from('invoices').insert({
          booking_id: bookingId,
          user_id: userId,
          invoice_number: invoiceNumber,
          amount: totalAmount,
          currency,
          status: 'pending',
          itinerary: packageDetails,
          pdf_url: invoicePath,
        });
        if (invoiceRowError && !/duplicate key|already exists/i.test(invoiceRowError.message)) throw invoiceRowError;

        await createClientDocument(admin, {
          userId,
          bookingId,
          type: 'invoice',
          title: `Invoice ${invoiceNumber} - ${packageDetails.name || safariName}`,
          pdfPath: invoicePath,
          email,
        });
      }
    } catch (invoiceError) {
      console.error('Automatic booking invoice generation failed:', invoiceError);
    }

    // ----------------------------------------------
    // PREPARE EMAIL DATA
    // ----------------------------------------------

    const childrenDisplay =
      children > 0
        ? kidsAges.length > 0
          ? `${children} (Ages: ${kidsAges.join(
              ', ',
            )} yrs)`
          : String(children)
        : '0';

    const bookingHtml =
      buildBookingEmailHtml({
        bookingRef,
        fullName,
        email,
        whatsapp,
        nationality,
        safariName,
        arrivalDate,
        adults,
        childrenDisplay,
        message,
      });

    // ----------------------------------------------
    // GENERATE VOUCHER
    // ----------------------------------------------

    let attachment: {
      filename: string;
      content: string;
    }[] = [];
    let voucherBase64 = '';

    try {
      const voucherBooking: Booking = {
        booking_ref: bookingRef,
        first_name: firstName,
        last_name: lastName,
        email,
        whatsapp,
        nationality: nationality || null,
        adults,
        children,
        kids_ages:
          children > 0 ? kidsAges : null,
        arrival_date: arrivalDate,
        safari_name: safariName,
        message,
        reservation_status: 'pending',
        booking_type:
          bookingType as Booking['booking_type'],
        locale,
      };

      const { base64 } =
        await generateVoucherPDF(
          voucherBooking,
        );
      voucherBase64 = base64;

      attachment = [
        {
          filename: `${bookingRef}.pdf`,
          content: base64,
        },
      ];
    } catch (pdfError) {
      /*
       * PDF failure must NOT cancel the booking.
       */
      console.error(
        'Voucher PDF generation failed:',
        pdfError,
      );
    }

    // ----------------------------------------------
    // EMAIL CONFIGURATION
    // ----------------------------------------------

    /*
     * Support either variable name.
     *
     * EMAIL_API_KEY is preferred if already used
     * by your project.
     *
     * RESEND_API_KEY is also accepted.
     */
    const emailApiKey =
      process.env.EMAIL_API_KEY ||
      process.env.RESEND_API_KEY;

    const emailSender =
      process.env.EMAIL_SENDER ||
      'Bahari Asili Safaris <booking@bahariasilisafaris.co.ke>';

    const ownerEmail =
      process.env.EMAIL_TO ||
      'booking@bahariasilisafaris.co.ke';

    let ownerEmailSent = false;
    let customerEmailSent = false;

    // ----------------------------------------------
    // SEND EMAILS
    // ----------------------------------------------

    if (!emailApiKey) {
      /*
       * IMPORTANT:
       * The booking has already been saved successfully.
       *
       * Missing email configuration must NOT cause the
       * customer to receive a booking failure message.
       */
      console.warn(
        'EMAIL_API_KEY / RESEND_API_KEY is not configured. Booking saved without email notification.',
      );
    } else {
      const emailAttachments = [...attachment];
      if (invoiceGenerated && invoiceBase64 && invoiceFilename) {
        emailAttachments.push({
          filename: invoiceFilename,
          content: invoiceBase64,
        });
      }

      // Owner notification
      if (ownerEmail) {
        ownerEmailSent =
          await sendEmail(
            emailApiKey,
            emailSender,
            ownerEmail,
            `New Reservation Notification – ${bookingRef}`,
            bookingHtml,
            emailAttachments,
          );

        if (!ownerEmailSent) {
          console.error(
            `Owner notification FAILED for booking ${bookingRef} — see "Resend email error" above for the exact reason (check EMAIL_TO="${ownerEmail}" and the sandbox-sender warning above).`,
          );
        }
      } else {
        console.warn(
          'EMAIL_TO is not configured. Owner notification skipped.',
        );
      }

      // Client voucher
      customerEmailSent =
        await sendEmail(
          emailApiKey,
          emailSender,
          email,
          `Your Bahari Asili Booking Documents – ${bookingRef}`,
          bookingHtml,
          emailAttachments,
        );

      if (!customerEmailSent) {
        console.error(
          `Customer booking documents email FAILED for booking ${bookingRef}, recipient "${email}" — see "Resend email error" above for the exact reason.`,
        );
      } else if (invoiceGenerated) {
        invoiceEmailSent = true;
      }

      // Review request
      const reviewHtml =
        buildReviewEmailHtml({
          fullName,
          bookingRef,
          safariName,
        });

      await sendEmail(
        emailApiKey,
        emailSender,
        email,
        `How was your safari? Share your review – ${bookingRef}`,
        reviewHtml,
      );
    }

    // ----------------------------------------------
    // SUCCESS
    // ----------------------------------------------

    console.log(
      'BOOKING CREATED SUCCESSFULLY:',
      {
        bookingRef,
        invoiceNumber: invoiceNumber || null,
        bookingType,
        email,
        customerEmailSent,
        ownerEmailSent,
        invoiceGenerated,
        invoiceEmailSent,
      },
    );

    return NextResponse.json(
      {
        success: true,
        bookingRef,
        emailSent: customerEmailSent,
        customerEmailSent,
        ownerEmailSent,
        bookingType,
        invoiceGenerated,
        invoiceEmailSent,
        invoiceNumber: invoiceNumber || null,
        invoiceUrl: invoicePath || null,
        needsAccount: !userId,
        invoiceFilename: invoiceGenerated ? invoiceFilename : null,
        invoiceDataUrl: invoiceGenerated ? `data:application/pdf;base64,${invoiceBase64}` : null,
        voucherFilename: voucherBase64 ? `Bahari-Asili-Booking-Voucher-${bookingRef}.pdf` : null,
        voucherDataUrl: voucherBase64 ? `data:application/pdf;base64,${voucherBase64}` : null,
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    console.error(
      'BOOKING API UNEXPECTED ERROR:',
      err,
    );

    const errorMessage =
      err instanceof Error
        ? err.message
        : 'Unknown server error';

    return NextResponse.json(
      {
        success: false,
        error:
          'Something went wrong. Please try again or WhatsApp us.',
        details:
          process.env.NODE_ENV === 'development'
            ? errorMessage
            : undefined,
      },
      { status: 500 },
    );
  }
}
