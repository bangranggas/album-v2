import Link from "next/link";
import { Suspense } from "react";

import { LogoutButton } from "@/components/LogoutButton";
import { NavLinks } from "@/components/NavLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { VaultNavLink } from "@/components/VaultNavLink";
import { NAV_ITEMS } from "@/lib/nav";

function NavLinksFallback() {
  return (
    <ul className="flex items-center gap-1">
      {NAV_ITEMS.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--ink-nav)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] sm:px-3.5 sm:py-2 sm:text-sm"
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Top navigation for every authenticated page.
 *
 * Mobile (<768px / iPhone SE 375px): clean 2-row header — Brand + utility actions
 * on Row 1, centered Links / Albums / Docs strip on Row 2 so nothing overflows.
 * Desktop (>=768px): single 64px 3-column bar with centered nav links.
 */
export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-nav transition-colors duration-200">
      <nav
        aria-label="Main"
        className="mx-auto flex w-full max-w-[1440px] flex-col md:grid md:h-16 md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-3 md:px-6"
      >
        <div className="flex h-14 items-center justify-between gap-2 px-4 md:contents">
          <div className="flex items-center justify-start md:order-1 md:justify-self-start">
            <Link
              href="/"
              className="group inline-flex shrink-0 items-center gap-2 text-[15px] font-bold tracking-tight text-[var(--ink-primary)] sm:gap-2.5"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border-[1.5px] border-[var(--ink-strong)] bg-[var(--surface-card)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-6 group-hover:scale-105"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <span className="whitespace-nowrap">Link Collector</span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2 md:order-3 md:justify-self-end">
            <ThemeToggle />

            <Suspense
              fallback={
                <Link
                  href="/locked"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--ink-strong)] sm:px-3"
                >
                  <span className="hidden sm:inline">Vault</span>
                </Link>
              }
            >
              <VaultNavLink />
            </Suspense>

            <span
              aria-hidden="true"
              className="mx-0.5 hidden h-5 w-px bg-[var(--border-hairline)] sm:inline-block"
            />

            <LogoutButton />
          </div>
        </div>

        <div className="flex items-center justify-center border-t border-[var(--border-hairline)] px-3 py-1.5 md:order-2 md:border-t-0 md:p-0">
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks items={NAV_ITEMS} />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
