import Link from "next/link";
import { notFound } from "next/navigation";

import { DashboardTabs } from "@/components/DashboardTabs";
import { LinkFilters } from "@/components/LinkFilters";
import { LinkGrid } from "@/components/LinkGrid";
import { SetupProblem } from "@/components/SetupProblem";
import { countAlbums, getAlbumById, listAlbumIdsByLink, listAlbumOptions } from "@/db/albums";
import { getDb } from "@/db/client";
import { countLinks, listDomains, listLinks, type DomainOption } from "@/db/links";
import type { Link as LinkRow } from "@/db/schema";
import {
  formatLinkCount,
  hasActiveFilters,
  resolveLinkFilters,
  withoutAlbumFilter,
  type LinkFilters as FilterValues,
} from "@/lib/link-filters";
import { logEvent } from "@/lib/logger";

export const dynamic = "force-dynamic";

const PAGE_LIMIT = 100;
const BASE_PATH = "/";

interface AlbumPageData {
  name: string;
  links: LinkRow[];
  hasMore: boolean;
  domains: DomainOption[];
  total: number;
  allLinksCount: number;
  albumsCount: number;
  albums: { id: string; name: string }[];
  memberships: Map<string, string[]>;
}

async function loadAlbum(
  id: string,
  filters: FilterValues,
): Promise<
  | { kind: "found"; data: AlbumPageData }
  | { kind: "missing" }
  | { kind: "problem"; message: string }
> {
  try {
    const db = getDb();
    const album = await getAlbumById(db, id);

    if (album === undefined || album.scope !== "visible") {
      return { kind: "missing" };
    }

    const [rows, domains, total, allLinksCount, albumsCount, albums] = await Promise.all([
      listLinks(db, {
        limit: PAGE_LIMIT + 1,
        offset: (filters.page - 1) * PAGE_LIMIT,
        albumId: id,
        domains: filters.domains,
        query: filters.query,
        favorite: filters.favorite,
        sort: filters.sort,
        order: filters.order,
        scope: "visible",
      }),
      listDomains(db, { scope: "visible", albumId: id }),
      countLinks(db, { scope: "visible", albumId: id }),
      countLinks(db, { scope: "visible" }),
      countAlbums(db, "visible"),
      listAlbumOptions(db, "visible"),
    ]);

    const links = rows.slice(0, PAGE_LIMIT);
    const hasMore = rows.length > PAGE_LIMIT;

    const memberships = await listAlbumIdsByLink(
      db,
      links.map((link) => link.id),
      "visible",
    );

    return {
      kind: "found",
      data: {
        name: album.name,
        links,
        hasMore,
        domains,
        total,
        allLinksCount,
        albumsCount,
        albums,
        memberships,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logEvent("dashboard_album_load_failed", { album_id: id, message }, "error");

    return {
      kind: "problem",
      message: "This album could not read from the database.",
    };
  }
}

export default async function AlbumPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const filters = withoutAlbumFilter(resolveLinkFilters(await searchParams));
  const filtering = hasActiveFilters(filters);
  const result = await loadAlbum(id, filters);

  if (result.kind === "missing") notFound();

  return (
    <main className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="mb-1.5 flex items-center gap-2">
            <Link
              href="/?tab=albums"
              className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-strong)] transition duration-200 hover:border-[var(--border-hairline-strong)]"
            >
              ← All Albums
            </Link>
            <span className="inline-flex items-center rounded-full bg-[var(--surface-ghost-cta)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-cta-ghost-text)]">
              Album
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-[30px]">
            {result.kind === "found" ? result.data.name : "Album"}
          </h1>
          <p className="font-editorial mt-1.5 text-base leading-relaxed text-[var(--ink-body)]">
            Every link here also stays on the Links tab.
          </p>
        </div>

        {result.kind === "found" && result.data.total > 0 ? (
          <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--ink-body)]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#0075de]"
            />
            {formatLinkCount(result.data.links.length, result.data.total, filtering)}
          </p>
        ) : null}
      </header>

      <DashboardTabs
        active="albums"
        basePath={BASE_PATH}
        linksCount={result.kind === "found" ? result.data.allLinksCount : undefined}
        albumsCount={result.kind === "found" ? result.data.albumsCount : undefined}
      />

      {result.kind === "problem" ? (
        <SetupProblem message={result.message} />
      ) : (
        <>
          <LinkFilters
            domains={result.data.domains}
            filters={filters}
          />

          {result.data.total === 0 && !filtering ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
              <h2 className="text-base font-bold text-[var(--ink-primary)]">
                Nothing in this album yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
                Open the Links tab and use the folder button on any card to file it
                here.
              </p>
              <Link
                href={BASE_PATH}
                className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#0075de] px-3.5 py-2 text-xs font-medium text-white transition duration-200 hover:bg-[#0063bd]"
              >
                Go to Links
              </Link>
            </div>
          ) : (
            <LinkGrid
              links={result.data.links}
              hasMore={result.data.hasMore}
              filters={filters}
              basePath={BASE_PATH}
              albums={result.data.albums}
              memberships={result.data.memberships}
              removeFromAlbumId={id}
            />
          )}
        </>
      )}
    </main>
  );
}
