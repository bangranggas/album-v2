"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { callApi } from "@/lib/dashboard-api";
import { albumScopeForPage } from "@/lib/albums";
import { MAX_ALBUM_NAME_LENGTH } from "@/lib/validation";

const FIELD =
  "w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none transition duration-200 placeholder:text-[var(--ink-placeholder)] focus:border-[#0075de]";

export interface AlbumCreateFormProps {
  locked?: boolean;
}

/** Creates an album from the Albums tab, without leaving the page. */
export function AlbumCreateForm({ locked = false }: AlbumCreateFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);
    setNotice(null);

    const result = await callApi("/api/dashboard/albums", "POST", {
      name,
      scope: albumScopeForPage(locked),
    });

    setBusy(false);

    if (!result.ok) {
      if (result.status === 401 && locked) {
        router.push("/locked/unlock");
        return;
      }

      setError(result.message);
      return;
    }

    setName("");
    setNotice(`Album “${name.trim()}” created.`);
    router.refresh();
  }

  if (!open) {
    return (
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0075de] px-3.5 py-2 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd]"
        >
          <span aria-hidden="true">+</span> New album
        </button>

        {notice === null ? null : (
          <p className="text-xs text-[var(--ink-body)]">{notice}</p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-4 flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5"
    >
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--ink-body)] sm:max-w-sm">
        Album name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={MAX_ALBUM_NAME_LENGTH}
          placeholder="Anime, Read later, Podcasts…"
          className={FIELD}
        />
      </label>

      {error === null ? null : (
        <p role="alert" className="text-xs text-[#f64932]">
          {error}
        </p>
      )}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-[#0075de] px-3.5 py-2 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:opacity-60"
        >
          {busy ? "Creating…" : "Create album"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setName("");
            setError(null);
            setOpen(false);
            setNotice(null);
          }}
          className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
