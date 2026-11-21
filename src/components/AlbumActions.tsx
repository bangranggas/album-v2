"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { callApi } from "@/lib/dashboard-api";
import { MAX_ALBUM_NAME_LENGTH } from "@/lib/validation";

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16.86 4.49l1.69-1.69a1.875 1.875 0 112.65 2.65L10.58 16.07a4.5 4.5 0 01-1.9 1.13L6 18l.8-2.69a4.5 4.5 0 011.13-1.9l8.93-8.92z" />
      <path d="M15 21H4.5A1.5 1.5 0 013 19.5V9" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.75 5.75h14.5M9.5 5.75V4.5A1 1 0 0110.5 3.5h3a1 1 0 011 1v1.25M6 5.75l.9 13a2 2 0 002 1.85h6.2a2 2 0 002-1.85l.9-13" />
      <path d="M10.5 10v6M13.5 10v6" />
    </svg>
  );
}

const ICON_BUTTON =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de] disabled:opacity-50";

const FIELD =
  "w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[#0075de]";

export interface AlbumActionsProps {
  albumId: string;
  name: string;
  locked?: boolean;
}

export function AlbumActions({ albumId, name, locked = false }: AlbumActionsProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "editing" | "confirming">("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState(name);
  const [seenName, setSeenName] = useState(name);

  if (name !== seenName) {
    setSeenName(name);
    setDraft(name);
  }

  function handleFailure(status: number, message: string): void {
    if (status === 401 && locked) {
      router.push("/locked/unlock");
      return;
    }

    setError(message);
  }

  async function saveRename(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    const result = await callApi(`/api/dashboard/albums/${albumId}`, "PATCH", {
      name: draft,
    });

    setBusy(false);

    if (!result.ok) {
      handleFailure(result.status, result.message);
      if (result.status === 404) {
        setMode("idle");
        router.refresh();
      }
      return;
    }

    setMode("idle");
    router.refresh();
  }

  async function confirmDelete(): Promise<void> {
    if (busy) return;

    setBusy(true);
    setError(null);

    const result = await callApi(`/api/dashboard/albums/${albumId}`, "DELETE");

    setBusy(false);

    if (!result.ok && result.status !== 404) {
      handleFailure(result.status, result.message);
      return;
    }

    setMode("idle");
    router.refresh();
  }

  if (mode === "editing") {
    return (
      <form onSubmit={saveRename} className="flex w-full flex-col gap-2">
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-body)]">
          Album name
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_ALBUM_NAME_LENGTH}
            required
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
            className="rounded-lg bg-[#0075de] px-3 py-1.5 text-xs font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setDraft(name);
              setError(null);
              setMode("idle");
            }}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (mode === "confirming") {
    return (
      <div className="flex w-full flex-col gap-2">
        <p className="text-xs font-medium text-[#f64932]">
          Delete this album? Its links stay on the list.
        </p>

        {error === null ? null : (
          <p role="alert" className="text-xs text-[#f64932]">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={confirmDelete}
            className="rounded-lg bg-[#f64932] px-3 py-1.5 text-xs font-semibold text-white transition duration-200 hover:bg-[#e32d14] disabled:opacity-60"
          >
            {busy ? "Deleting…" : "Confirm delete"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError(null);
              setMode("idle");
            }}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode("editing");
          }}
          aria-label={`Rename ${name}`}
          title="Rename album"
          className={ICON_BUTTON}
        >
          <PencilIcon />
        </button>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode("confirming");
          }}
          aria-label={`Delete ${name}`}
          title="Delete album"
          className={`${ICON_BUTTON} hover:bg-[#f64932]/10 hover:text-[#f64932]`}
        >
          <TrashIcon />
        </button>
      </div>

      {error === null ? null : (
        <p role="alert" className="text-xs text-[#f64932]">
          {error}
        </p>
      )}
    </div>
  );
}
