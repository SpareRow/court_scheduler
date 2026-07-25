import { createClient } from '@/lib/supabase/server';

export type ClubSettings = {
  timezone: string;
  booking_window_days: number;
  release_hour: number;
  open_hour: number;
  close_hour: number;
  max_active_bookings_per_member: number;
};

const FALLBACK: ClubSettings = {
  timezone: 'America/New_York',
  booking_window_days: 7,
  release_hour: 22,
  open_hour: 6,
  close_hour: 22,
  max_active_bookings_per_member: 3,
};

export async function getClubSettings(): Promise<ClubSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('club_settings')
    .select('timezone, booking_window_days, release_hour, open_hour, close_hour, max_active_bookings_per_member')
    .single();

  return data ?? FALLBACK;
}
