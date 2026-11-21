"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        router.replace(nextPath);
        router.refresh();
        return;
      }

      setPassword("");
      setError(messageFor(response.status));
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }

    setBusy(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6"
    >
      <div>
        <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
          Link Collector
        </h2>
        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
          Single-password private session
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-xs font-semibold text-[var(--ink-body)]"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none transition duration-200 focus:border-[#0075de]"
        />
      </div>

      {error !== null ? (
        <p
          role="alert"
          className="rounded-lg border border-[#f64932]/30 bg-[#f64932]/10 px-3 py-2 text-sm text-[#e32d14] dark:text-[#ff7b68]"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy || password === ""}
        className="w-full rounded-lg bg-[#0075de] px-4 py-2.5 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

function messageFor(status: number): string {
  if (status === 401) return "Incorrect password. Please try again.";
  if (status === 503) {
    return "The dashboard password is not configured on the server.";
  }
  return "Could not sign in. Please try again.";
}
