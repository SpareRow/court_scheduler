import Link from 'next/link';
import { DateTime } from 'luxon';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { computeReleaseInstant } from '@/lib/booking-window';
import { addDays, formatDateShortInClubTz, todayInClubTz } from '@/lib/format';

function timeSlots(openHour: number, closeHour: number): string[] {
  const slots: string[] = [];
  for (let minutes = openHour * 60; minutes < closeHour * 60; minutes += 30) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
  return slots;
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; player?: string }>;
}) {
  const { date: dateParam, player } = await searchParams;
  const playerQuery = player ? `&player=${player}` : '';
  const settings = await getClubSettings();
  const today = todayInClubTz(settings.timezone);
  const visibleDates = Array.from({ length: settings.booking_window_days + 1 }, (_, i) =>
    addDays(today, i, settings.timezone)
  );

  const selectedDate = visibleDates.includes(dateParam ?? '') ? dateParam! : today;
  const now = DateTime.now();
  const releaseInstant = computeReleaseInstant(
    selectedDate,
    settings.timezone,
    settings.booking_window_days,
    settings.release_hour
  );
  const isOpen = now >= releaseInstant;

  const supabase = await createClient();
  const [{ data: courts }, { data: durationsRows }] = await Promise.all([
    supabase.from('courts').select('id, name, sort_order').eq('is_active', true).order('sort_order'),
    supabase.from('court_durations').select('court_id, duration_minutes'),
  ]);

  const durationsByCourtId = new Map<string, number[]>();
  for (const row of durationsRows ?? []) {
    const list = durationsByCourtId.get(row.court_id) ?? [];
    list.push(row.duration_minutes);
    durationsByCourtId.set(row.court_id, list);
  }

  const dayStart = DateTime.fromISO(selectedDate, { zone: settings.timezone }).startOf('day');
  const dayEnd = dayStart.plus({ days: 1 });

  const { data: bookings } = isOpen
    ? await supabase
        .from('court_availability')
        .select('court_id, start_at, end_at')
        .gte('start_at', dayStart.toUTC().toISO()!)
        .lt('start_at', dayEnd.toUTC().toISO()!)
    : { data: [] };

  const slots = timeSlots(settings.open_hour, settings.close_hour);

  function isBusy(courtId: string, slotTime: string) {
    const slotStart = DateTime.fromISO(`${selectedDate}T${slotTime}`, { zone: settings.timezone });
    const slotEnd = slotStart.plus({ minutes: 30 });
    return (bookings ?? []).some((b) => {
      if (b.court_id !== courtId) return false;
      const bStart = DateTime.fromISO(b.start_at!, { zone: 'utc' }).setZone(settings.timezone);
      const bEnd = DateTime.fromISO(b.end_at!, { zone: 'utc' }).setZone(settings.timezone);
      return slotStart < bEnd && bStart < slotEnd;
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold">Book a court</h1>
        <p className="text-sm text-zinc-500">
          Courts open for booking {settings.booking_window_days} days ahead at{' '}
          {settings.release_hour > 12 ? settings.release_hour - 12 : settings.release_hour}
          {settings.release_hour >= 12 ? 'pm' : 'am'}.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {visibleDates.map((d) => {
          const dReleaseInstant = computeReleaseInstant(
            d,
            settings.timezone,
            settings.booking_window_days,
            settings.release_hour
          );
          const dOpen = now >= dReleaseInstant;
          const active = d === selectedDate;
          return (
            <Link
              key={d}
              href={`/book?date=${d}${playerQuery}`}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                active
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900'
                  : dOpen
                    ? 'border-zinc-300 dark:border-zinc-700'
                    : 'border-zinc-200 text-zinc-400 dark:border-zinc-800 dark:text-zinc-600'
              }`}
            >
              {formatDateShortInClubTz(d, settings.timezone)}
            </Link>
          );
        })}
      </div>

      {!isOpen ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          This day opens for booking on {releaseInstant.toFormat('cccc, LLL d')} at{' '}
          {releaseInstant.toFormat('h:mm a')}.
        </p>
      ) : !courts?.length ? (
        <p className="text-sm text-zinc-500">No courts configured yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="px-3 py-2 text-left font-medium text-zinc-500">Time</th>
                {courts.map((c) => (
                  <th key={c.id} className="px-3 py-2 text-left font-medium text-zinc-500">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((time) => (
                <tr key={time} className="border-b border-zinc-100 last:border-0 dark:border-zinc-900">
                  <td className="px-3 py-2 text-zinc-500">
                    {DateTime.fromISO(time, { zone: settings.timezone }).toFormat('h:mm a')}
                  </td>
                  {courts.map((c) => {
                    const busy = isBusy(c.id, time);
                    return (
                      <td key={c.id} className="px-3 py-2">
                        {busy ? (
                          <span className="text-zinc-400">Booked</span>
                        ) : (
                          <Link
                            href={`/book/new?court=${c.id}&date=${selectedDate}&time=${time}${playerQuery}`}
                            className="text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            Book
                          </Link>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
