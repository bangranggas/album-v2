import Link from "next/link";

import { buildTabHref, type DashboardTab } from "@/lib/link-filters";

const TAB_BASE =
  "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de]";

const ACTIVE =
  "bg-[var(--surface-ghost-cta)] text-[var(--color-cta-ghost-text)]";
const INACTIVE =
  "text-[var(--ink-nav)] hover:text-[var(--ink-primary)]";

const TABS: readonly { id: DashboardTab; label: string }[] = [
  { id: "links", label: "Links" },
  { id: "albums", label: "Albums" },
];

export interface DashboardTabsProps {
  active: DashboardTab;
  /** `/` on the light dashboard, `/locked` in the hidden area. */
  basePath?: string;
  /** Total links on this side, rendered as a pill badge inside the Links tab. */
  linksCount?: number;
  /** Total albums on this side, rendered as a pill badge inside the Albums tab. */
  albumsCount?: number;
}

/**
 * The `Links` / `Albums` switch with total count badges matching the prototype.
 */
export function DashboardTabs({
  active,
  basePath = "/",
  linksCount,
  albumsCount,
}: DashboardTabsProps) {
  const counts: Record<DashboardTab, number | undefined> = {
    links: linksCount,
    albums: albumsCount,
  };

  return (
    <nav
      aria-label="Views"
      className="mb-4 inline-flex gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-1"
    >
      {TABS.map((tab) => {
        const isActive = tab.id === active;
        const count = counts[tab.id];

        return (
          <Link
            key={tab.id}
            href={buildTabHref(tab.id, basePath)}
            aria-current={isActive ? "page" : undefined}
            className={`${TAB_BASE} ${isActive ? ACTIVE : INACTIVE}`}
          >
            <span>{tab.label}</span>
            {count === undefined ? null : (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none ${
                  isActive
                    ? "bg-[#0075de] text-white"
                    : "bg-[var(--surface-subtle)] text-[var(--ink-body)]"
                }`}
              >
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
