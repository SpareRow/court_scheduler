import Link from 'next/link';
import { DateTime } from 'luxon';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { formatProgramWhen } from '@/lib/programs';

export default async function DashboardPage() {
  const profile = await requireProfile();
  const settings = await getClubSettings();
  const supabase = await createClient();
  const nowIso = DateTime.now().toUTC().toISO()!;

  const [{ data: bookings }, { data: registrations }] = await Promise.all([
    supabase
      .from('bookings')
      .select('id, start_at, end_at, status, courts(name)')
      .eq('status', 'confirmed')
      .gte('end_at', nowIso)
      .order('start_at', { ascending: true })
      .limit(5),
    supabase
      .from('program_registrations')
      .select('id, status, waitlist_position, programs(id, title, start_at, end_at)')
      .in('status', ['registered', 'waitlisted'])
      .eq('profile_id', profile.id)
      .order('registered_at', { ascending: true }),
  ]);

  const upcomingRegistrations = (registrations ?? []).filter(
    (r) => r.programs && DateTime.fromISO(r.programs.end_at, { zone: 'utc' }).toISO()! >= nowIso
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold">Welcome, {profile.full_name || profile.email}</h1>
        <p className="text-sm text-zinc-500">Here&apos;s what&apos;s coming up.</p>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-500">Upcoming court bookings</h2>
          <Link href="/book" className="text-sm text-emerald-700 hover:underline dark:text-emerald-400">
            Book a court
          </Link>
        </div>
        {bookings?.length ? (
          <ul className="flex flex-col gap-2">
            {bookings.map((b) => {
              const start = DateTime.fromISO(b.start_at, { zone: 'utc' }).setZone(settings.timezone);
              const end = DateTime.fromISO(b.end_at, { zone: 'utc' }).setZone(settings.timezone);
              return (
                <li
                  key={b.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
                >
                  <span className="font-medium">{b.courts?.name}</span>
                  <span className="text-sm text-zinc-500">
                    {start.toFormat('ccc LLL d')} · {start.toFormat('h:mm a')}–{end.toFormat('h:mm a')}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-zinc-400">
            No upcoming bookings.{' '}
            <Link href="/book" className="text-emerald-700 hover:underline dark:text-emerald-400">
              Reserve a court
            </Link>
            .
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-500">Your programs</h2>
          <Link href="/programs" className="text-sm text-emerald-700 hover:underline dark:text-emerald-400">
            Browse programs
          </Link>
        </div>
        {upcomingRegistrations.length ? (
          <ul className="flex flex-col gap-2">
            {upcomingRegistrations.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
              >
                <Link href={`/programs/${r.programs?.id}`} className="font-medium hover:underline">
                  {r.programs?.title}
                </Link>
                <span className="text-sm text-zinc-500">
                  {r.programs && formatProgramWhen(r.programs.start_at, r.programs.end_at, settings.timezone)}
                  {r.status === 'waitlisted' && ` · waitlist #${r.waitlist_position ?? '?'}`}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-400">You&apos;re not registered for any upcoming programs.</p>
        )}
      </section>
    </div>
  );
}
