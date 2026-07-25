import { createClient } from '@/lib/supabase/server';
import type { DurationMinutes } from '@/lib/types';
import { CreateCourtForm, DurationToggle, CourtActiveToggle } from './court-controls';

const ALL_DURATIONS: DurationMinutes[] = [60, 90, 120];

export default async function AdminCourtsPage() {
  const supabase = await createClient();
  const [{ data: courts }, { data: durations }] = await Promise.all([
    supabase.from('courts').select('id, name, is_active, sort_order').order('sort_order'),
    supabase.from('court_durations').select('court_id, duration_minutes'),
  ]);

  const enabledByCourt = new Map<string, Set<number>>();
  for (const d of durations ?? []) {
    const set = enabledByCourt.get(d.court_id) ?? new Set<number>();
    set.add(d.duration_minutes);
    enabledByCourt.set(d.court_id, set);
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold">Courts</h1>
        <p className="text-sm text-zinc-500">Add courts and set which booking durations each one allows.</p>
      </div>

      <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <CreateCourtForm />
      </section>

      <section className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
            <tr>
              <th className="px-4 py-2 font-medium">Court</th>
              <th className="px-4 py-2 font-medium">Allowed durations</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {(courts ?? []).map((c) => {
              const enabled = enabledByCourt.get(c.id) ?? new Set<number>();
              return (
                <tr key={c.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-900">
                  <td className="px-4 py-2 font-medium">{c.name}</td>
                  <td className="px-4 py-2">
                    <div className="flex gap-4">
                      {ALL_DURATIONS.map((d) => (
                        <DurationToggle key={d} courtId={c.id} duration={d} enabled={enabled.has(d)} />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    {c.is_active ? (
                      <span className="text-emerald-700 dark:text-emerald-400">Active</span>
                    ) : (
                      <span className="text-zinc-400">Disabled</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <CourtActiveToggle courtId={c.id} isActive={c.is_active} />
                  </td>
                </tr>
              );
            })}
            {!courts?.length && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-zinc-400">
                  No courts yet — add one above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
