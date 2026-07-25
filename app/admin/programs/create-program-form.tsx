'use client';

import { useActionState } from 'react';
import { createProgramAction, type ActionState } from '@/lib/actions/programs';

const inputCls =
  'rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900';

export function CreateProgramForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createProgramAction, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium">Title</label>
        <input id="title" name="title" required className={inputCls} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium">Description</label>
        <textarea id="description" name="description" rows={3} className={inputCls} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="instructor_name" className="text-sm font-medium">Instructor</label>
          <input id="instructor_name" name="instructor_name" className={inputCls} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="capacity" className="text-sm font-medium">Capacity</label>
          <input id="capacity" name="capacity" type="number" min={1} required className={inputCls} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="date" className="text-sm font-medium">Date</label>
          <input id="date" name="date" type="date" required className={inputCls} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="start_time" className="text-sm font-medium">Start</label>
          <input id="start_time" name="start_time" type="time" required className={inputCls} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="end_time" className="text-sm font-medium">End</label>
          <input id="end_time" name="end_time" type="time" required className={inputCls} />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="price" className="text-sm font-medium">Price (USD, optional)</label>
        <input id="price" name="price" type="number" min={0} step="0.01" className={inputCls} />
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900"
      >
        {pending ? 'Creating…' : 'Create program'}
      </button>
    </form>
  );
}
