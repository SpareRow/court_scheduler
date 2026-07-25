'use client';

import { useTransition } from 'react';
import { registerForProgramAction, cancelRegistrationAction } from '@/lib/actions/programs';

export function RegisterButton({ programId, willWaitlist }: { programId: string; willWaitlist: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => registerForProgramAction(programId))}
      className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900"
    >
      {pending ? 'Registering…' : willWaitlist ? 'Join waitlist' : 'Register'}
    </button>
  );
}

export function CancelRegistrationButton({
  registrationId,
  programId,
}: {
  registrationId: string;
  programId: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (confirm('Cancel your registration?')) {
          startTransition(() => cancelRegistrationAction(registrationId, programId));
        }
      }}
      className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
    >
      {pending ? 'Cancelling…' : 'Cancel registration'}
    </button>
  );
}
