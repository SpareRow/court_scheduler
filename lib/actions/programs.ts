'use server';

import { DateTime } from 'luxon';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth';
import { getClubSettings } from '@/lib/club-settings';
import type { PaymentStatus } from '@/lib/types';

export type ActionState = { error: string } | null;

// --- Member actions --------------------------------------------------------

export async function registerForProgramAction(programId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('register_for_program', { p_program_id: programId });
  if (error) throw new Error(error.message);
  revalidatePath(`/programs/${programId}`);
  revalidatePath('/programs');
  revalidatePath('/my-programs');
}

export async function cancelRegistrationAction(registrationId: string, programId?: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('cancel_registration', { p_registration_id: registrationId });
  if (error) throw new Error(error.message);
  if (programId) revalidatePath(`/programs/${programId}`);
  revalidatePath('/programs');
  revalidatePath('/my-programs');
  revalidatePath('/admin/programs');
}

// --- Admin actions ---------------------------------------------------------

export async function createProgramAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const settings = await getClubSettings();

  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim() || null;
  const instructor = String(formData.get('instructor_name') ?? '').trim() || null;
  const date = String(formData.get('date') ?? '');
  const startTime = String(formData.get('start_time') ?? '');
  const endTime = String(formData.get('end_time') ?? '');
  const capacity = Number(formData.get('capacity'));
  const priceDollars = formData.get('price') ? Number(formData.get('price')) : null;

  if (!title || !date || !startTime || !endTime || !capacity) {
    return { error: 'Title, date, start/end time, and capacity are required' };
  }
  if (!Number.isInteger(capacity) || capacity < 1) {
    return { error: 'Capacity must be a positive whole number' };
  }

  const startAt = DateTime.fromISO(`${date}T${startTime}`, { zone: settings.timezone });
  const endAt = DateTime.fromISO(`${date}T${endTime}`, { zone: settings.timezone });
  if (!startAt.isValid || !endAt.isValid || endAt <= startAt) {
    return { error: 'End time must be after start time' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('programs').insert({
    title,
    description,
    instructor_name: instructor,
    start_at: startAt.toISO()!,
    end_at: endAt.toISO()!,
    capacity,
    price_cents: priceDollars != null && !Number.isNaN(priceDollars) ? Math.round(priceDollars * 100) : null,
    status: 'published',
  });
  if (error) return { error: error.message };

  revalidatePath('/admin/programs');
  revalidatePath('/programs');
  redirect('/admin/programs');
}

export async function setProgramStatusAction(programId: string, status: 'published' | 'cancelled') {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from('programs').update({ status }).eq('id', programId);
  revalidatePath('/admin/programs');
  revalidatePath(`/admin/programs/${programId}`);
  revalidatePath('/programs');
}

export async function setPaymentStatusAction(registrationId: string, programId: string, status: PaymentStatus) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('set_registration_payment_status', {
    p_registration_id: registrationId,
    p_status: status,
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/programs/${programId}`);
}
