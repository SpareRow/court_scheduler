'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { DirectoryMember } from '@/lib/members';

export function MemberSearch({ members }: { members: DirectoryMember[] }) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => m.full_name.toLowerCase().includes(q));
  }, [members, query]);

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        placeholder="Search members by name…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      {filtered.length === 0 ? (
        <p className="text-sm text-zinc-400">No members match “{query}”.</p>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-900 dark:border-zinc-800">
          {filtered.map((m) => (
            <li key={m.id} className="flex items-center justify-between px-4 py-3">
              <span className="text-sm">{m.full_name}</span>
              <Link
                href={`/book?player=${m.id}`}
                className="text-sm text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Book with
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
