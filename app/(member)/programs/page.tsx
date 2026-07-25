import Link from 'next/link';
import { DateTime } from 'luxon';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { formatProgramWhen, formatPrice, spotsLeft } from '@/lib/programs';

export default async function ProgramsPage() {
  const settings = await getClubSettings();
  const supabase = await createClient();

  // RLS shows members only 'published' programs. Future programs first.
  const nowIso = DateTime.now().toUTC().toISO()!;
  const [{ data: programs }, { data: availability }] = await Promise.all([
    supabase
      .from('programs')
      .select('id, title, instructor_name, start_at, end_at, capacity, price_cents')
      .gte('end_at', nowIso)
      .order('start_at', { ascending: true }),
    supabase.from('program_availability').select('program_id, registered_count, waitlisted_count, capacity'),
  ]);

  const availById = new Map((availability ?? []).map((a) => [a.program_id, a]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold">Programs</h1>
        <p className="text-sm text-zinc-500">Lessons, clinics, and club-run programs.</p>
      </div>

      {!programs?.length ? (
        <p className="text-sm text-zinc-400">No upcoming programs right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {programs.map((p) => {
            const a = availById.get(p.id);
            const left = a
              ? spotsLeft({ registered_count: a.registered_count ?? 0, waitlisted_count: a.waitlisted_count ?? 0, capacity: a.capacity ?? p.capacity })
              : p.capacity;
            const price = formatPrice(p.price_cents);
            return (
              <li key={p.id}>
                <Link
                  href={`/programs/${p.id}`}
                  className="block rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{p.title}</p>
                      <p className="text-sm text-zinc-500">
                        {formatProgramWhen(p.start_at, p.end_at, settings.timezone)}
                      </p>
                      {p.instructor_name && (
                        <p className="text-sm text-zinc-500">with {p.instructor_name}</p>
                      )}
                    </div>
                    <div className="text-right text-sm">
                      {price && <p className="text-zinc-500">{price}</p>}
                      <p className={left > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                        {left > 0 ? `${left} spot${left === 1 ? '' : 's'} left` : 'Full — waitlist'}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
