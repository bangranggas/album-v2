import Link from "next/link";

import type { AlbumOption } from "@/db/albums";
import { albumHref, membershipPreview } from "@/lib/albums";

export interface AlbumMembershipLabelProps {
  albumIds: readonly string[];
  albums: readonly AlbumOption[];
  basePath?: string;
}

export function AlbumMembershipLabel({
  albumIds,
  albums,
  basePath = "/",
}: AlbumMembershipLabelProps) {
  const { shown, hidden } = membershipPreview(albumIds, albums);

  if (shown.length === 0) return null;

  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[11px] leading-4 text-[var(--ink-muted)]">
      <span>In </span>
      {shown.map((album, index) => (
        <span key={album.id} className="inline-flex items-center">
          {index === 0 ? null : <span className="sr-only">, </span>}
          <Link
            href={albumHref(album.id, basePath)}
            className="inline-flex items-center rounded-full bg-[var(--surface-ghost-cta)] px-2.5 py-0.5 font-medium text-[var(--color-cta-ghost-text)] transition duration-200 hover:bg-[var(--surface-ghost-cta-hover)]"
          >
            {album.name}
          </Link>
        </span>
      ))}
      {hidden.length === 0 ? null : (
        <span
          className="inline-flex items-center rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-medium text-[var(--ink-body)]"
          title={hidden.map((album) => album.name).join(", ")}
        >
          {/* One text child: React's streaming renderer would otherwise split
              `+{n}` into `+<!-- -->1`, which breaks both the text and its copy. */}
          {`+${hidden.length}`}
          <span className="sr-only"> more albums</span>
        </span>
      )}
    </p>
  );
}
