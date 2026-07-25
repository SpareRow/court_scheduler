import { requireProfile } from '@/lib/auth';
import { getDirectory } from '@/lib/members';
import { MemberSearch } from './member-search';

export default async function MembersPage() {
  const profile = await requireProfile();
  const members = await getDirectory(profile.id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold">Members</h1>
        <p className="text-sm text-zinc-500">
          Find another member to schedule a game — “Book with” pre-adds them to your booking.
        </p>
      </div>
      <MemberSearch members={members} />
    </div>
  );
}
