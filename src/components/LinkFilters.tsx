"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  MultiCategoryFilterModal,
  type FilterCategory,
  type FilterOption,
} from "@/components/MultiCategoryFilterModal";
import type { AlbumOption } from "@/db/albums";
import { EMPTY_CATEGORY, type FilterSelection } from "@/lib/filter-selection";
import {
  buildLinksHref,
  clearLinkFilters,
  hasActiveFilters,
  type LinkFilters as FilterValues,
  type LinkOrder,
  type LinkSort,
  type LinkView,
} from "@/lib/link-filters";

const DEBOUNCE_MS = 250;
const ALBUM_NONE = "__not_in_album__";

const FIELD =
  "rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none transition duration-200 placeholder:text-[var(--ink-placeholder)] focus:border-[#0075de]";

const LABEL = "text-xs font-semibold tracking-wide text-[var(--ink-body)]";

function FunnelIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 5.5h16l-6.25 7.3v5.2L10.25 20v-7.2L4 5.5z" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinejoin="round"
    >
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
    >
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" strokeWidth={2.5} />
    </svg>
  );
}

function SortOrderIcon({ order }: { order: LinkOrder }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {order === "asc" ? (
        <path d="M12 19V5m-6 6l6-6 6 6" />
      ) : (
        <path d="M12 5v14m-6-6l6 6 6-6" />
      )}
    </svg>
  );
}

const VIEW_ICONS: Record<LinkView, () => React.JSX.Element> = {
  grid: GridIcon,
  list: ListIcon,
};

const VIEW_LABELS: Record<LinkView, string> = {
  grid: "Grid",
  list: "List",
};

const SORT_LABELS: Record<LinkSort, string> = {
  created: "Created",
  updated: "Updated",
};

function buildDomainOptions(
  domains: readonly { domain: string; count: number }[],
  filters: FilterValues,
): FilterOption[] {
  const options: FilterOption[] = domains.map((option) => ({
    value: option.domain,
    label: option.domain,
    count: option.count,
  }));

  for (const value of [
    ...filters.domains.include,
    ...filters.domains.exclude,
  ]) {
    if (!options.some((option) => option.value === value)) {
      options.push({ value, label: value });
    }
  }

  return options;
}

function buildAlbumOptions(
  albums: readonly AlbumOption[],
  filters: FilterValues,
): FilterOption[] {
  const options: FilterOption[] = albums.map((album) => ({
    value: album.id,
    label: album.name,
  }));

  for (const value of [...filters.albums.include, ...filters.albums.exclude]) {
    if (!options.some((option) => option.value === value)) {
      options.push({ value, label: value });
    }
  }

  return options;
}

export interface LinkFiltersProps {
  domains: readonly { domain: string; count: number }[];
  albums?: readonly AlbumOption[];
  filters: FilterValues;
  showAlbumFilter?: boolean;
}

