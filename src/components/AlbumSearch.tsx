"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { buildAlbumsHref } from "@/lib/link-filters";

const DEBOUNCE_MS = 250;

const FIELD =
  "w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] py-2 pl-9 pr-3 text-sm text-[var(--ink-primary)] outline-none transition duration-200 placeholder:text-[var(--ink-placeholder)] focus:border-[#0075de]";

export interface AlbumSearchProps {
  query: string;
}

/**
 * The album-name search box.
 */
export function AlbumSearch({ query }: AlbumSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [text, setText] = useState(query);
  const [seenQuery, setSeenQuery] = useState(query);

  if (query !== seenQuery) {
    setSeenQuery(query);

    if (text.trim() !== query) {
      setText(query);
    }
  }

  const navigate = useCallback(
    (next: string) => {
      router.replace(buildAlbumsHref(next, pathname), { scroll: false });
    },
    [pathname, router],
  );

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === query) return;

    const timer = setTimeout(() => navigate(trimmed), DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [navigate, query, text]);

  return (
    <div className="mb-5 flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:max-w-md">
        <label
          htmlFor="album-search"
          className="text-xs font-semibold text-[var(--ink-body)]"
        >
          Search albums
        </label>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            navigate(text.trim());
          }}
          className="relative"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
          <input
            id="album-search"
            type="search"
            value={text}
            placeholder="Album name…"
            onChange={(event) => setText(event.target.value)}
            className={FIELD}
          />
        </form>
      </div>

      {query === "" ? null : (
        <button
          type="button"
          onClick={() => navigate("")}
          className="self-start rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] sm:self-end"
        >
          Clear search
        </button>
      )}
    </div>
  );
}
