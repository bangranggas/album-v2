import { AlbumMembershipLabel } from "@/components/AlbumMembershipLabel";
import { LinkActions } from "@/components/LinkActions";
import { LinkCover } from "@/components/LinkCover";
import { LinkSummary } from "@/components/LinkSummary";
import type { AlbumOption } from "@/db/albums";
import type { Link } from "@/db/schema";
import { formatRelativeTime } from "@/lib/time";

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export interface LinkCardProps {
  link: Link;
  locked?: boolean;
  albums?: readonly AlbumOption[];
  memberAlbumIds?: readonly string[];
  removeFromAlbumId?: string;
  basePath?: string;
}

export function LinkCard({
  link,
  locked = false,
  albums,
  memberAlbumIds,
  removeFromAlbumId,
  basePath = "/",
}: LinkCardProps) {
  const host = link.domain === "" ? hostOf(link.url) : link.domain;
  const wasUpdated = link.updatedAt > link.createdAt;
  const hasSummary = link.summary !== null && link.summary.trim() !== "";

  return (
    <article className="group flex h-full flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] transition duration-200 hover:border-[var(--border-hairline-strong)]">
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-t-[11px] border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
        <LinkCover
          linkId={link.id}
          title={link.title}
          thumbnail={link.thumbnail}
          host={host}
          locked={locked}
        />

        {link.isFavorite ? (
          <span
            title="Favorite"
            className="absolute right-2.5 top-2.5 inline-flex h-[26px] w-[26px] items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[#ffb110]"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="currentColor"
            >
              <path d="M12 3.5l2.6 5.27 5.82.85-4.21 4.1.99 5.78L12 16.77l-5.2 2.73.99-5.78-4.21-4.1 5.82-.85L12 3.5z" />
            </svg>
            <span className="sr-only">Favorite</span>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className="max-w-full truncate rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-body)]"
              title={link.url}
            >
              {host}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)]">
            <span className="whitespace-nowrap">
              Created{" "}
              <time
                dateTime={new Date(link.createdAt).toISOString()}
                className="text-[var(--ink-body)]"
              >
                {formatRelativeTime(link.createdAt)}
              </time>
            </span>
            {wasUpdated ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">
                  Updated{" "}
                  <time
                    dateTime={new Date(link.updatedAt).toISOString()}
                    className="font-medium text-[var(--ink-strong)]"
                  >
                    {formatRelativeTime(link.updatedAt)}
                  </time>
                </span>
              </>
            ) : null}
          </div>
        </div>

        <h2
          className="line-clamp-2 text-base font-bold leading-[1.35] tracking-[-0.011em] text-[var(--ink-primary)]"
          title={link.title}
        >
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="transition duration-200 hover:text-[var(--color-cta-ghost-text)]"
          >
            {link.title}
          </a>
        </h2>

        {hasSummary ? (
          <LinkSummary summary={link.summary} />
        ) : (
          <p className="line-clamp-2 text-sm leading-[1.43] text-[var(--ink-muted)]">
            No summary yet — saved from {host}.
          </p>
        )}

        {albums === undefined ? null : (
          <div className="mt-auto pt-0.5">
            <AlbumMembershipLabel
              albumIds={memberAlbumIds ?? []}
              albums={albums}
              basePath={basePath}
            />
          </div>
        )}

        <div className="mt-auto border-t border-[var(--border-hairline)] pt-2.5">
          <LinkActions
            link={link}
            locked={locked}
            albums={albums}
            memberAlbumIds={memberAlbumIds}
            removeFromAlbumId={removeFromAlbumId}
            showOpenButton
          />
        </div>
      </div>
    </article>
  );
}
