"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import type { NavItem } from "@/lib/nav";

function isItemActive(
  href: string,
  pathname: string,
  tab: string | null,
): boolean {
  if (href === "/") {
    return pathname === "/" && tab !== "albums";
  }

  if (href === "/?tab=albums") {
    return (
      (pathname === "/" && tab === "albums") ||
      pathname.startsWith("/albums/")
    );
  }

  return pathname === href;
}

/**
 * Client-side only so it can read the current path/tab and highlight the active item.
 */
export function NavLinks({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");

  return (
    <ul className="flex items-center gap-1">
      {items.map((item) => {
        const active = isItemActive(item.href, pathname, tab);

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "whitespace-nowrap rounded-lg bg-[var(--surface-ghost-cta)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-cta-ghost-text)] transition duration-200 sm:px-3.5 sm:py-2 sm:text-sm"
                  : "whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--ink-nav)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] sm:px-3.5 sm:py-2 sm:text-sm"
              }
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
