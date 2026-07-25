'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { ProfileRole, ProfileStatus } from '@/lib/types';

export async function setProfileStatusAction(profileId: string, status: ProfileStatus) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from('profiles').update({ status }).eq('id', profileId);
  revalidatePath('/admin/roster');
}

export async function setProfileRoleAction(profileId: string, role: ProfileRole) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from('profiles').update({ role }).eq('id', profileId);
  revalidatePath('/admin/roster');
}
