"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function VaultNavLink() {
  const pathname = usePathname();
  const active = pathname.startsWith("/locked");

  return (
    <Link
      href="/locked"
      aria-current={active ? "page" : undefined}
      title="Locked vault"
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition duration-200 ${
        active
          ? "bg-[#02093a] text-white dark:bg-[#62aef0]/20 dark:text-[#62aef0]"
          : "text-[var(--ink-strong)] hover:bg-[var(--surface-hover)]"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7.5 10.5V8a4.5 4.5 0 019 0v2.5" />
        <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      </svg>
      <span className="hidden sm:inline">Vault</span>
    </Link>
  );
}
