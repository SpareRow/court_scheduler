import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { formatProgramWhen } from '@/lib/programs';
import { CreateProgramForm } from './create-program-form';

export default async function AdminProgramsPage() {
  const settings = await getClubSettings();
  const supabase = await createClient();

  const { data: programs } = await supabase
    .from('programs')
    .select('id, title, start_at, end_at, capacity, status')
    .order('start_at', { ascending: false });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold">Programs</h1>
        <p className="text-sm text-zinc-500">Create programs and manage registrants.</p>
      </div>

      <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <h2 className="mb-3 text-sm font-medium">New program</h2>
        <CreateProgramForm />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-zinc-500">All programs</h2>
        {!programs?.length ? (
          <p className="text-sm text-zinc-400">No programs yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {programs.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/admin/programs/${p.id}`}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
                >
                  <div>
                    <p className="font-medium">
                      {p.title}
                      {p.status === 'cancelled' && <span className="ml-2 text-xs text-red-600">Cancelled</span>}
                    </p>
                    <p className="text-sm text-zinc-500">{formatProgramWhen(p.start_at, p.end_at, settings.timezone)}</p>
                  </div>
                  <span className="text-sm text-zinc-400">cap {p.capacity}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
