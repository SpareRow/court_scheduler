'use client';

import { useTransition } from 'react';
import { setProfileRoleAction, setProfileStatusAction } from '@/lib/actions/admin';
import type { ProfileRole, ProfileStatus } from '@/lib/types';

export function RosterRowActions({
  profileId,
  role,
  status,
}: {
  profileId: string;
  role: ProfileRole;
  status: ProfileStatus;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex gap-2 text-sm">
      {status !== 'disabled' ? (
        <button
          disabled={pending}
          onClick={() => startTransition(() => setProfileStatusAction(profileId, 'disabled'))}
          className="text-red-600 hover:underline disabled:opacity-50"
        >
          Disable
        </button>
      ) : (
        <button
          disabled={pending}
          onClick={() => startTransition(() => setProfileStatusAction(profileId, 'active'))}
          className="text-emerald-600 hover:underline disabled:opacity-50"
        >
          Re-enable
        </button>
      )}
      <button
        disabled={pending}
        onClick={() =>
          startTransition(() => setProfileRoleAction(profileId, role === 'admin' ? 'member' : 'admin'))
        }
        className="text-zinc-600 hover:underline disabled:opacity-50 dark:text-zinc-400"
      >
        {role === 'admin' ? 'Remove admin' : 'Make admin'}
      </button>
    </div>
  );
}
