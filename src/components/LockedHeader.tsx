"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { ThemeToggle } from "@/components/ThemeToggle";
import { callApi } from "@/lib/dashboard-api";

function formatPasscodeRemaining(expiresAt: number, now: number): string {
  const remainingMs = expiresAt - now;
  if (remainingMs <= 0) return "expiring soon";

  const minutes = Math.ceil(remainingMs / 60_000);
  if (minutes <= 1) return "<1m left";

  return `${minutes}m left`;
}

export interface LockedHeaderProps {
  /** Unix ms expiry from `lc_locked` cookie so the badge shows remaining time. */
  expiresAt?: number;
  /** Server render timestamp so initial hydration matches before client ticks. */
  serverNow?: number;
  /** Optional nested panel (e.g. `LockedDomainsPanel`) inside the Midnight Ink island. */
  children?: ReactNode;
}

/**
 * The unified Midnight Ink (`#02093a`) dark island for the locked area,
 * matching the prototype: header, remaining passcode countdown, actions, and
 * nested Locked Domains panel inside one container.
 */
export function LockedHeader({
  expiresAt,
  serverNow,
  children,
}: LockedHeaderProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<number>(serverNow ?? 0);

  useEffect(() => {
    if (expiresAt === undefined) return;

    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 30_000);

    return () => clearInterval(id);
  }, [expiresAt]);

  async function lockNow(): Promise<void> {
    if (busy) return;

    setBusy(true);
    setError(null);

    const result = await callApi("/api/locked/lock", "POST");

    setBusy(false);

    if (!result.ok && result.status !== 401) {
      setError(result.message);
      return;
    }

    router.push("/locked/unlock");
    router.refresh();
  }

  const badgeText =
    expiresAt !== undefined && now > 0
      ? `Private Space · Passcode active (${formatPasscodeRemaining(expiresAt, now)})`
      : "Private Space · Passcode active";

  return (
    <section
      aria-labelledby="locked-vault-title"
      className="mb-5 rounded-xl border border-[#62aef0]/20 bg-[#02093a] p-5 text-white sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#62aef0]/15 px-3 py-1 text-xs font-semibold text-[#62aef0]">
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
            {badgeText}
          </span>
          <h1
            id="locked-vault-title"
            className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-[30px] sm:leading-tight"
          >
            Hidden links &amp; locked domains
          </h1>
          <p className="font-editorial mt-1.5 max-w-2xl text-base leading-relaxed text-white/75">
            Links on these domains stay completely invisible on the main shelf, search,
            and public albums until unlocked.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle className="!border-white/20 !bg-white/10 !text-white hover:!bg-white/20" />
          <Link
            href="/"
            className="rounded-lg border border-white/25 px-3.5 py-1.5 text-sm font-medium text-white transition duration-200 hover:bg-white/10"
          >
            ← All links
          </Link>
          <button
            type="button"
            onClick={lockNow}
            disabled={busy}
            className="rounded-lg bg-[#0075de] px-3.5 py-1.5 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:opacity-60"
          >
            {busy ? "Locking…" : "Lock now"}
          </button>
        </div>
      </header>

      {error === null ? null : (
        <p role="alert" className="mt-3 text-xs text-[#f64932]">
          {error}
        </p>
      )}

      {children}
    </section>
  );
}
