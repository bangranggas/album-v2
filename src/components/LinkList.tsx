"use client";

import type { MouseEvent } from "react";

import { AlbumMembershipLabel } from "@/components/AlbumMembershipLabel";
import { LinkActions } from "@/components/LinkActions";
import { LinkSummary } from "@/components/LinkSummary";
import { useSelection } from "@/components/SelectionProvider";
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

function hitInteractive(event: MouseEvent): boolean {
  const target = event.target as HTMLElement | null;

  return target?.closest("button, a, input, label") !== null;
}

function openUrl(url: string): void {
  window.open(url, "_blank", "noopener,noreferrer");
}

export interface LinkListProps {
  links: readonly Link[];
  locked?: boolean;
  albums?: readonly AlbumOption[];
  memberships?: ReadonlyMap<string, readonly string[]>;
  removeFromAlbumId?: string;
  basePath?: string;
}

export function LinkList({
  links,
  locked = false,
  albums,
  memberships,
  removeFromAlbumId,
  basePath = "/",
}: LinkListProps) {
  const selection = useSelection();

  const cell = "py-3 align-middle text-xs text-[var(--ink-body)]";
  const hiddenCell = `${cell} hidden md:table-cell`;

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
      <table className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr className="bg-[var(--surface-subtle)] text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {selection === null ? null : (
              <th scope="col" className="w-10 py-3 pl-3" aria-label="Select" />
            )}
            <th scope="col" className="py-3 pl-4 pr-3">
              Title
            </th>
            <th scope="col" className="hidden w-36 py-3 pr-4 md:table-cell">
              Domain
            </th>
            <th scope="col" className="hidden w-44 py-3 pr-4 md:table-cell">
              Albums
            </th>
            <th scope="col" className="hidden w-24 py-3 pr-4 md:table-cell">
              Created
            </th>
            <th scope="col" className="hidden w-24 py-3 pr-4 md:table-cell">
              Updated
            </th>
            <th scope="col" className="w-48 py-3 pr-3 text-right md:w-56">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {links.map((link) => {
            const host = link.domain === "" ? hostOf(link.url) : link.domain;
            const memberAlbumIds = memberships?.get(link.id) ?? [];

            return (
              <tr
                key={link.id}
                tabIndex={0}
                onClick={(event) => {
                  if (!hitInteractive(event)) openUrl(link.url);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.target === event.currentTarget) {
                    openUrl(link.url);
                  }
                }}
                title={`Open ${link.title}`}
                className="cursor-pointer border-t border-[var(--border-hairline)] transition duration-200 hover:bg-[var(--surface-hover)] focus-visible:bg-[var(--surface-hover)] focus-visible:outline-none"
              >
                {selection === null ? null : (
                  <td className="py-3 pl-3 align-middle">
                    <input
                      type="checkbox"
                      checked={selection.isSelected(link.id)}
                      onChange={() => selection.toggle(link.id)}
                      aria-label={`Select ${link.title}`}
                      className="h-4 w-4 cursor-pointer accent-[#0075de]"
                    />
                  </td>
                )}

                <td className="py-3 pl-4 pr-3 align-middle">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block line-clamp-2 text-sm font-semibold text-[var(--ink-primary)] underline-offset-2 transition duration-200 hover:text-[var(--color-cta-ghost-text)] hover:underline"
                  >
                    {link.title}
                  </a>

                  <LinkSummary summary={link.summary} />

                  <div className="mt-1.5 flex flex-col gap-1 text-xs text-[var(--ink-muted)] md:hidden">
                    <span className="truncate" title={host}>
                      {host}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span className="whitespace-nowrap">
                        Created{" "}
                        <time dateTime={new Date(link.createdAt).toISOString()}>
                          {formatRelativeTime(link.createdAt)}
                        </time>
                      </span>
                      {link.updatedAt > link.createdAt ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">
                            Updated{" "}
                            <time dateTime={new Date(link.updatedAt).toISOString()}>
                              {formatRelativeTime(link.updatedAt)}
                            </time>
                          </span>
                        </>
                      ) : null}
                      {albums === undefined || memberAlbumIds.length === 0 ? null : (
                        <AlbumMembershipLabel
                          albumIds={memberAlbumIds}
                          albums={albums}
                          basePath={basePath}
                        />
                      )}
                    </span>
                  </div>
                </td>

                <td className={`${hiddenCell} px-4`}>
                  <span
                    className="inline-block max-w-full truncate rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-body)]"
                    title={host}
                  >
                    {host}
                  </span>
                </td>

                <td className={`${hiddenCell} pr-4`}>
                  {albums === undefined ? (
                    <span className="text-[var(--ink-muted)]">—</span>
                  ) : (
                    <AlbumMembershipLabel
                      albumIds={memberAlbumIds}
                      albums={albums}
                      basePath={basePath}
                    />
                  )}
                </td>

                <td className={`${hiddenCell} pr-4`}>
                  <time dateTime={new Date(link.createdAt).toISOString()}>
                    {formatRelativeTime(link.createdAt)}
                  </time>
                </td>

                <td className={`${hiddenCell} pr-4`}>
                  {link.updatedAt > link.createdAt ? (
                    <time dateTime={new Date(link.updatedAt).toISOString()}>
                      {formatRelativeTime(link.updatedAt)}
                    </time>
                  ) : (
                    <span className="text-[var(--ink-muted)]">—</span>
                  )}
                </td>

                <td className="py-2.5 pr-3 align-middle text-right md:py-3">
                  <div className="inline-flex justify-end">
                    <LinkActions
                      link={link}
                      locked={locked}
                      albums={albums}
                      memberAlbumIds={memberAlbumIds}
                      removeFromAlbumId={removeFromAlbumId}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
