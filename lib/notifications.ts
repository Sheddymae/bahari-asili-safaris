import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/email';
import {
  buildConfirmationEmailHtml,
  buildCustomEmailHtml,
  buildPaymentReminderEmailHtml,
  buildPreDepartureReminderEmailHtml,
  buildQuoteEmailHtml,
} from '@/lib/email-templates';
import { BOOKING_EMAIL, WHATSAPP_NUMBER, whatsappHref } from '@/lib/contact-info';
import { SITE_URL } from '@/lib/site';
import type { Booking } from '@/lib/supabase';

/**
 * Reusable notification layer.
 *
 * Every customer-facing message goes through `dispatchNotification`, which
 * writes an audit row to `notification_log`. Email uses the existing Resend
 * helper and the existing branded templates. WhatsApp needs a Business API
 * sender that has not been provisioned yet, so it falls back to a pre-filled
 * `wa.me` deep link and is logged as `queued` — it never claims to have been
 * delivered when it wasn't.
 *
 * Wording rule: a message that says a booking is confirmed may only be sent
 * once the reservation is actually confirmed (supplier confirmations recorded).
 */

export type NotificationTemplate =
  | 'booking_received'
  | 'quotation_prepared'
  | 'quotation_expiry'
  | 'payment_instructions'
  | 'payment_received'
  | 'supplier_confirmed'
  | 'booking_confirmed'
  | 'pre_travel_reminder'
  | 'cancellation'
  | 'refund_update'
  | 'custom';

export type NotificationChannel = 'email' | 'whatsapp';

export interface NotificationRequest {
  template: NotificationTemplate;
  channel?: NotificationChannel;
  booking: Booking;
  /** Overrides the booking email / WhatsApp number. */
  recipient?: string;
  subject?: string;
  messageHtml?: string;
}

export interface NotificationResult {
  channel: NotificationChannel;
  status: 'sent' | 'failed' | 'skipped' | 'queued';
  recipient?: string;
  subject?: string;
  whatsappLink?: string;
  error?: string;
}

interface RenderedNotification {
  subject: string;
  html: string;
  whatsappText: string;
}

const DEFAULT_SUBJECTS: Record<NotificationTemplate, string> = {
  booking_received: 'We have received your request',
  quotation_prepared: 'Your Bahari Asili Safaris quotation',
  quotation_expiry: 'Your quotation expires soon',
  payment_instructions: 'How to pay for your booking',
  payment_received: 'Payment received — thank you',
  supplier_confirmed: 'A supplier has confirmed your booking',
  booking_confirmed: 'Your booking is confirmed',
  pre_travel_reminder: 'Your trip is coming up',
  cancellation: 'Your booking has been cancelled',
  refund_update: 'Refund update for your booking',
  custom: 'A message from Bahari Asili Safaris',
};

