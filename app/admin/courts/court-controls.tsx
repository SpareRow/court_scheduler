'use client';

import { useActionState, useOptimistic, useTransition } from 'react';
import {
  createCourtAction,
  setCourtActiveAction,
  toggleCourtDurationAction,
  type ActionState,
} from '@/lib/actions/courts';
import type { DurationMinutes } from '@/lib/types';

export function CreateCourtForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createCourtAction, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="text-sm font-medium">New court name</label>
        <input
          id="name"
          name="name"
          required
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900"
      >
        {pending ? 'Adding…' : 'Add court'}
      </button>
      {state?.error && <p className="w-full text-sm text-red-600">{state.error}</p>}
    </form>
  );
}

export function DurationToggle({
  courtId,
  duration,
  enabled,
}: {
  courtId: string;
  duration: DurationMinutes;
  enabled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  // Optimistic: reflect the toggle immediately instead of snapping the
  // controlled checkbox back to its old value during the server round trip.
  // useOptimistic auto-reconciles to `enabled` once revalidation lands.
  const [checked, setChecked] = useOptimistic(enabled);
  const label = duration === 60 ? '1h' : duration === 90 ? '1.5h' : '2h';
  return (
    <label className={`flex items-center gap-1 text-sm ${pending ? 'opacity-50' : ''}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          startTransition(async () => {
            setChecked(next);
            await toggleCourtDurationAction(courtId, duration, next);
          });
        }}
      />
      {label}
    </label>
  );
}

export function CourtActiveToggle({ courtId, isActive }: { courtId: string; isActive: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => setCourtActiveAction(courtId, !isActive))}
      className="text-sm text-zinc-600 hover:underline disabled:opacity-50 dark:text-zinc-400"
    >
      {isActive ? 'Disable' : 'Enable'}
    </button>
  );
}
