import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { DashboardTabs } from "@/components/DashboardTabs";
import { FloatingVaultTabs } from "@/components/FloatingVaultTabs";
import { LinkFilters } from "@/components/LinkFilters";
import { LinkGrid } from "@/components/LinkGrid";
import { LockedHeader } from "@/components/LockedHeader";
import { PasscodeNotConfigured } from "@/components/PasscodeNotConfigured";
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
import { evaluateLockedGate, type LockedGate } from "@/lib/locked-auth";
import { LOCKED_COOKIE_NAME, verifyLockedSession } from "@/lib/locked-session";
import { logEvent } from "@/lib/logger";

export const dynamic = "force-dynamic";

const PAGE_LIMIT = 100;
const BASE_PATH = "/locked";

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

type AlbumResult =
  | { kind: "found"; data: AlbumPageData }
  | { kind: "missing" }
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

async function loadAlbum(id: string, filters: FilterValues): Promise<AlbumResult> {
  try {
    const db = getDb();
    const album = await getAlbumById(db, id);

    if (album === undefined || album.scope !== "locked") {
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
        scope: "locked",
      }),
      listDomains(db, { scope: "locked", albumId: id }),
      countLinks(db, { scope: "locked", albumId: id }),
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
    logEvent("locked_album_load_failed", { album_id: id, message }, "error");

    return {
      kind: "problem",
      message: "This album could not read from the database.",
    };
  }
}

export default async function LockedAlbumPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const { gate, expiresAt, now } = await readGateState();

  if (gate.action === "unconfigured") {
    return (
      <main className="mx-auto max-w-2xl">
        <PasscodeNotConfigured />
      </main>
    );
  }

  if (gate.action === "prompt") {
    const next = encodeURIComponent(`${BASE_PATH}/albums/${id}`);

    redirect(`${BASE_PATH}/unlock?next=${next}`);
  }

  const filters = withoutAlbumFilter(resolveLinkFilters(await searchParams));
  const filtering = hasActiveFilters(filters);
  const result = await loadAlbum(id, filters);

  if (result.kind === "missing") notFound();

  return (
    <main>
      <LockedHeader expiresAt={expiresAt} serverNow={now} />

      {result.kind === "problem" ? (
        <>
          <DashboardTabs active="albums" basePath={BASE_PATH} />
          <SetupProblem message={result.message} />
        </>
      ) : (
        <>
          <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <Link
                  href="/locked?tab=albums"
                  className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-strong)] transition duration-200 hover:border-[var(--border-hairline-strong)]"
                >
                  ← Private Albums
                </Link>
                <span className="inline-flex items-center rounded-full bg-[#02093a] px-2.5 py-0.5 text-xs font-semibold text-[#62aef0]">
                  Private Album
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-[30px]">
                {result.data.name}
              </h1>
              <p className="font-editorial mt-1 text-base leading-relaxed text-[var(--ink-body)]">
                The links filed here that live in hidden domains. Other links in this
                album are on All links.
              </p>
            </div>

            {result.data.total > 0 ? (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--ink-body)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#0075de]"
                />
                {formatLinkCount(result.data.links.length, result.data.total, filtering)}
              </p>
            ) : null}
          </header>

          <FloatingVaultTabs
            active="albums"
            basePath={BASE_PATH}
            linksCount={result.data.allLinksCount}
            albumsCount={result.data.albumsCount}
          />

          <LinkFilters domains={result.data.domains} filters={filters} />

          {result.data.total === 0 && !filtering ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
              <h2 className="text-base font-bold text-[var(--ink-primary)]">
                No hidden links in this album
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
                Either nothing is filed here yet, or everything in it lives on
                visible domains, which show on All links.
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
              removeFromAlbumId={id}
            />
          )}
        </>
      )}
    </main>
  );
}
