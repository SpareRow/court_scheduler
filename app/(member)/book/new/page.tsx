import { DateTime } from 'luxon';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import { getClubSettings } from '@/lib/club-settings';
import { getDirectory } from '@/lib/members';
import { isSlotBookable } from '@/lib/booking-window';
import { NewBookingForm } from './new-booking-form';

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ court?: string; date?: string; time?: string; player?: string }>;
}) {
  const { court: courtId, date, time, player } = await searchParams;
  if (!courtId || !date || !time) {
    redirect('/book');
  }

  const profile = await requireProfile();
  const settings = await getClubSettings();
  if (!isSlotBookable(date, settings.timezone, settings.booking_window_days, settings.release_hour)) {
    redirect(`/book?date=${date}`);
  }

  const supabase = await createClient();
  const [{ data: court }, { data: durationRows }, { data: dayBookings }, members] = await Promise.all([
    supabase.from('courts').select('id, name').eq('id', courtId).single(),
    supabase.from('court_durations').select('duration_minutes').eq('court_id', courtId),
    supabase
      .from('court_availability')
      .select('start_at, end_at')
      .eq('court_id', courtId)
      .gte('start_at', DateTime.fromISO(date, { zone: settings.timezone }).startOf('day').toUTC().toISO()!)
      .lt('start_at', DateTime.fromISO(date, { zone: settings.timezone }).plus({ days: 1 }).startOf('day').toUTC().toISO()!),
    getDirectory(profile.id),
  ]);

  if (!court) {
    redirect('/book');
  }

  const slotStart = DateTime.fromISO(`${date}T${time}`, { zone: settings.timezone });
  const closeTime = DateTime.fromISO(date, { zone: settings.timezone }).set({ hour: settings.close_hour });

  const availableDurations = (durationRows ?? [])
    .map((r) => r.duration_minutes)
    .filter((mins) => {
      const slotEnd = slotStart.plus({ minutes: mins });
      if (slotEnd > closeTime) return false;
      return !(dayBookings ?? []).some((b) => {
        const bStart = DateTime.fromISO(b.start_at!, { zone: 'utc' }).setZone(settings.timezone);
        const bEnd = DateTime.fromISO(b.end_at!, { zone: 'utc' }).setZone(settings.timezone);
        return slotStart < bEnd && bStart < slotEnd;
      });
    })
    .sort((a, b) => a - b);

  const initialSelectedIds =
    player && members.some((m) => m.id === player) ? [player] : [];

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6">
      <h1 className="text-lg font-semibold">Confirm booking</h1>
      <NewBookingForm
        courtId={court.id}
        courtName={court.name}
        date={date}
        time={time}
        displayTime={slotStart.toFormat('cccc, LLL d — h:mm a')}
        availableDurations={availableDurations}
        members={members}
        initialSelectedIds={initialSelectedIds}
      />
    </div>
  );
}
