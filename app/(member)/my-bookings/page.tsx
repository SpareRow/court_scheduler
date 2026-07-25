import { DateTime } from 'luxon';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { CancelButton } from './cancel-button';

export default async function MyBookingsPage() {
  const profile = await requireProfile();
  const settings = await getClubSettings();
  const supabase = await createClient();

  // RLS already limits rows to bookings the caller organizes, is tagged on, or
  // (if admin) all bookings — admins get a full oversight view in Phase 5.
  const { data: bookings } = await supabase
    .from('bookings')
    .select('id, start_at, end_at, duration_minutes, status, created_by, courts(name)')
    .order('start_at', { ascending: true });

  // Player rosters. Names come from member_directory (readable by any
  // authenticated user) rather than profiles (RLS: self/admin only), so a
  // member can see who they're playing with. RLS on booking_players already
  // scopes these to bookings the caller participates in.
  const bookingIds = (bookings ?? []).map((b) => b.id);
  const [{ data: players }, { data: directory }] = await Promise.all([
    bookingIds.length
      ? supabase.from('booking_players').select('booking_id, profile_id, is_organizer').in('booking_id', bookingIds)
      : Promise.resolve({ data: [] as { booking_id: string; profile_id: string; is_organizer: boolean }[] }),
    supabase.from('member_directory').select('id, full_name'),
  ]);
  const nameById = new Map((directory ?? []).map((m) => [m.id, m.full_name]));
  const playersByBooking = new Map<string, string[]>();
  for (const p of players ?? []) {
    const list = playersByBooking.get(p.booking_id) ?? [];
    list.push(nameById.get(p.profile_id) ?? 'Member');
    playersByBooking.set(p.booking_id, list);
  }

  const now = DateTime.now();
  const upcoming = (bookings ?? []).filter(
    (b) => b.status === 'confirmed' && DateTime.fromISO(b.end_at, { zone: 'utc' }) > now
  );
  const past = (bookings ?? []).filter(
    (b) => b.status === 'cancelled' || DateTime.fromISO(b.end_at, { zone: 'utc' }) <= now
  );

  function row(b: (typeof upcoming)[number]) {
    const start = DateTime.fromISO(b.start_at, { zone: 'utc' }).setZone(settings.timezone);
    const end = DateTime.fromISO(b.end_at, { zone: 'utc' }).setZone(settings.timezone);
    return (
      <div
        key={b.id}
        className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
      >
        <div>
          <p className="font-medium">{b.courts?.name}</p>
          <p className="text-sm text-zinc-500">
            {start.toFormat('cccc, LLL d')} · {start.toFormat('h:mm a')}–{end.toFormat('h:mm a')}
            {b.status === 'cancelled' && ' · Cancelled'}
          </p>
          {(playersByBooking.get(b.id)?.length ?? 0) > 0 && (
            <p className="text-sm text-zinc-500">Players: {playersByBooking.get(b.id)!.join(', ')}</p>
          )}
          {b.created_by === profile.id && <p className="text-xs text-zinc-400">You organized this</p>}
        </div>
        {b.status === 'confirmed' &&
          DateTime.fromISO(b.end_at, { zone: 'utc' }) > now &&
          (b.created_by === profile.id || profile.role === 'admin') && <CancelButton bookingId={b.id} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold">My bookings</h1>
        <p className="text-sm text-zinc-500">Up to {settings.max_active_bookings_per_member} active bookings at a time.</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-zinc-500">Upcoming</h2>
        {upcoming.length ? upcoming.map(row) : <p className="text-sm text-zinc-400">No upcoming bookings.</p>}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-zinc-500">Past &amp; cancelled</h2>
        {past.length ? past.map(row) : <p className="text-sm text-zinc-400">Nothing here yet.</p>}
      </section>
    </div>
  );
}
