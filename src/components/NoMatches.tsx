import Link from "next/link";

import type { AlbumOption } from "@/db/albums";
import {
  buildLinksHref,
  clearLinkFilters,
  type LinkFilters,
} from "@/lib/link-filters";

function joinParts(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";

  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

function joinValues(values: readonly string[]): string {
  if (values.length <= 1) return values[0] ?? "";

  return `${values.slice(0, -1).join(", ")} and ${values[values.length - 1]}`;
}

function albumNames(
  ids: readonly string[],
  albums: readonly AlbumOption[] | undefined,
): string[] {
  return ids.map(
    (id) => albums?.find((album) => album.id === id)?.name ?? id,
  );
}

export function NoMatches({
  filters,
  albums,
  basePath = "/",
}: {
  filters: LinkFilters;
  albums?: readonly AlbumOption[];
  basePath?: string;
}) {
  const domainIncludes = filters.domains.include;
  const domainExcludes = filters.domains.exclude;
  const albumIncludes = filters.albumNone
    ? []
    : albumNames(filters.albums.include, albums);
  const albumExcludes = filters.albumNone
    ? []
    : albumNames(filters.albums.exclude, albums);

  const described = joinParts(
    [
      filters.query === "" ? null : `the search “${filters.query}”`,
      domainIncludes.length === 0
        ? null
        : `${domainIncludes.length === 1 ? "the domain" : "the domains"} ${joinValues(domainIncludes)}`,
      domainExcludes.length === 0
        ? null
        : `excluding ${domainExcludes.length === 1 ? "the domain" : "the domains"} ${joinValues(domainExcludes)}`,
      filters.albumNone ? "links not in any album" : null,
      albumIncludes.length === 0
        ? null
        : `${albumIncludes.length === 1 ? "the album" : "the albums"} ${joinValues(albumIncludes)}`,
      albumExcludes.length === 0
        ? null
        : `excluding ${albumExcludes.length === 1 ? "the album" : "the albums"} ${joinValues(albumExcludes)}`,
      filters.favorite ? "favorites only" : null,
    ].filter((part): part is string => part !== null),
  );

  return (
    <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
      <h2 className="text-base font-bold text-[var(--ink-primary)]">
        No links match your filters
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
        Nothing matched {described}. Try a different search term, domain, or album,
        or turn off the favorites filter.
      </p>
      <Link
        href={buildLinksHref(clearLinkFilters(filters), basePath)}
        className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#0075de] px-3.5 py-2 text-xs font-medium text-white transition duration-200 hover:bg-[#0063bd]"
      >
        Clear filters
      </Link>
    </div>
  );
}
