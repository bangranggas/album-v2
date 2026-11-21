import Link from "next/link";

import { AlbumCard } from "@/components/AlbumCard";
import type { AlbumSummary } from "@/db/albums";
import { buildAlbumsHref } from "@/lib/link-filters";

export interface AlbumGridProps {
  albums: readonly AlbumSummary[];
  basePath?: string;
  locked?: boolean;
  query?: string;
}

export function AlbumGrid({
  albums,
  basePath = "/",
  locked = false,
  query = "",
}: AlbumGridProps) {
  if (albums.length === 0) {
    return query === "" ? (
      <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          No albums yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
          Create one with the button above, then add links to it from any card on
          the Links tab.
        </p>
      </div>
    ) : (
      <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
        <h2 className="text-base font-bold text-[var(--ink-primary)]">
          No album matches “{query}”
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
          Try a shorter search, or clear it to see every album.
        </p>
        <Link
          href={buildAlbumsHref("", basePath)}
          className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#0075de] px-3.5 py-2 text-xs font-medium text-white transition duration-200 hover:bg-[#0063bd]"
        >
          Clear search
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {albums.map((album) => (
        <li key={album.id}>
          <AlbumCard album={album} basePath={basePath} locked={locked} />
        </li>
      ))}
    </ul>
  );
}
