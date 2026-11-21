"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function UnlockForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/locked/unlock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      if (response.ok) {
        router.replace(nextPath);
        router.refresh();
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      setError(payload?.error?.message ?? "Something went wrong. Please try again.");
    } catch {
      setError("The request could not be sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
      <label
        htmlFor="locked-passcode"
        className="text-xs font-semibold text-white/80"
      >
        Passcode
      </label>
      <input
        id="locked-passcode"
        type="password"
        value={passcode}
        onChange={(event) => setPasscode(event.target.value)}
        autoComplete="current-password"
        autoFocus
        required
        className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white outline-none placeholder:text-white/45 focus:border-[#62aef0]"
      />

      {error === null ? null : (
        <p role="alert" className="text-xs text-[#f64932]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-[#0075de] px-4 py-2.5 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:opacity-60"
      >
        {busy ? "Checking…" : "Unlock"}
      </button>
    </form>
  );
}
