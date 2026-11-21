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
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-[var(--ink-nav)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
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
 * Brand on the left, centered Links / Albums / Docs, and utility actions on the right.
 */
export function Navbar() {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-nav transition-colors duration-200">
      <nav
        aria-label="Main"
        className="mx-auto grid h-full w-full max-w-[1440px] grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:grid-cols-[1fr_auto_1fr] sm:px-6"
      >
        <div className="flex items-center justify-start">
          <Link
            href="/"
            className="group inline-flex shrink-0 items-center gap-2.5 text-[15px] font-bold tracking-tight text-[var(--ink-primary)]"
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
            <span className="hidden xs:inline sm:inline">Link Collector</span>
          </Link>
        </div>

        <div className="flex items-center justify-center">
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks items={NAV_ITEMS} />
          </Suspense>
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          <ThemeToggle />

          <Suspense
            fallback={
              <Link
                href="/locked"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--ink-strong)]"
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
      </nav>
    </header>
  );
}
