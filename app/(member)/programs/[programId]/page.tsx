import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';
import { formatProgramWhen, formatPrice, spotsLeft } from '@/lib/programs';
import { RegisterButton, CancelRegistrationButton } from './register-buttons';

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ programId: string }>;
}) {
  const { programId } = await params;
  const profile = await requireProfile();
  const settings = await getClubSettings();
  const supabase = await createClient();

  const [{ data: program }, { data: availability }, { data: myReg }] = await Promise.all([
    supabase
      .from('programs')
      .select('id, title, description, instructor_name, start_at, end_at, capacity, price_cents, status')
      .eq('id', programId)
      .maybeSingle(),
    supabase
      .from('program_availability')
      .select('registered_count, waitlisted_count, capacity')
      .eq('program_id', programId)
      .maybeSingle(),
    supabase
      .from('program_registrations')
      .select('id, status, payment_status')
      .eq('program_id', programId)
      .eq('profile_id', profile.id)
      .in('status', ['registered', 'waitlisted'])
      .maybeSingle(),
  ]);

  if (!program) notFound();

  const left = availability
    ? spotsLeft({
        registered_count: availability.registered_count ?? 0,
        waitlisted_count: availability.waitlisted_count ?? 0,
        capacity: availability.capacity ?? program.capacity,
      })
    : program.capacity;
  const price = formatPrice(program.price_cents);

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      <Link href="/programs" className="text-sm text-zinc-500 hover:underline">
        ← All programs
      </Link>

      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold">{program.title}</h1>
        <p className="text-sm text-zinc-500">{formatProgramWhen(program.start_at, program.end_at, settings.timezone)}</p>
        {program.instructor_name && <p className="text-sm text-zinc-500">Instructor: {program.instructor_name}</p>}
        {price && <p className="text-sm text-zinc-500">Price: {price}</p>}
        {program.description && <p className="mt-2 text-sm whitespace-pre-wrap">{program.description}</p>}
      </div>

      <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        {myReg ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              You are{' '}
              <span className="font-medium">
                {myReg.status === 'registered' ? 'registered' : 'on the waitlist'}
              </span>
              {' · '}
              <span className="text-zinc-500">payment: {myReg.payment_status}</span>
            </p>
            <CancelRegistrationButton registrationId={myReg.id} programId={program.id} />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-zinc-500">
              {left > 0 ? `${left} spot${left === 1 ? '' : 's'} left` : 'This program is full — you can join the waitlist.'}
            </p>
            <RegisterButton programId={program.id} willWaitlist={left === 0} />
          </div>
        )}
      </div>
    </div>
  );
}
