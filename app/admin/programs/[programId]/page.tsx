import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { formatProgramWhen, formatPrice } from '@/lib/programs';
import type { PaymentStatus } from '@/lib/types';
import { PaymentStatusSelect, ProgramStatusToggle, AdminCancelRegistration } from './admin-controls';

export default async function AdminProgramDetailPage({
  params,
}: {
  params: Promise<{ programId: string }>;
}) {
  const { programId } = await params;
  const settings = await getClubSettings();
  const supabase = await createClient();

  const { data: program } = await supabase
    .from('programs')
    .select('id, title, description, instructor_name, start_at, end_at, capacity, price_cents, status')
    .eq('id', programId)
    .maybeSingle();

  if (!program) notFound();

  // Admin RLS lets this read all registrations + all profiles (for names).
  const { data: registrations } = await supabase
    .from('program_registrations')
    .select('id, status, payment_status, waitlist_position, profiles(full_name, email)')
    .eq('program_id', programId)
    .in('status', ['registered', 'waitlisted'])
    .order('status', { ascending: true })
    .order('waitlist_position', { ascending: true, nullsFirst: true })
    .order('registered_at', { ascending: true });

  const registered = (registrations ?? []).filter((r) => r.status === 'registered');
  const waitlisted = (registrations ?? []).filter((r) => r.status === 'waitlisted');

  function rosterRow(r: NonNullable<typeof registrations>[number]) {
    return (
      <tr key={r.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-900">
        <td className="px-3 py-2">{r.profiles?.full_name || r.profiles?.email || 'Member'}</td>
        <td className="px-3 py-2">
          {r.status === 'waitlisted' ? `Waitlist #${r.waitlist_position ?? '?'}` : 'Registered'}
        </td>
        <td className="px-3 py-2">
          <PaymentStatusSelect
            registrationId={r.id}
            programId={program!.id}
            value={r.payment_status as PaymentStatus}
          />
        </td>
        <td className="px-3 py-2 text-right">
          <AdminCancelRegistration registrationId={r.id} programId={program!.id} />
        </td>
      </tr>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/programs" className="text-sm text-zinc-500 hover:underline">
        ← All programs
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">
            {program.title}
            {program.status === 'cancelled' && <span className="ml-2 text-sm text-red-600">Cancelled</span>}
          </h1>
          <p className="text-sm text-zinc-500">{formatProgramWhen(program.start_at, program.end_at, settings.timezone)}</p>
          {program.instructor_name && <p className="text-sm text-zinc-500">Instructor: {program.instructor_name}</p>}
          {formatPrice(program.price_cents) && (
            <p className="text-sm text-zinc-500">Price: {formatPrice(program.price_cents)}</p>
          )}
          <p className="text-sm text-zinc-500">
            {registered.length}/{program.capacity} registered · {waitlisted.length} waitlisted
          </p>
        </div>
        <ProgramStatusToggle programId={program.id} status={program.status as 'published' | 'cancelled'} />
      </div>

      {registrations?.length ? (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-3 py-2 font-medium">Member</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Payment</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {registered.map(rosterRow)}
              {waitlisted.map(rosterRow)}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-zinc-400">No registrations yet.</p>
      )}
    </div>
  );
}
