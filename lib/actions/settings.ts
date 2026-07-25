'use server';

import { revalidatePath } from 'next/cache';
import { DateTime } from 'luxon';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export type ActionState = { error: string } | { ok: true } | null;

export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();

  const timezone = String(formData.get('timezone') ?? '').trim();
  const bookingWindowDays = Number(formData.get('booking_window_days'));
  const releaseHour = Number(formData.get('release_hour'));
  const openHour = Number(formData.get('open_hour'));
  const closeHour = Number(formData.get('close_hour'));
  const maxActive = Number(formData.get('max_active_bookings_per_member'));

  if (!DateTime.now().setZone(timezone).isValid) {
    return { error: 'Invalid IANA timezone (e.g. America/New_York)' };
  }
  for (const [label, v, lo, hi] of [
    ['Release hour', releaseHour, 0, 23],
    ['Open hour', openHour, 0, 23],
    ['Close hour', closeHour, 0, 23],
  ] as const) {
    if (!Number.isInteger(v) || v < lo || v > hi) return { error: `${label} must be 0–23` };
  }
  if (closeHour <= openHour) return { error: 'Close hour must be after open hour' };
  if (!Number.isInteger(bookingWindowDays) || bookingWindowDays < 1) {
    return { error: 'Booking window must be at least 1 day' };
  }
  if (!Number.isInteger(maxActive) || maxActive < 1) {
    return { error: 'Max active bookings must be at least 1' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('club_settings')
    .update({
      timezone,
      booking_window_days: bookingWindowDays,
      release_hour: releaseHour,
      open_hour: openHour,
      close_hour: closeHour,
      max_active_bookings_per_member: maxActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', true);
  if (error) return { error: error.message };

  revalidatePath('/admin/settings');
  revalidatePath('/book');
  return { ok: true };
}
