import { getClubSettings } from '@/lib/club-settings';
import { SettingsForm } from './settings-form';

export default async function AdminSettingsPage() {
  const settings = await getClubSettings();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold">Club settings</h1>
        <p className="text-sm text-zinc-500">
          These take effect immediately — the booking window, operating hours, and per-member cap
          are all enforced from here, no redeploy needed.
        </p>
      </div>
      <SettingsForm settings={settings} />
    </div>
  );
}
