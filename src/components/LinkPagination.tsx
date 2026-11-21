import Link from "next/link";

import { buildLinksHref, type LinkFilters } from "@/lib/link-filters";

export interface LinkPaginationProps {
  filters: LinkFilters;
  hasMore: boolean;
  basePath?: string;
}

const BUTTON_BASE =
  "inline-flex items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-medium transition duration-200";

const BUTTON_ACTIVE = `${BUTTON_BASE} border-[var(--border-hairline-strong)] bg-[var(--surface-card)] text-[var(--ink-strong)] hover:bg-[var(--surface-hover)]`;

const BUTTON_DISABLED = `${BUTTON_BASE} cursor-not-allowed border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]`;

export function LinkPagination({
  filters,
  hasMore,
  basePath = "/",
}: LinkPaginationProps) {
  if (filters.page <= 1 && !hasMore) return null;

  const hasPrev = filters.page > 1;
  const prevHref = buildLinksHref(
    { ...filters, page: filters.page - 1 },
    basePath,
  );
  const nextHref = buildLinksHref(
    { ...filters, page: filters.page + 1 },
    basePath,
  );

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
    >
      {hasPrev ? (
        <Link href={prevHref} className={BUTTON_ACTIVE}>
          Previous
        </Link>
      ) : (
        <span aria-disabled="true" className={BUTTON_DISABLED}>
          Previous
        </span>
      )}

      <span className="text-xs font-medium text-[var(--ink-body)]">
        {`Page ${filters.page}`}
      </span>

      {hasMore ? (
        <Link href={nextHref} className={BUTTON_ACTIVE}>
          Next
        </Link>
      ) : (
        <span aria-disabled="true" className={BUTTON_DISABLED}>
          Next
        </span>
      )}
    </nav>
  );
}
