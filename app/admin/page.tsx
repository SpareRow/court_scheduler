import Link from 'next/link';

const sections = [
  { href: '/admin/roster', label: 'Roster', description: 'Invite members, manage roles and status.' },
  { href: '/admin/courts', label: 'Courts', description: 'Manage courts and allowed booking durations.' },
  { href: '/admin/programs', label: 'Programs', description: 'Create lessons/clinics and manage registrants.' },
  { href: '/admin/bookings', label: 'Bookings', description: 'Oversight of all court bookings.' },
  { href: '/admin/settings', label: 'Settings', description: 'Timezone, booking window, operating hours, caps.' },
];

export default function AdminOverviewPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">Admin</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
          >
            <p className="font-medium">{s.label}</p>
            <p className="text-sm text-zinc-500">{s.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
