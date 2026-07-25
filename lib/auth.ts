import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { ProfileRole, ProfileStatus } from '@/lib/types';

export type CurrentProfile = {
  id: string;
  full_name: string;
  email: string;
  role: ProfileRole;
  status: ProfileStatus;
};

// Defense in depth: proxy.ts already gates routes, but every server
// entry point re-verifies auth/role itself (see Next.js Data Security guide —
// proxy matchers can silently stop covering a route after a refactor).
export async function requireProfile(): Promise<CurrentProfile> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, status')
    .eq('id', user.id)
    .single();

  if (!profile) {
    redirect('/login');
  }

  return profile as CurrentProfile;
}

export async function requireAdmin(): Promise<CurrentProfile> {
  const profile = await requireProfile();
  if (profile.role !== 'admin') {
    redirect('/dashboard');
  }
  return profile;
}
