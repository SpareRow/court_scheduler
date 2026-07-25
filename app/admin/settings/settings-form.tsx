'use client';

import { useActionState } from 'react';
import { updateSettingsAction, type ActionState } from '@/lib/actions/settings';
import type { ClubSettings } from '@/lib/club-settings';

const inputCls = 'rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900';

const COMMON_TZ = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Phoenix',
  'America/Anchorage',
  'Pacific/Honolulu',
];

export function SettingsForm({ settings }: { settings: ClubSettings }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateSettingsAction, null);

  return (
    <form action={action} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="timezone" className="text-sm font-medium">Club timezone</label>
        <input id="timezone" name="timezone" list="tz-list" defaultValue={settings.timezone} className={inputCls} />
        <datalist id="tz-list">
          {COMMON_TZ.map((tz) => (
            <option key={tz} value={tz} />
          ))}
        </datalist>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="booking_window_days" className="text-sm font-medium">Booking window (days)</label>
          <input id="booking_window_days" name="booking_window_days" type="number" min={1} defaultValue={settings.booking_window_days} className={inputCls} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="release_hour" className="text-sm font-medium">Release hour (0–23)</label>
          <input id="release_hour" name="release_hour" type="number" min={0} max={23} defaultValue={settings.release_hour} className={inputCls} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="open_hour" className="text-sm font-medium">Open hour (0–23)</label>
          <input id="open_hour" name="open_hour" type="number" min={0} max={23} defaultValue={settings.open_hour} className={inputCls} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="close_hour" className="text-sm font-medium">Close hour (0–23)</label>
          <input id="close_hour" name="close_hour" type="number" min={0} max={23} defaultValue={settings.close_hour} className={inputCls} />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="max_active_bookings_per_member" className="text-sm font-medium">Max active bookings per member</label>
        <input id="max_active_bookings_per_member" name="max_active_bookings_per_member" type="number" min={1} defaultValue={settings.max_active_bookings_per_member} className={inputCls} />
      </div>

      {state && 'error' in state && <p className="text-sm text-red-600">{state.error}</p>}
      {state && 'ok' in state && <p className="text-sm text-emerald-600">Settings saved.</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900"
      >
        {pending ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  );
}
