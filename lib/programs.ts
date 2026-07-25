import { DateTime } from 'luxon';

export type ProgramAvailability = {
  registered_count: number;
  waitlisted_count: number;
  capacity: number;
};

export function spotsLeft(a: ProgramAvailability): number {
  return Math.max(0, a.capacity - a.registered_count);
}

export function formatProgramWhen(startAt: string, endAt: string, timezone: string): string {
  const start = DateTime.fromISO(startAt, { zone: 'utc' }).setZone(timezone);
  const end = DateTime.fromISO(endAt, { zone: 'utc' }).setZone(timezone);
  return `${start.toFormat('cccc, LLL d')} · ${start.toFormat('h:mm a')}–${end.toFormat('h:mm a')}`;
}

export function formatPrice(priceCents: number | null): string | null {
  if (priceCents == null) return null;
  if (priceCents === 0) return 'Free';
  return `$${(priceCents / 100).toFixed(2)}`;
}
