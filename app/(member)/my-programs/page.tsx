import Link from 'next/link';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { formatProgramWhen } from '@/lib/programs';

export default async function MyProgramsPage() {
  const profile = await requireProfile();
  const settings = await getClubSettings();
  const supabase = await createClient();

  const { data: registrations } = await supabase
    .from('program_registrations')
    .select('id, status, payment_status, waitlist_position, programs(id, title, start_at, end_at)')
    .eq('profile_id', profile.id)
    .in('status', ['registered', 'waitlisted'])
    .order('registered_at', { ascending: true });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold">My programs</h1>
        <p className="text-sm text-zinc-500">Programs you&apos;re registered for or waitlisted on.</p>
      </div>

      {!registrations?.length ? (
        <p className="text-sm text-zinc-400">
          You haven&apos;t registered for any programs.{' '}
          <Link href="/programs" className="text-emerald-700 hover:underline dark:text-emerald-400">
            Browse programs
          </Link>
          .
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {registrations.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
            >
              <div>
                <Link href={`/programs/${r.programs?.id}`} className="font-medium hover:underline">
                  {r.programs?.title}
                </Link>
                <p className="text-sm text-zinc-500">
                  {r.programs && formatProgramWhen(r.programs.start_at, r.programs.end_at, settings.timezone)}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className={r.status === 'registered' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                  {r.status === 'registered'
                    ? 'Registered'
                    : `Waitlist${r.waitlist_position ? ` #${r.waitlist_position}` : ''}`}
                </p>
                <p className="text-zinc-500">Payment: {r.payment_status}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
