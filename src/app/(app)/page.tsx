import { AddLinkForm } from "@/components/AddLinkForm";
import { AlbumCreateForm } from "@/components/AlbumCreateForm";
import { AlbumGrid } from "@/components/AlbumGrid";
import { AlbumSearch } from "@/components/AlbumSearch";
import { CharacterMarks } from "@/components/CharacterMarks";
import { DashboardTabs } from "@/components/DashboardTabs";
import { EmptyState } from "@/components/EmptyState";
import { LinkFilters } from "@/components/LinkFilters";
import { LinkGrid } from "@/components/LinkGrid";
import { SetupProblem } from "@/components/SetupProblem";
import { countAlbums, listAlbumIdsByLink, listAlbumOptions, listAlbums, type AlbumOption, type AlbumSummary } from "@/db/albums";
import { getDb } from "@/db/client";
import { countLinks, listDomains, listLinks, type DomainOption } from "@/db/links";
import type { Link } from "@/db/schema";
import { formatAlbumCount } from "@/lib/albums";
import {
  formatLinkCount,
  hasActiveFilters,
  resolveAlbumQuery,
  resolveLinkFilters,
  resolveTab,
  type DashboardTab,
  type LinkFilters as FilterValues,
} from "@/lib/link-filters";
import { logEvent } from "@/lib/logger";

export const dynamic = "force-dynamic";

const PAGE_LIMIT = 100;

interface DashboardData {
  links: Link[];
  hasMore: boolean;
  domains: DomainOption[];
  total: number;
  albumsCount: number;
  albums: AlbumOption[];
  memberships: Map<string, string[]>;
}

interface AlbumsData {
  albums: AlbumSummary[];
  total: number;
  linksCount: number;
}

type TabResult =
  | { kind: "links"; data: DashboardData }
  | { kind: "albums"; data: AlbumsData }
  | { kind: "problem"; message: string };

async function loadLinks(filters: FilterValues): Promise<DashboardData> {
  const db = getDb();

  const [rows, domains, total, albumsCount, albums] = await Promise.all([
    listLinks(db, {
      limit: PAGE_LIMIT + 1,
      offset: (filters.page - 1) * PAGE_LIMIT,
      domains: filters.domains,
      albums: filters.albums,
      query: filters.query,
      favorite: filters.favorite,
      albumMembership: filters.albumNone ? "none" : undefined,
      sort: filters.sort,
      order: filters.order,
      scope: "visible",
    }),
    listDomains(db, { scope: "visible" }),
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

  return { links, hasMore, domains, total, albumsCount, albums, memberships };
}

async function loadAlbums(query: string): Promise<AlbumsData> {
  const db = getDb();

  const [albums, total, linksCount] = await Promise.all([
    listAlbums(db, { scope: "visible", query, limit: PAGE_LIMIT }),
    countAlbums(db, "visible"),
    countLinks(db, { scope: "visible" }),
  ]);

  return { albums, total, linksCount };
}

async function loadTab(
  tab: DashboardTab,
  filters: FilterValues,
  albumQuery: string,
): Promise<TabResult> {
  try {
    return tab === "albums"
      ? { kind: "albums", data: await loadAlbums(albumQuery) }
      : { kind: "links", data: await loadLinks(filters) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logEvent("dashboard_load_failed", { tab, message }, "error");

    return {
      kind: "problem",
      message: "The dashboard could not read from the database.",
    };
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tab = resolveTab(params);
  const filters = resolveLinkFilters(params);
  const albumQuery = resolveAlbumQuery(params);
  const filtering = hasActiveFilters(filters);
  const result = await loadTab(tab, filters, albumQuery);

  const countLine =
    result.kind === "links" && result.data.total > 0
      ? formatLinkCount(result.data.links.length, result.data.total, filtering)
      : result.kind === "albums" && result.data.total > 0
        ? formatAlbumCount(
            result.data.albums.length,
            result.data.total,
            albumQuery !== "",
          )
        : null;

  const linksCount =
    result.kind === "links"
      ? result.data.total
      : result.kind === "albums"
        ? result.data.linksCount
        : undefined;

  const albumsCount =
    result.kind === "albums"
      ? result.data.total
      : result.kind === "links"
        ? result.data.albumsCount
        : undefined;

  return (
    <main className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="mb-1.5 flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-strong)]">
              {tab === "albums" ? "Collections · Visible Side" : "Workspace · Public Shelf"}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-[30px] sm:leading-tight">
            {tab === "albums" ? (
              <>
                Group links into{" "}
                <span className="inline-block rounded-full bg-[#ffb110] px-3 py-0.5 text-[#111111]">
                  Albums
                </span>
              </>
            ) : (
              <>
                Saved links,{" "}
                <span className="inline-block rounded-full bg-[#f6d5b8] px-3 py-0.5 text-[#111111]">
                  Curated
                </span>{" "}
                for later.
              </>
            )}
          </h1>
          <p className="font-editorial mt-1.5 text-base leading-relaxed text-[var(--ink-body)]">
            {tab === "albums"
              ? "A link can sit in several albums at once, and it always stays on the Links tab."
              : "Saved from the browser with the Tampermonkey save button, or added by hand below."}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <CharacterMarks />
          {countLine === null ? null : (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--ink-body)]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#0075de]"
              />
              {countLine}
            </p>
          )}
        </div>
      </header>

      <DashboardTabs
        active={tab}
        linksCount={linksCount}
        albumsCount={albumsCount}
      />

      {result.kind === "problem" ? (
        <SetupProblem message={result.message} />
      ) : result.kind === "albums" ? (
        <>
          <AlbumCreateForm />
          <AlbumSearch query={albumQuery} />
          <AlbumGrid albums={result.data.albums} query={albumQuery} />
        </>
      ) : (
        <>
          <AddLinkForm />

          <LinkFilters
            domains={result.data.domains}
            albums={result.data.albums}
            filters={filters}
            showAlbumFilter
          />

          {result.data.total === 0 && !filtering ? (
            <EmptyState />
          ) : (
            <LinkGrid
              links={result.data.links}
              hasMore={result.data.hasMore}
              filters={filters}
              albums={result.data.albums}
              memberships={result.data.memberships}
              selectable
            />
          )}
        </>
      )}
    </main>
  );
}
