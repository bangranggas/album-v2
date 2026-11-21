"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { callApi } from "@/lib/dashboard-api";

export interface LockVaultButtonProps {
  className?: string;
  onError?: (message: string) => void;
  tabIndex?: number;
  /** Renders only the lock icon inside a compact circular pill (used in FloatingVaultTabs). */
  iconOnly?: boolean;
  /** Destination after clearing the `lc_locked` cookie. Defaults to `/`. */
  redirectTo?: string;
}

/**
 * Shared "Lock now" action used by both `LockedHeader` and `FloatingVaultTabs`
 * to clear the `lc_locked` cookie and redirect to All links (`/`).
 */
export function LockVaultButton({
  className = "",
  onError,
  tabIndex,
  iconOnly = false,
  redirectTo = "/",
}: LockVaultButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function lockNow(): Promise<void> {
    if (busy) return;

    setBusy(true);

    const result = await callApi("/api/locked/lock", "POST");

    setBusy(false);

    if (!result.ok && result.status !== 401) {
      onError?.(result.message);
      return;
    }

    router.replace(redirectTo);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => {
        void lockNow();
      }}
      disabled={busy}
      tabIndex={tabIndex}
      aria-label={busy ? "Locking vault" : "Lock now"}
      title={busy ? "Locking…" : "Lock now"}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap bg-[#0075de] font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:opacity-60 ${
        iconOnly
          ? "h-8 w-8 rounded-full"
          : "gap-1.5 rounded-lg px-3.5 py-1.5 text-sm"
      } ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={iconOnly ? "h-4 w-4" : "h-3.5 w-3.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7.5 10.5V8a4.5 4.5 0 019 0v2.5" />
        <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      </svg>
      {iconOnly ? (
        <span className="sr-only">{busy ? "Locking…" : "Lock now"}</span>
      ) : (
        <span>{busy ? "Locking…" : "Lock now"}</span>
      )}
    </button>
  );
}
