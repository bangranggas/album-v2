import Link from "next/link";

import { AlbumActions } from "@/components/AlbumActions";
import { AlbumCover } from "@/components/AlbumCover";
import type { AlbumSummary } from "@/db/albums";
import { albumHref } from "@/lib/albums";
import { formatLinkCount } from "@/lib/link-filters";

export interface AlbumCardProps {
  album: AlbumSummary;
  basePath?: string;
  locked?: boolean;
}

export function AlbumCard({ album, basePath = "/", locked = false }: AlbumCardProps) {
  const href = albumHref(album.id, basePath);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] transition duration-200 hover:border-[var(--border-hairline-strong)]">
      <Link href={href} className="block" aria-label={`Open ${album.name}`}>
        <AlbumCover
          covers={album.covers}
          name={album.name}
          firstDomain={album.firstDomain}
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 text-[17px] font-bold tracking-tight text-[var(--ink-primary)]">
            <Link
              href={href}
              className="line-clamp-2 transition duration-200 hover:text-[var(--color-cta-ghost-text)]"
              title={album.name}
            >
              {album.name}
            </Link>
          </h2>

          <AlbumActions albumId={album.id} name={album.name} locked={locked} />
        </div>

        <p className="mt-auto text-xs font-medium text-[var(--ink-muted)]">
          {formatLinkCount(album.linkCount, album.linkCount, false)}
        </p>
      </div>
    </article>
  );
}
