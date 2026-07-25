'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { DurationMinutes } from '@/lib/types';

export type ActionState = { error: string } | null;

export async function createCourtAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { error: 'Court name is required' };

  const supabase = await createClient();
  // New courts allow the two standard durations by default; 90-min is opt-in.
  const { data: maxSort } = await supabase
    .from('courts')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: court, error } = await supabase
    .from('courts')
    .insert({ name, sort_order: (maxSort?.sort_order ?? 0) + 1 })
    .select('id')
    .single();
  if (error) return { error: error.message };

  await supabase.from('court_durations').insert([
    { court_id: court.id, duration_minutes: 60 },
    { court_id: court.id, duration_minutes: 120 },
  ]);

  revalidatePath('/admin/courts');
  revalidatePath('/book');
  return null;
}

export async function setCourtActiveAction(courtId: string, isActive: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from('courts').update({ is_active: isActive }).eq('id', courtId);
  revalidatePath('/admin/courts');
  revalidatePath('/book');
}

export async function toggleCourtDurationAction(
  courtId: string,
  duration: DurationMinutes,
  enabled: boolean
) {
  await requireAdmin();
  const supabase = await createClient();
  if (enabled) {
    await supabase
      .from('court_durations')
      .upsert({ court_id: courtId, duration_minutes: duration }, { onConflict: 'court_id,duration_minutes' });
  } else {
    await supabase
      .from('court_durations')
      .delete()
      .eq('court_id', courtId)
      .eq('duration_minutes', duration);
  }
  revalidatePath('/admin/courts');
  revalidatePath('/book');
}
