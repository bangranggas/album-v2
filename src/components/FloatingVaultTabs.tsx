"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { DashboardTabs, type DashboardTabsProps } from "@/components/DashboardTabs";
import { LockVaultButton } from "@/components/LockVaultButton";
import { buildTabHref, type DashboardTab } from "@/lib/link-filters";

const TABS: readonly { id: DashboardTab; label: string }[] = [
  { id: "links", label: "Links" },
  { id: "albums", label: "Albums" },
];

/**
 * Renders the inline Vault `Links` / `Albums` tabs and reveals a compact
 * floating bar at the top of the viewport whenever the user scrolls past the
 * inline tabs, with quick tab switching and a `Lock now` button.
 */
export function FloatingVaultTabs({
  active,
  basePath = "/locked",
  linksCount,
  albumsCount,
}: DashboardTabsProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    const target = anchorRef.current;
    if (target === null) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        setFloating(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, []);

  const counts: Record<DashboardTab, number | undefined> = {
    links: linksCount,
    albums: albumsCount,
  };

  return (
    <>
      <div ref={anchorRef} className="inline-flex">
        <DashboardTabs
          active={active}
          basePath={basePath}
          linksCount={linksCount}
          albumsCount={albumsCount}
        />
      </div>

      <div
        aria-hidden={!floating}
        className={`fixed left-1/2 top-3 z-40 max-w-[calc(100vw-1rem)] -translate-x-1/2 transition-all duration-200 sm:top-4 ${
          floating
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0"
        }`}
      >
        <nav
          aria-label="Vault views"
          className="flex items-center gap-1 rounded-full border border-[#62aef0]/30 bg-[#02093a]/95 p-1 text-white shadow-mockup backdrop-blur-md sm:gap-1.5 sm:p-1.5"
        >
          <span className="hidden items-center gap-1.5 pl-2.5 pr-1 text-[11px] font-semibold tracking-wide text-[#62aef0] sm:inline-flex">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-3 w-3"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7.5 10.5V8a4.5 4.5 0 019 0v2.5" />
              <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
            </svg>
            Vault
          </span>

          {TABS.map((tab) => {
            const isActive = tab.id === active;
            const count = counts[tab.id];

            return (
              <Link
                key={tab.id}
                href={buildTabHref(tab.id, basePath)}
                tabIndex={floating ? undefined : -1}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition duration-200 sm:gap-2 sm:px-3.5 sm:text-sm ${
                  isActive
                    ? "bg-[#0075de] text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span>{tab.label}</span>
                {count === undefined ? null : (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none sm:px-2 ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white/10 text-[#62aef0]"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </Link>
            );
          })}

          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/15" />

          <LockVaultButton
            iconOnly
            tabIndex={floating ? undefined : -1}
            className="!bg-white/15 hover:!bg-[#f64932]"
          />
        </nav>
      </div>
    </>
  );
}
