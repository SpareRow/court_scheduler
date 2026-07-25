import { redirect } from 'next/navigation';
import { requireProfile } from '@/lib/auth';
import { Nav } from '@/components/nav';

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();

  if (profile.status === 'invited') {
    redirect('/accept-invite');
  }

  return (
    <div className="flex flex-1 flex-col">
      <Nav profile={profile} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
