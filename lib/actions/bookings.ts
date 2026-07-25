'use server';

import { DateTime } from 'luxon';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getClubSettings } from '@/lib/club-settings';

export type ActionState = { error: string } | null;

export async function createBookingAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const courtId = String(formData.get('court_id') ?? '');
  const date = String(formData.get('date') ?? ''); // YYYY-MM-DD
  const time = String(formData.get('time') ?? ''); // HH:mm
  const durationMinutes = Number(formData.get('duration_minutes'));
  // Players tagged in the booking form arrive as repeated `player_id` fields.
  // The RPC dedups, drops the organizer, and no-ops unknown ids.
  const taggedProfileIds = formData
    .getAll('player_id')
    .map((v) => String(v))
    .filter(Boolean);

  if (!courtId || !date || !time || !durationMinutes) {
    return { error: 'Missing required fields' };
  }

  const settings = await getClubSettings();
  const startAt = DateTime.fromISO(`${date}T${time}`, { zone: settings.timezone });
  if (!startAt.isValid) {
    return { error: 'Invalid date/time' };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('create_booking', {
    p_court_id: courtId,
    p_start_at: startAt.toISO()!,
    p_duration_minutes: durationMinutes,
    p_tagged_profile_ids: taggedProfileIds,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/book');
  revalidatePath('/my-bookings');
  redirect(`/my-bookings?booked=1`);
}

export async function cancelBookingAction(bookingId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('cancel_booking', { p_booking_id: bookingId });
  if (error) {
    throw new Error(error.message);
  }
  revalidatePath('/book');
  revalidatePath('/my-bookings');
  revalidatePath('/admin/bookings');
}
