import { DateTime } from 'luxon';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { AdminCancelBooking } from './admin-cancel-booking';

export default async function AdminBookingsPage() {
  const settings = await getClubSettings();
  const supabase = await createClient();

  // Admin RLS returns all bookings; disambiguate the organizer FK (bookings has
  // both created_by and cancelled_by pointing at profiles).
  const nowIso = DateTime.now().toUTC().toISO()!;
  const { data: bookings } = await supabase
    .from('bookings')
    .select('id, start_at, end_at, status, courts(name), profiles!bookings_created_by_fkey(full_name, email)')
    .eq('status', 'confirmed')
    .gte('end_at', nowIso)
    .order('start_at', { ascending: true });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold">Bookings</h1>
        <p className="text-sm text-zinc-500">All upcoming confirmed bookings. Cancel on a member&apos;s behalf if needed.</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
            <tr>
              <th className="px-4 py-2 font-medium">When</th>
              <th className="px-4 py-2 font-medium">Court</th>
              <th className="px-4 py-2 font-medium">Organizer</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {(bookings ?? []).map((b) => {
              const start = DateTime.fromISO(b.start_at, { zone: 'utc' }).setZone(settings.timezone);
              const end = DateTime.fromISO(b.end_at, { zone: 'utc' }).setZone(settings.timezone);
              return (
                <tr key={b.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-900">
                  <td className="px-4 py-2">
                    {start.toFormat('ccc LLL d')} · {start.toFormat('h:mm a')}–{end.toFormat('h:mm a')}
                  </td>
                  <td className="px-4 py-2">{b.courts?.name}</td>
                  <td className="px-4 py-2">{b.profiles?.full_name || b.profiles?.email || '—'}</td>
                  <td className="px-4 py-2 text-right">
                    <AdminCancelBooking bookingId={b.id} />
                  </td>
                </tr>
              );
            })}
            {!bookings?.length && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-zinc-400">
                  No upcoming bookings.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
