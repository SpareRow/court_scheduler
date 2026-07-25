import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { signOutAction } from '@/lib/actions/auth';

const adminLinks = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/courts', label: 'Courts' },
  { href: '/admin/roster', label: 'Roster' },
  { href: '/admin/programs', label: 'Programs' },
  { href: '/admin/bookings', label: 'Bookings' },
  { href: '/admin/settings', label: 'Settings' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/dashboard" className="text-sm font-semibold">
            Club Courts Admin
          </Link>
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {adminLinks.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-zinc-950 dark:hover:text-zinc-50">
                {link.label}
              </Link>
            ))}
            <Link href="/dashboard" className="hover:text-zinc-950 dark:hover:text-zinc-50">
              Member view
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm text-zinc-500">
            <span>{profile.full_name || profile.email}</span>
            <form action={signOutAction}>
              <button type="submit" className="hover:text-zinc-950 dark:hover:text-zinc-50">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
