/**
 * Reservation lifecycle — single source of truth.
 *
 * `booking_status` is the rich lifecycle stored on `bookings`. The legacy
 * coarse `reservation_status` (`pending|confirmed|cancelled|completed`) is
 * mirrored by a database trigger so older routes and dashboard filters keep
 * working. Everything that changes status must go through this module so the
 * allowed transitions are identical in the API and in the UI.
 */

export const RESERVATION_STATUSES = [
  'new_enquiry',
  'quotation_pending',
  'quotation_sent',
  'awaiting_customer',
  'awaiting_payment',
  'partially_paid',
  'supplier_confirmation_pending',
  'confirmed',
  'completed',
  'cancelled',
  'refund_pending',
  'refunded',
] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const TERMINAL_STATUSES: ReservationStatus[] = ['completed', 'refunded'];
export const CANCELLED_STATUSES: ReservationStatus[] = ['cancelled', 'refund_pending', 'refunded'];

/** States where money has not yet been settled in full. */
export const UNPAID_STATUSES: ReservationStatus[] = [
  'new_enquiry',
  'quotation_pending',
  'quotation_sent',
  'awaiting_customer',
  'awaiting_payment',
];

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  new_enquiry: 'New enquiry',
  quotation_pending: 'Quotation pending',
  quotation_sent: 'Quotation sent',
  awaiting_customer: 'Awaiting customer',
  awaiting_payment: 'Awaiting payment',
  partially_paid: 'Partially paid',
  supplier_confirmation_pending: 'Supplier confirmation pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  refund_pending: 'Refund pending',
  refunded: 'Refunded',
};

export const STATUS_DESCRIPTIONS: Record<ReservationStatus, string> = {
  new_enquiry: 'Request received. Nothing has been quoted or confirmed yet.',
  quotation_pending: 'A quotation is being prepared internally.',
  quotation_sent: 'The quotation has been sent and the customer has not responded yet.',
  awaiting_customer: 'Waiting on the customer to accept, amend or decline the quotation.',
  awaiting_payment: 'Quotation accepted. Waiting for the deposit or full payment.',
  partially_paid: 'Some money has been received. Balance is still outstanding.',
  supplier_confirmation_pending:
    'Payment or agreement is in place, but the external supplier has not confirmed yet.',
  confirmed: 'All required supplier confirmations are in and the booking is secured.',
  completed: 'Travel has finished and the booking is closed.',
  cancelled: 'The booking was cancelled before travel.',
  refund_pending: 'A refund has been approved and is being processed.',
  refunded: 'The refund has been paid back to the customer.',
};

export type StatusTone = 'neutral' | 'attention' | 'progress' | 'positive' | 'negative';

export const STATUS_TONE: Record<ReservationStatus, StatusTone> = {
  new_enquiry: 'attention',
  quotation_pending: 'progress',
  quotation_sent: 'progress',
  awaiting_customer: 'progress',
  awaiting_payment: 'attention',
  partially_paid: 'attention',
  supplier_confirmation_pending: 'progress',
  confirmed: 'positive',
  completed: 'neutral',
  cancelled: 'negative',
  refund_pending: 'attention',
  refunded: 'neutral',
};

/**
 * Allowed transitions. A status may always move to `cancelled` (except once
 * already terminal) and a cancellation may escalate to refund handling.
 */
const TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  new_enquiry: ['quotation_pending', 'quotation_sent', 'awaiting_customer', 'awaiting_payment', 'cancelled'],
  quotation_pending: ['quotation_sent', 'awaiting_customer', 'awaiting_payment', 'cancelled'],
  quotation_sent: ['awaiting_customer', 'awaiting_payment', 'quotation_pending', 'cancelled'],
  awaiting_customer: ['quotation_sent', 'awaiting_payment', 'quotation_pending', 'cancelled'],
  awaiting_payment: ['partially_paid', 'supplier_confirmation_pending', 'confirmed', 'cancelled'],
  partially_paid: ['awaiting_payment', 'supplier_confirmation_pending', 'confirmed', 'cancelled'],
  supplier_confirmation_pending: ['confirmed', 'awaiting_payment', 'partially_paid', 'cancelled'],
  confirmed: ['completed', 'supplier_confirmation_pending', 'cancelled'],
  completed: ['refund_pending'],
  cancelled: ['refund_pending', 'refunded'],
  refund_pending: ['refunded', 'cancelled'],
  refunded: [],
};

export function isReservationStatus(value: unknown): value is ReservationStatus {
  return typeof value === 'string' && (RESERVATION_STATUSES as readonly string[]).includes(value);
}

export function canTransition(from: ReservationStatus, to: ReservationStatus): boolean {
  if (from === to) return true;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export function allowedTransitions(from: ReservationStatus): ReservationStatus[] {
  return TRANSITIONS[from] || [];
}

/** Coarse status used by the legacy `reservation_status` column. */
export function legacyStatusFor(status: ReservationStatus): 'pending' | 'confirmed' | 'completed' | 'cancelled' {
  switch (status) {
    case 'confirmed':
      return 'confirmed';
    case 'completed':
      return 'completed';
    case 'cancelled':
    case 'refund_pending':
    case 'refunded':
      return 'cancelled';
    default:
      return 'pending';
  }
}

export function isCancelledStatus(status: string | null | undefined): boolean {
  return !!status && (CANCELLED_STATUSES as string[]).includes(status);
}

/**
 * Statuses a booking may hold while it is still active. Used by filters and
 * the overview counters.
 */
export const ACTIVE_STATUSES: ReservationStatus[] = RESERVATION_STATUSES.filter(
  (status) => !CANCELLED_STATUSES.includes(status) && status !== 'completed',
);
