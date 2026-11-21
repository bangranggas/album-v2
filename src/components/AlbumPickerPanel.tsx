"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type RefObject,
} from "react";

import type { AlbumOption } from "@/db/albums";
import { MAX_ALBUM_NAME_LENGTH } from "@/lib/validation";

const FIELD =
  "w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[#0075de]";

const ROW =
  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[var(--ink-strong)] transition duration-200 hover:bg-[var(--surface-subtle)] disabled:opacity-50";

export type AlbumPickerMode = "toggle" | "addOnly";

export interface AlbumPickerPanelProps {
  mode: AlbumPickerMode;
  albums: readonly AlbumOption[];
  memberAlbumIds?: readonly string[];
  selectionCount?: number;
  onToggle?: (albumId: string, checked: boolean) => void;
  onPick?: (albumId: string) => void;
  onCreate: (name: string) => Promise<string | null>;
  onDone: () => void;
  onClearError: () => void;
  busy: boolean;
  error: string | null;
  containerRef: RefObject<HTMLDivElement | null>;
}

function pluralLinks(count: number): string {
  return count === 1 ? "1 link" : `${count} links`;
}

export function AlbumPickerPanel({
  mode,
  albums,
  memberAlbumIds = [],
  selectionCount = 0,
  onToggle,
  onPick,
  onCreate,
  onDone,
  onClearError,
  busy,
  error,
  containerRef,
}: AlbumPickerPanelProps) {
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") onDone();
    }

    function onPointerDown(event: MouseEvent): void {
      if (containerRef.current?.contains(event.target as Node) === true) return;
      onDone();
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [containerRef, onDone]);

  async function submitCreate(event: FormEvent): Promise<void> {
    event.preventDefault();

    const message = await onCreate(newName);
    if (message !== null) return;

    setNewName("");
    setCreating(false);
  }

  return (
    <>
      <p className="mb-2 text-[11px] font-semibold text-[var(--ink-muted)]">
        {mode === "toggle"
          ? "Albums for this link"
          : `Add ${pluralLinks(selectionCount)} to…`}
      </p>

      {albums.length === 0 ? (
        <p className="mb-2 text-xs text-[var(--ink-muted)]">
          No albums yet. Create the first one below.
        </p>
      ) : (
        <ul className="mb-2 flex max-h-56 flex-col gap-0.5 overflow-y-auto">
          {albums.map((album) => (
            <li key={album.id}>
              {mode === "toggle" ? (
                <label className={`${ROW} cursor-pointer`}>
                  <input
                    type="checkbox"
                    checked={memberAlbumIds.includes(album.id)}
                    disabled={busy}
                    onChange={(event) => onToggle?.(album.id, event.target.checked)}
                    className="h-3.5 w-3.5 accent-[#0075de]"
                  />
                  <span className="truncate" title={album.name}>
                    {album.name}
                  </span>
                </label>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPick?.(album.id)}
                  className={`${ROW} justify-between text-left`}
                >
                  <span className="truncate" title={album.name}>
                    {album.name}
                  </span>
                  <span aria-hidden="true" className="text-[var(--ink-muted)]">
                    +
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {creating ? (
        <form
          onSubmit={(event) => {
            void submitCreate(event);
          }}
          className="mb-2 flex flex-col gap-1.5"
        >
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-body)]">
            New album name
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              required
              maxLength={MAX_ALBUM_NAME_LENGTH}
              className={FIELD}
            />
          </label>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#0075de] px-2.5 py-1.5 text-xs font-medium text-white transition duration-200 hover:bg-[#0063bd] disabled:opacity-60"
            >
              {busy ? "Creating…" : "Create and add"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setCreating(false);
                setNewName("");
                onClearError();
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            onClearError();
            setCreating(true);
          }}
          className="mb-2 w-full rounded-lg border border-dashed border-[var(--border-hairline-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          + New album…
        </button>
      )}

      {error === null ? null : (
        <p role="alert" className="mb-2 text-xs text-[#f64932]">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onDone}
        className="w-full rounded-lg bg-[var(--surface-ghost-cta)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-cta-ghost-text)] transition duration-200 hover:bg-[var(--surface-ghost-cta-hover)]"
      >
        Done
      </button>
    </>
  );
}