function render(request: NotificationRequest): RenderedNotification {
  const { booking } = request;
  const reference = booking.booking_ref ? ` (${booking.booking_ref})` : '';
  const subjectBase = request.subject || DEFAULT_SUBJECTS[request.template];
  const subject = `${subjectBase}${reference}`;

  let html: string;
  switch (request.template) {
    case 'booking_received':
    case 'quotation_prepared':
      html = buildQuoteEmailHtml(booking);
      break;
    case 'quotation_expiry':
    case 'payment_instructions':
    case 'payment_received':
      html = buildPaymentReminderEmailHtml(booking);
      break;
    case 'pre_travel_reminder':
      html = buildPreDepartureReminderEmailHtml(booking);
      break;
    case 'supplier_confirmed':
    case 'booking_confirmed':
      html = buildConfirmationEmailHtml(booking);
      break;
    case 'cancellation':
    case 'refund_update':
    case 'custom':
    default:
      html = buildCustomEmailHtml(
        booking,
        request.messageHtml ||
          `<p>${escapeHtml(request.subject || DEFAULT_SUBJECTS[request.template])}</p>`,
      );
      break;
  }

  const whatsappText = [
    `Bahari Asili Safaris — ${subjectBase}`,
    booking.booking_ref ? `Reference: ${booking.booking_ref}` : '',
    booking.safari_name ? `Service: ${booking.safari_name}` : '',
    booking.arrival_date ? `Travel date: ${booking.arrival_date}` : '',
    `We will follow up on WhatsApp. ${SITE_URL}`,
  ]
    .filter(Boolean)
    .join('\n');

  return { subject, html, whatsappText };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function logNotification(entry: {
  bookingId?: number | null;
  channel: NotificationChannel;
  template: string;
  recipient?: string | null;
  subject?: string | null;
  status: 'queued' | 'sent' | 'failed' | 'skipped';
  error?: string | null;
}): Promise<void> {
  try {
    const admin = getSupabaseAdmin();
    await admin.from('notification_log').insert({
      booking_id: entry.bookingId ?? null,
      channel: entry.channel,
      template: entry.template,
      recipient: entry.recipient ?? null,
      subject: entry.subject ?? null,
      status: entry.status,
      error: entry.error ?? null,
    });
  } catch (err) {
    // Never let logging break a customer flow.
    console.error('notification_log insert failed:', err);
  }
}

/** Builds (but does not send) a WhatsApp deep link for staff to use. */
export function buildWhatsAppLink(phone: string | null | undefined, message: string): string {
  const digits = (phone || WHATSAPP_NUMBER).replace(/[^\d]/g, '');
  if (!digits) return whatsappHref(message);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export async function dispatchNotification(
  request: NotificationRequest,
): Promise<NotificationResult> {
  const channel = request.channel || 'email';
  const rendered = render(request);

  if (channel === 'whatsapp') {
    const recipient = request.recipient || (request.booking.whatsapp as string | undefined) || WHATSAPP_NUMBER;
    const link = buildWhatsAppLink(recipient, rendered.whatsappText);
    // No WhatsApp Business API sender is provisioned yet. Record the intent so
    // staff can send it, and report `queued` rather than pretending it went out.
    await logNotification({
      bookingId: request.booking.id ?? null,
      channel: 'whatsapp',
      template: request.template,
      recipient,
      subject: rendered.subject,
      status: 'queued',
    });
    return { channel: 'whatsapp', status: 'queued', recipient, subject: rendered.subject, whatsappLink: link };
  }

  const recipient =
    request.recipient ||
    (request.booking.email as string | undefined) ||
    (request.booking.whatsapp as string | undefined) ||
    BOOKING_EMAIL;

  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    await logNotification({
      bookingId: request.booking.id ?? null,
      channel: 'email',
      template: request.template,
      recipient,
      subject: rendered.subject,
      status: 'skipped',
      error: 'No valid recipient address.',
    });
    return { channel: 'email', status: 'skipped', recipient, subject: rendered.subject };
  }

  const sent = await sendEmail(recipient, rendered.subject, rendered.html);
  await logNotification({
    bookingId: request.booking.id ?? null,
    channel: 'email',
    template: request.template,
    recipient,
    subject: rendered.subject,
    status: sent ? 'sent' : 'failed',
    error: sent ? null : 'Resend rejected the message or EMAIL_API_KEY is unset.',
  });

  return {
    channel: 'email',
    status: sent ? 'sent' : 'failed',
    recipient,
    subject: rendered.subject,
  };
}

/**
 * Notification fired when a booking status changes. Keeps the mapping in one
 * place so routes cannot accidentally describe a booking as confirmed early.
 */
export async function notifyStatusChange(
  booking: Booking,
  fromStatus: string | null,
  toStatus: string,
): Promise<NotificationResult | null> {
  const template = ((): NotificationTemplate | null => {
    switch (toStatus) {
      case 'quotation_sent':
        return 'quotation_prepared';
      case 'awaiting_payment':
      case 'partially_paid':
        return 'payment_instructions';
      case 'supplier_confirmation_pending':
        // Nothing has been confirmed at this point, so stay silent rather than
        // send a message that says a supplier came back.
        return null;
      case 'confirmed':
        return 'booking_confirmed';
      case 'cancelled':
        return 'cancellation';
      case 'refund_pending':
      case 'refunded':
        return 'refund_update';
      default:
        return null;
    }
  })();

  if (!template) return null;
  if (template === 'booking_confirmed' && fromStatus === toStatus) return null;
  return dispatchNotification({ template, booking, channel: 'email' });
}
