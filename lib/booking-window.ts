import { DateTime } from 'luxon';

/**
 * UX-only mirror of compute_release_instant() in
 * supabase/migrations/0002_bookings.sql — the Postgres function inside
 * create_booking() is the actual enforcement point. This just lets the
 * calendar grey out slots without a round trip.
 */
export function computeReleaseInstant(
  slotDate: string, // 'YYYY-MM-DD'
  clubTimezone: string,
  windowDays: number,
  releaseHour: number
): DateTime {
  return DateTime.fromISO(slotDate, { zone: clubTimezone })
    .minus({ days: windowDays })
    .set({ hour: releaseHour, minute: 0, second: 0, millisecond: 0 });
}

export function isSlotBookable(
  slotDate: string,
  clubTimezone: string,
  windowDays: number,
  releaseHour: number,
  now: Date = new Date()
): boolean {
  const releaseInstant = computeReleaseInstant(slotDate, clubTimezone, windowDays, releaseHour);
  return DateTime.fromJSDate(now).setZone(clubTimezone) >= releaseInstant;
}
