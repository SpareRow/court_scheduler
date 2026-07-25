'use client';

import { useMemo, useState } from 'react';
import type { DirectoryMember } from '@/lib/members';

// Searchable multi-select. Selected players are emitted as repeated hidden
// `player_id` inputs so they submit with the surrounding <form>.
export function PlayerTagger({
  members,
  initialSelectedIds = [],
}: {
  members: DirectoryMember[];
  initialSelectedIds?: string[];
}) {
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialSelectedIds.filter((id) => byId.has(id))
  );
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return members
      .filter((m) => !selectedIds.includes(m.id) && m.full_name.toLowerCase().includes(q))
      .slice(0, 6);
  }, [members, query, selectedIds]);

  function add(id: string) {
    setSelectedIds((prev) => [...prev, id]);
    setQuery('');
  }
  function remove(id: string) {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm text-zinc-500">Playing with (optional)</span>

      {selectedIds.map((id) => (
        <input key={id} type="hidden" name="player_id" value={id} />
      ))}

      {selectedIds.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selectedIds.map((id) => (
            <li
              key={id}
              className="flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-sm dark:bg-zinc-800"
            >
              {byId.get(id)?.full_name ?? 'Unknown'}
              <button
                type="button"
                onClick={() => remove(id)}
                aria-label={`Remove ${byId.get(id)?.full_name ?? 'player'}`}
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search members to add…"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        {matches.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-zinc-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
            {matches.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => add(m.id)}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {m.full_name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
