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
                  ? "rounded-lg bg-[var(--surface-ghost-cta)] px-3.5 py-2 text-sm font-medium text-[var(--color-cta-ghost-text)] transition duration-200"
                  : "rounded-lg px-3.5 py-2 text-sm font-medium text-[var(--ink-nav)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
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
