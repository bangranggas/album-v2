import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AddLinkForm } from "@/components/AddLinkForm";
import { AlbumCreateForm } from "@/components/AlbumCreateForm";
import { AlbumGrid } from "@/components/AlbumGrid";
import { AlbumSearch } from "@/components/AlbumSearch";
import { FloatingVaultTabs } from "@/components/FloatingVaultTabs";
import { LinkFilters } from "@/components/LinkFilters";
import { LinkGrid } from "@/components/LinkGrid";
import { LockedDomainsPanel } from "@/components/LockedDomainsPanel";
import { LockedHeader } from "@/components/LockedHeader";
import { PasscodeNotConfigured } from "@/components/PasscodeNotConfigured";
import { SetupProblem } from "@/components/SetupProblem";
import { countAlbums, listAlbumIdsByLink, listAlbumOptions, listAlbums, type AlbumOption, type AlbumSummary } from "@/db/albums";
import { getDb } from "@/db/client";
import {
  countLinks,
  listAllDomains,
  listDomains,
  listLinks,
  type DomainOption,
} from "@/db/links";
import { listLockedDomains, type LockedDomainOption } from "@/db/locked-domains";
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
import { evaluateLockedGate, type LockedGate } from "@/lib/locked-auth";
import { LOCKED_COOKIE_NAME, verifyLockedSession } from "@/lib/locked-session";
import { logEvent } from "@/lib/logger";

export const dynamic = "force-dynamic";

const PAGE_LIMIT = 100;
const BASE_PATH = "/locked";

interface LockedData {
  links: Link[];
  hasMore: boolean;
  domains: DomainOption[];
  lockedDomains: LockedDomainOption[];
  suggestions: string[];
  total: number;
  albumsCount: number;
  albums: AlbumOption[];
  memberships: Map<string, string[]>;
}

interface AlbumsData {
  albums: AlbumSummary[];
  total: number;
  linksCount: number;
  lockedDomains: LockedDomainOption[];
  suggestions: string[];
}

type TabResult =
  | { kind: "links"; data: LockedData }
  | { kind: "albums"; data: AlbumsData }
  | { kind: "problem"; message: string };

async function readGateState(): Promise<{
  gate: LockedGate;
  expiresAt: number | undefined;
  now: number;
}> {
  const now = Date.now();
  const cookieStore = await cookies();
  const token = cookieStore.get(LOCKED_COOKIE_NAME)?.value;
  const configuredPasscode = process.env.LOCKED_PASSCODE;

  const gate = evaluateLockedGate({
    sessionToken: token,
    configuredPasscode,
    now,
  });

  if (gate.action !== "allow") {
    return { gate, expiresAt: undefined, now };
  }

  const session = verifyLockedSession(token, {
    now,
    secret: configuredPasscode,
  });

  return {
    gate,
    expiresAt: session.valid ? session.expiresAt : undefined,
    now,
  };
}

async function loadLinks(filters: FilterValues): Promise<LockedData> {
  const db = getDb();

  const [rows, domains, lockedDomains, allDomains, total, albumsCount, albums] = await Promise.all([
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
      scope: "locked",
    }),
    listDomains(db, { scope: "locked" }),
    listLockedDomains(db),
    listAllDomains(db),
    countLinks(db, { scope: "locked" }),
    countAlbums(db, "locked"),
    listAlbumOptions(db, "locked"),
  ]);

  const links = rows.slice(0, PAGE_LIMIT);
  const hasMore = rows.length > PAGE_LIMIT;

  const memberships = await listAlbumIdsByLink(
    db,
    links.map((link) => link.id),
    "locked",
  );

  return {
    links,
    hasMore,
    domains,
    lockedDomains,
    suggestions: allDomains.map((option) => option.domain),
    total,
    albumsCount,
    albums,
    memberships,
  };
}

async function loadAlbums(query: string): Promise<AlbumsData> {
  const db = getDb();

  const [albums, total, linksCount, lockedDomains, allDomains] = await Promise.all([
    listAlbums(db, { scope: "locked", query, limit: PAGE_LIMIT }),
    countAlbums(db, "locked"),
    countLinks(db, { scope: "locked" }),
    listLockedDomains(db),
    listAllDomains(db),
  ]);

  return {
    albums,
    total,
    linksCount,
    lockedDomains,
    suggestions: allDomains.map((option) => option.domain),
  };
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
    logEvent("locked_dashboard_load_failed", { tab, message }, "error");

    return {
      kind: "problem",
      message: "The hidden list could not read from the database.",
    };
  }
}

export default async function LockedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { gate, expiresAt, now } = await readGateState();

  if (gate.action === "unconfigured") {
    return (
      <main className="mx-auto max-w-2xl">
        <PasscodeNotConfigured />
      </main>
    );
  }

  if (gate.action === "prompt") {
    redirect(`${BASE_PATH}/unlock?next=%2Flocked`);
  }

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
    <main>
      {/* Unified Midnight Ink Island combining Header + Locked Domains management */}
      <LockedHeader expiresAt={expiresAt} serverNow={now}>
        {result.kind === "problem" ? null : (
          <LockedDomainsPanel
            domains={result.data.lockedDomains}
            suggestions={result.data.suggestions}
          />
        )}
      </LockedHeader>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <FloatingVaultTabs
          active={tab}
          basePath={BASE_PATH}
          linksCount={linksCount}
          albumsCount={albumsCount}
        />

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

      {result.kind === "problem" ? (
        <SetupProblem message={result.message} />
      ) : result.kind === "albums" ? (
        <>
          <AlbumCreateForm locked />
          <AlbumSearch query={albumQuery} />
          <AlbumGrid albums={result.data.albums} basePath={BASE_PATH} locked query={albumQuery} />
        </>
      ) : (
        <>
          <AddLinkForm
            lockedDomains={result.data.lockedDomains.map((entry) => entry.domain)}
          />

          <LinkFilters
            domains={result.data.domains}
            albums={result.data.albums}
            filters={filters}
            showAlbumFilter
          />

          {result.data.total === 0 && !filtering ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
              <h2 className="text-base font-bold text-[var(--ink-primary)]">
                No hidden links yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
                Lock a domain above and every link saved to it moves here. You can
                also add a link by hand.
              </p>
            </div>
          ) : (
            <LinkGrid
              links={result.data.links}
              hasMore={result.data.hasMore}
              filters={filters}
              basePath={BASE_PATH}
              locked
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
