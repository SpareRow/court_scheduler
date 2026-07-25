import Link from 'next/link';
import { signOutAction } from '@/lib/actions/auth';
import type { CurrentProfile } from '@/lib/auth';

const memberLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/book', label: 'Book a court' },
  { href: '/my-bookings', label: 'My bookings' },
  { href: '/members', label: 'Members' },
  { href: '/programs', label: 'Programs' },
  { href: '/my-programs', label: 'My programs' },
];

export function Nav({ profile }: { profile: CurrentProfile }) {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/dashboard" className="text-sm font-semibold">
          Club Courts
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          {memberLinks.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-zinc-950 dark:hover:text-zinc-50">
              {link.label}
            </Link>
          ))}
          {profile.role === 'admin' && (
            <Link href="/admin" className="hover:text-zinc-950 dark:hover:text-zinc-50">
              Admin
            </Link>
          )}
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
  );
}