export function LinkFilters({
  domains,
  albums = [],
  filters,
  showAlbumFilter = false,
}: LinkFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { query } = filters;

  const [text, setText] = useState(query);
  const [seenQuery, setSeenQuery] = useState(query);
  const [open, setOpen] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (query !== seenQuery) {
    setSeenQuery(query);

    if (text.trim() !== query) {
      setText(query);
    }
  }

  const navigate = useCallback(
    (next: FilterValues) => {
      router.replace(buildLinksHref(next, pathname), { scroll: false });
    },
    [pathname, router],
  );

  const navigateNow = useCallback(
    (next: FilterValues) => {
      if (searchTimer.current !== null) {
        clearTimeout(searchTimer.current);
        searchTimer.current = null;
      }

      navigate(next);
    },
    [navigate],
  );

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === query) return;

    searchTimer.current = setTimeout(() => {
      searchTimer.current = null;
      navigate({ ...filters, query: trimmed, page: 1 });
    }, DEBOUNCE_MS);

    return () => {
      if (searchTimer.current !== null) {
        clearTimeout(searchTimer.current);
        searchTimer.current = null;
      }
    };
  }, [filters, navigate, query, text]);

  const categories = useMemo<FilterCategory[]>(() => {
    const list: FilterCategory[] = [
      {
        id: "domain",
        label: "Domain",
        options: buildDomainOptions(domains, filters),
      },
    ];

    if (showAlbumFilter) {
      list.push({
        id: "album",
        label: "Album",
        options: buildAlbumOptions(albums, filters),
        specials: [{ value: ALBUM_NONE, label: "Not in an album" }],
      });
    }

    return list;
  }, [albums, domains, filters, showAlbumFilter]);

  const modalValue = useMemo<FilterSelection>(() => {
    const value: FilterSelection = { domain: filters.domains };

    if (showAlbumFilter) {
      value.album = filters.albumNone
        ? { include: [ALBUM_NONE], exclude: [] }
        : filters.albums;
    }

    return value;
  }, [filters, showAlbumFilter]);

  const applySelection = useCallback(
    (selection: FilterSelection) => {
      const album = selection.album ?? EMPTY_CATEGORY;
      const albumNone =
        showAlbumFilter && album.include.includes(ALBUM_NONE);

      navigateNow({
        query: text.trim(),
        domains: {
          include: [],
          exclude: [...(selection.domain?.exclude ?? [])],
        },
        albums: albumNone
          ? EMPTY_CATEGORY
          : {
              include: [],
              exclude: album.exclude.filter((value) => value !== ALBUM_NONE),
            },
        albumNone,
        favorite: filters.favorite,
        view: filters.view,
        sort: filters.sort,
        order: filters.order,
        page: 1,
      });
      setOpen(false);
    },
    [filters, navigateNow, showAlbumFilter, text],
  );

  const filtering = hasActiveFilters(filters);
  const activeFilterCount =
    filters.domains.include.length +
    filters.domains.exclude.length +
    (filters.albumNone
      ? 1
      : filters.albums.include.length + filters.albums.exclude.length);

  return (
    <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-1.5 sm:min-w-56">
          <label htmlFor="link-search" className={LABEL}>
            Search links
          </label>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              navigateNow({ ...filters, query: text.trim(), page: 1 });
            }}
            className="relative"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
            <input
              id="link-search"
              type="search"
              value={text}
              placeholder="Title, url, or domain…"
              onChange={(event) => setText(event.target.value)}
              className={`w-full pl-9 ${FIELD}`}
            />
          </form>
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-auto">
          <span className={LABEL}>Filter</span>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className={`inline-flex w-full items-center justify-center gap-2 font-medium hover:bg-[var(--surface-hover)] sm:w-auto sm:justify-start ${FIELD}`}
          >
            <FunnelIcon />
            Filter
            {activeFilterCount === 0 ? null : (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#0075de] px-1.5 text-[11px] font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-auto">
          <span className={LABEL}>Sort</span>
          <div
            role="group"
            aria-label="Sort order"
            className="grid w-full grid-cols-2 gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 sm:inline-flex sm:w-auto"
          >
            {(["created", "updated"] as const).map((sort) => {
              const active = filters.sort === sort;
              const nextOrder: LinkOrder =
                active && filters.order === "desc" ? "asc" : "desc";
              const directionLabel =
                (active ? filters.order : "desc") === "asc"
                  ? "oldest first"
                  : "newest first";

              return (
                <button
                  key={sort}
                  type="button"
                  aria-pressed={active}
                  title={
                    active
                      ? `Sorted by ${SORT_LABELS[sort]} (${directionLabel}) — click to reverse`
                      : `Sort by ${SORT_LABELS[sort]} (newest first)`
                  }
                  onClick={() =>
                    navigateNow({
                      ...filters,
                      sort,
                      order: nextOrder,
                      page: 1,
                    })
                  }
                  className={`inline-flex items-center justify-center gap-1 rounded-md px-2.5 py-2 text-[13px] font-medium transition duration-200 sm:py-1.5 ${
                    active
                      ? "bg-[var(--surface-card)] text-[var(--ink-primary)] ring-1 ring-[var(--border-hairline)]"
                      : "text-[var(--ink-body)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {SORT_LABELS[sort]}
                  {active ? <SortOrderIcon order={filters.order} /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-auto">
          <span className={LABEL}>View</span>
          <div
            role="group"
            aria-label="View mode"
            className="grid w-full grid-cols-2 gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 sm:inline-flex sm:w-auto"
          >
            {(["grid", "list"] as const).map((view) => {
              const Icon = VIEW_ICONS[view];
              const active = filters.view === view;

              return (
                <button
                  key={view}
                  type="button"
                  aria-pressed={active}
                  onClick={() => navigateNow({ ...filters, view })}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition duration-200 sm:py-1.5 ${
                    active
                      ? "bg-[var(--surface-card)] text-[var(--ink-primary)] ring-1 ring-[var(--border-hairline)]"
                      : "text-[var(--ink-body)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <Icon />
                  {VIEW_LABELS[view]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex w-full flex-col gap-1.5 sm:w-auto">
          <span className={LABEL}>Show</span>
          <button
            type="button"
            aria-pressed={filters.favorite}
            onClick={() =>
              navigateNow({ ...filters, favorite: !filters.favorite, page: 1 })
            }
            className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition duration-200 sm:w-auto sm:justify-start ${
              filters.favorite
                ? "border-[#e89d01] bg-[#ffb110] text-[#111111]"
                : "border-[var(--border-hairline-strong)] bg-[var(--surface-card)] text-[var(--ink-strong)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill={filters.favorite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinejoin="round"
            >
              <path d="M12 3.5l2.6 5.27 5.82.85-4.21 4.1.99 5.78L12 16.77l-5.2 2.73.99-5.78-4.21-4.1 5.82-.85L12 3.5z" />
            </svg>
            Favorites
          </button>
        </div>

        {filtering ? (
          <button
            type="button"
            onClick={() => navigateNow(clearLinkFilters(filters))}
            className="w-full rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] sm:w-auto"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {open ? (
        <MultiCategoryFilterModal
          categories={categories}
          value={modalValue}
          onApply={applySelection}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}
