import { createClient } from '@/lib/supabase/server';

export type DirectoryMember = { id: string; full_name: string };

// Active members only (the member_directory view already filters status='active'
// and exposes names only — no email/phone). Optionally exclude one id (the
// current user, so you can't tag yourself).
export async function getDirectory(excludeId?: string): Promise<DirectoryMember[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('member_directory').select('id, full_name').order('full_name');
  const members = (data ?? []).filter((m): m is DirectoryMember => !!m.id && !!m.full_name);
  return excludeId ? members.filter((m) => m.id !== excludeId) : members;
}
