import Link from "next/link";

import { LinkCard } from "@/components/LinkCard";
import { LinkList } from "@/components/LinkList";
import { LinkPagination } from "@/components/LinkPagination";
import { NoMatches } from "@/components/NoMatches";
import { SelectAllToggle } from "@/components/SelectAllToggle";
import { SelectionBar } from "@/components/SelectionBar";
import { SelectionProvider } from "@/components/SelectionProvider";
import type { AlbumOption } from "@/db/albums";
import type { Link as LinkRow } from "@/db/schema";
import { buildLinksHref, type LinkFilters } from "@/lib/link-filters";

export interface LinkGridProps {
  links: readonly LinkRow[];
  filters: LinkFilters;
  hasMore?: boolean;
  basePath?: string;
  locked?: boolean;
  albums?: readonly AlbumOption[];
  memberships?: ReadonlyMap<string, readonly string[]>;
  removeFromAlbumId?: string;
  selectable?: boolean;
}

export function LinkGrid({
  links,
  filters,
  hasMore = false,
  basePath = "/",
  locked = false,
  albums,
  memberships,
  removeFromAlbumId,
  selectable = false,
}: LinkGridProps) {
  if (links.length === 0) {
    if (filters.page > 1) {
      return (
        <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">
            No links on page {filters.page}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
            You have gone past the last page of results.
          </p>
          <Link
            href={buildLinksHref({ ...filters, page: 1 }, basePath)}
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#0075de] px-3.5 py-2 text-xs font-medium text-white transition duration-200 hover:bg-[#0063bd]"
          >
            Back to page 1
          </Link>
        </div>
      );
    }

    return <NoMatches filters={filters} albums={albums} basePath={basePath} />;
  }

  const visibleIds = links.map((link) => link.id);
  const pagination = (
    <LinkPagination filters={filters} hasMore={hasMore} basePath={basePath} />
  );

  const body =
    filters.view === "list" ? (
      <>
        <LinkList
          links={links}
          locked={locked}
          albums={albums}
          memberships={memberships}
          removeFromAlbumId={removeFromAlbumId}
          basePath={basePath}
        />
        {pagination}
      </>
    ) : (
      <>
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((link) => (
            <li key={link.id}>
              <LinkCard
                link={link}
                locked={locked}
                albums={albums}
                memberAlbumIds={memberships?.get(link.id) ?? []}
                removeFromAlbumId={removeFromAlbumId}
                basePath={basePath}
              />
            </li>
          ))}
        </ul>
        {pagination}
      </>
    );

  if (!selectable) return body;

  return (
    <SelectionProvider>
      <SelectAllToggle visibleIds={visibleIds} />
      <div className="pb-24">{body}</div>
      <SelectionBar
        albums={albums ?? []}
        visibleIds={visibleIds}
        locked={locked}
      />
    </SelectionProvider>
  );
}
