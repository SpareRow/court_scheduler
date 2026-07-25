import { createClient } from '@/lib/supabase/server';
import { InviteForm } from './invite-form';
import { RosterRowActions } from './roster-row-actions';

export default async function RosterPage() {
  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, status, created_at')
    .order('created_at', { ascending: false });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold">Roster</h1>
        <p className="text-sm text-zinc-500">Invite members and manage roles/status.</p>
      </div>

      <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <InviteForm />
      </section>

      <section className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Email</th>
              <th className="px-4 py-2 font-medium">Role</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {profiles?.map((p) => (
              <tr key={p.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-900">
                <td className="px-4 py-2">{p.full_name || '—'}</td>
                <td className="px-4 py-2">{p.email}</td>
                <td className="px-4 py-2 capitalize">{p.role}</td>
                <td className="px-4 py-2 capitalize">{p.status}</td>
                <td className="px-4 py-2">
                  <RosterRowActions
                    profileId={p.id}
                    role={p.role as 'member' | 'admin'}
                    status={p.status as 'invited' | 'active' | 'disabled'}
                  />
                </td>
              </tr>
            ))}
            {!profiles?.length && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-zinc-400">
                  No members yet — send your first invite above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
