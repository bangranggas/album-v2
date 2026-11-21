"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { callApi } from "@/lib/dashboard-api";

export interface LockedDomainsPanelProps {
  domains: readonly { domain: string; count: number }[];
  suggestions: readonly string[];
}

/**
 * Nested Locked Domains panel rendered inside `LockedHeader`'s Midnight Ink island.
 */
export function LockedDomainsPanel({ domains, suggestions }: LockedDomainsPanelProps) {
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const locked = new Set(domains.map((entry) => entry.domain));
  const unusedSuggestions = suggestions.filter((option) => !locked.has(option));

  function handleFailure(status: number, message: string): void {
    if (status === 401) {
      router.push("/locked/unlock");
      return;
    }

    setError(message);
  }

  async function lock(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy !== null) return;

    setBusy("add");
    setError(null);
    setNotice(null);

    const result = await callApi("/api/locked/domains", "POST", { domain });

    setBusy(null);

    if (!result.ok) {
      handleFailure(result.status, result.message);
      return;
    }

    setDomain("");
    setNotice("Domain locked. Its links are hidden from All links.");
    router.refresh();
  }

  async function unlock(target: string): Promise<void> {
    if (busy !== null) return;

    setBusy(target);
    setError(null);
    setNotice(null);

    const result = await callApi(
      `/api/locked/domains/${encodeURIComponent(target)}`,
      "DELETE",
    );

    setBusy(null);

    if (!result.ok && result.status !== 404) {
      handleFailure(result.status, result.message);
      return;
    }

    setNotice(`${target} unlocked. Its links are back on All links.`);
    router.refresh();
  }

  return (
    <div
      aria-labelledby="locked-domains-heading"
      className="mt-5 rounded-xl border border-white/15 bg-white/[0.06] p-4 text-white sm:p-5"
    >
      <h2
        id="locked-domains-heading"
        className="text-[15px] font-bold text-white"
      >
        Locked domains
      </h2>
      <p className="mt-1 text-xs text-white/70">
        Any new link saved to these domains is automatically routed here.
      </p>

      {domains.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-white/20 p-3 text-xs text-white/70">
          No locked domains yet. Lock one below and its links move here.
        </p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {domains.map((entry) => (
            <li
              key={entry.domain}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white"
            >
              <span className="font-semibold">{entry.domain}</span>
              <span className="text-[#62aef0]">
                {entry.count === 1 ? "1 link" : `${entry.count} links`}
              </span>
              <button
                type="button"
                onClick={() => unlock(entry.domain)}
                disabled={busy !== null}
                aria-label={`Unlock ${entry.domain}`}
                className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white transition duration-200 hover:bg-[#f64932] disabled:opacity-50"
              >
                {busy === entry.domain ? "…" : "Unlock"}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={lock} className="mt-4 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="locked-domain-input">
          Domain to lock
        </label>
        <input
          id="locked-domain-input"
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          list="locked-domain-suggestions"
          placeholder="domain.com or paste URL…"
          required
          className="w-60 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white outline-none placeholder:text-white/45 focus:border-[#62aef0]"
        />
        <datalist id="locked-domain-suggestions">
          {unusedSuggestions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
        <button
          type="submit"
          disabled={busy !== null}
          className="rounded-lg bg-[#0075de] px-3.5 py-2 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:opacity-60"
        >
          {busy === "add" ? "Locking…" : "Lock domain"}
        </button>
      </form>

      {error === null ? null : (
        <p role="alert" className="mt-2 text-xs text-[#f64932]">
          {error}
        </p>
      )}
      {notice === null ? null : (
        <p className="mt-2 text-xs text-[#62aef0]">{notice}</p>
      )}
    </div>
  );
}
