import { DateTime } from 'luxon';

// Always render in the club's timezone, never the viewer's browser timezone —
// a single shared calendar must show the same wall-clock time to everyone.
export function formatTimeInClubTz(isoString: string, timezone: string): string {
  return DateTime.fromISO(isoString, { zone: 'utc' }).setZone(timezone).toFormat('h:mm a');
}

export function formatDateInClubTz(isoString: string, timezone: string): string {
  return DateTime.fromISO(isoString, { zone: 'utc' }).setZone(timezone).toFormat('cccc, LLL d');
}

export function formatDateShortInClubTz(dateStr: string, timezone: string): string {
  return DateTime.fromISO(dateStr, { zone: timezone }).toFormat('ccc M/d');
}

// 'YYYY-MM-DD' for `dateStr`, local to the club timezone.
export function todayInClubTz(timezone: string): string {
  return DateTime.now().setZone(timezone).toISODate()!;
}

export function addDays(dateStr: string, days: number, timezone: string): string {
  return DateTime.fromISO(dateStr, { zone: timezone }).plus({ days }).toISODate()!;
}
