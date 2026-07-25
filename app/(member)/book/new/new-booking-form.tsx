'use client';

import { useActionState } from 'react';
import { createBookingAction, type ActionState } from '@/lib/actions/bookings';
import type { DirectoryMember } from '@/lib/members';
import { PlayerTagger } from './player-tagger';

export function NewBookingForm({
  courtId,
  courtName,
  date,
  time,
  displayTime,
  availableDurations,
  members,
  initialSelectedIds,
}: {
  courtId: string;
  courtName: string;
  date: string;
  time: string;
  displayTime: string;
  availableDurations: number[];
  members: DirectoryMember[];
  initialSelectedIds: string[];
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createBookingAction, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="court_id" value={courtId} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />

      <div>
        <p className="text-sm text-zinc-500">Court</p>
        <p className="font-medium">{courtName}</p>
      </div>
      <div>
        <p className="text-sm text-zinc-500">Start time</p>
        <p className="font-medium">{displayTime}</p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm text-zinc-500">Duration</legend>
        {availableDurations.length === 0 && (
          <p className="text-sm text-red-600">No duration fits without overlapping another booking.</p>
        )}
        {availableDurations.map((mins, i) => (
          <label key={mins} className="flex items-center gap-2 text-sm">
            <input type="radio" name="duration_minutes" value={mins} defaultChecked={i === 0} required />
            {mins === 60 ? '1 hour' : mins === 90 ? '1.5 hours' : '2 hours'}
          </label>
        ))}
      </fieldset>

      <PlayerTagger members={members} initialSelectedIds={initialSelectedIds} />

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending || availableDurations.length === 0}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900"
      >
        {pending ? 'Booking…' : 'Confirm booking'}
      </button>
    </form>
  );
}
