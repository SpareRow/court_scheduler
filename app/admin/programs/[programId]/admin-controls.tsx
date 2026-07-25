'use client';

import { useTransition } from 'react';
import {
  setPaymentStatusAction,
  setProgramStatusAction,
  cancelRegistrationAction,
} from '@/lib/actions/programs';
import type { PaymentStatus } from '@/lib/types';

export function PaymentStatusSelect({
  registrationId,
  programId,
  value,
}: {
  registrationId: string;
  programId: string;
  value: PaymentStatus;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <select
      value={value}
      disabled={pending}
      onChange={(e) =>
        startTransition(() =>
          setPaymentStatusAction(registrationId, programId, e.target.value as PaymentStatus)
        )
      }
      className="rounded-md border border-zinc-300 px-2 py-1 text-sm disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900"
    >
      <option value="unpaid">unpaid</option>
      <option value="paid">paid</option>
      <option value="waived">waived</option>
    </select>
  );
}

export function ProgramStatusToggle({
  programId,
  status,
}: {
  programId: string;
  status: 'published' | 'cancelled';
}) {
  const [pending, startTransition] = useTransition();
  const next = status === 'published' ? 'cancelled' : 'published';
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => setProgramStatusAction(programId, next))}
      className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
    >
      {status === 'published' ? 'Cancel program' : 'Re-publish program'}
    </button>
  );
}

export function AdminCancelRegistration({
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
      onClick={() => startTransition(() => cancelRegistrationAction(registrationId, programId))}
      className="text-sm text-red-600 hover:underline disabled:opacity-50"
    >
      Remove
    </button>
  );
}
