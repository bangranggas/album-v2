"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AddToAlbumMenu } from "@/components/AddToAlbumMenu";
import { SummaryWordCount } from "@/components/SummaryWordCount";
import type { AlbumOption } from "@/db/albums";
import type { Link } from "@/db/schema";
import { callApi } from "@/lib/dashboard-api";
import {
  MAX_SUMMARY_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_URL_LENGTH,
} from "@/lib/validation";

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      <path d="M12 3.5l2.6 5.27 5.82.85-4.21 4.1.99 5.78L12 16.77l-5.2 2.73.99-5.78-4.21-4.1 5.82-.85L12 3.5z" />
    </svg>
  );
}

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

function ImageIcon() {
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
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M20.5 15.5l-4.5-4.5L7 19.5" />
    </svg>
  );
}

const ICON_BUTTON =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de] disabled:opacity-50";

const FIELD =
  "w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--ink-primary)] outline-none focus:border-[#0075de]";

export interface LinkActionsProps {
  link: Link;
  locked?: boolean;
  albums?: readonly AlbumOption[];
  memberAlbumIds?: readonly string[];
  removeFromAlbumId?: string;
  showOpenButton?: boolean;
}

export function LinkActions({
  link,
  locked = false,
  albums,
  memberAlbumIds,
  removeFromAlbumId,
  showOpenButton = false,
}: LinkActionsProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "editing" | "confirming">("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(link.title);
  const [url, setUrl] = useState(link.url);
  const [thumbnail, setThumbnail] = useState(link.thumbnail ?? "");
  const [summary, setSummary] = useState(link.summary ?? "");
  const [notice, setNotice] = useState<string | null>(null);

  function handleFailure(status: number, message: string): void {
    if (status === 401 && locked) {
      router.push("/locked/unlock");
      return;
    }

    setError(message);
  }

  async function toggleFavorite(): Promise<void> {
    if (busy) return;

    setBusy(true);
    setError(null);

    const result = await callApi(`/api/dashboard/links/${link.id}`, "PATCH", {
      isFavorite: !link.isFavorite,
    });

    setBusy(false);

    if (!result.ok) {
      handleFailure(result.status, result.message);
      return;
    }

    router.refresh();
  }

  async function fetchThumbnail(): Promise<void> {
    if (busy) return;

    setBusy(true);
    setError(null);
    setNotice(null);

    const result = await callApi(
      `/api/dashboard/links/${link.id}/thumbnail`,
      "POST",
    );

    setBusy(false);

    if (!result.ok) {
      handleFailure(result.status, result.message);
      return;
    }

    setNotice("Thumbnail updated.");
    router.refresh();
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    const result = await callApi(`/api/dashboard/links/${link.id}`, "PATCH", {
      title,
      url,
      thumbnail,
      summary,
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

    const result = await callApi(`/api/dashboard/links/${link.id}`, "DELETE");

    setBusy(false);

    if (!result.ok && result.status !== 404) {
      handleFailure(result.status, result.message);
      return;
    }

    setMode("idle");
    router.refresh();
  }

  async function removeFromAlbum(): Promise<void> {
    if (busy || removeFromAlbumId === undefined) return;

    setBusy(true);
    setError(null);

    const result = await callApi(
      `/api/dashboard/links/${link.id}/albums/${removeFromAlbumId}`,
      "DELETE",
    );

    setBusy(false);

    if (!result.ok && result.status !== 404) {
      handleFailure(result.status, result.message);
      return;
    }

    router.refresh();
  }

  if (mode === "editing") {
    return (
      <form onSubmit={saveEdit} className="flex flex-col gap-2">
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-body)]">
          Title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={MAX_TITLE_LENGTH}
            required
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-body)]">
          URL
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            maxLength={MAX_URL_LENGTH}
            required
            type="url"
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-body)]">
          Thumbnail
          <input
            value={thumbnail}
            onChange={(event) => setThumbnail(event.target.value)}
            maxLength={MAX_URL_LENGTH}
            type="url"
            placeholder="Optional"
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-body)]">
          Summary
          <textarea
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            maxLength={MAX_SUMMARY_LENGTH}
            rows={3}
            placeholder="Optional — max 20 words"
            className={FIELD}
          />
          <SummaryWordCount value={summary} />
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
              setTitle(link.title);
              setUrl(link.url);
              setThumbnail(link.thumbnail ?? "");
              setSummary(link.summary ?? "");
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
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-[#f64932]">
          Delete this link permanently?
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

  const iconControls = (
    <div className="flex items-center gap-0.5">
      <button
        type="button"
        onClick={toggleFavorite}
        disabled={busy}
        aria-pressed={link.isFavorite}
        aria-label={link.isFavorite ? "Remove from favorites" : "Add to favorites"}
        title={link.isFavorite ? "Remove from favorites" : "Add to favorites"}
        className={`${ICON_BUTTON} ${
          link.isFavorite
            ? "bg-[#ffb110]/15 text-[#ffb110] hover:text-[#e89d01]"
            : ""
        }`}
      >
        <StarIcon filled={link.isFavorite} />
      </button>
      {albums === undefined ? null : (
        <AddToAlbumMenu
          linkId={link.id}
          albums={albums}
          memberAlbumIds={memberAlbumIds ?? []}
          locked={locked}
        />
      )}
      <button
        type="button"
        onClick={fetchThumbnail}
        disabled={busy}
        aria-label="Fetch thumbnail"
        title="Fetch thumbnail from the page"
        className={ICON_BUTTON}
      >
        <ImageIcon />
      </button>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setNotice(null);
          setMode("editing");
        }}
        aria-label="Edit link"
        title="Edit link"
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
        aria-label="Delete link"
        title="Delete link"
        className={`${ICON_BUTTON} hover:bg-[#f64932]/10 hover:text-[#f64932]`}
      >
        <TrashIcon />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`flex items-center gap-2 ${
          showOpenButton ? "justify-between" : "justify-end"
        }`}
      >
        {showOpenButton ? (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-ghost-cta)] px-3.5 py-1.5 text-sm font-medium text-[var(--color-cta-ghost-text)] transition duration-200 hover:bg-[var(--surface-ghost-cta-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de]"
          >
            Open
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 17L17 7M9 7h8v8" />
            </svg>
          </a>
        ) : null}

        {iconControls}
      </div>

      {removeFromAlbumId === undefined ? null : (
        <button
          type="button"
          onClick={removeFromAlbum}
          disabled={busy}
          className="self-start rounded border border-[var(--border-hairline-strong)] px-2.5 py-1 text-xs font-medium text-[var(--ink-strong)] transition duration-200 hover:border-[var(--ink-strong)] hover:bg-[var(--surface-hover)] disabled:opacity-60"
        >
          {busy ? "Removing…" : "Remove from this album"}
        </button>
      )}

      {notice === null ? null : (
        <p className="text-xs text-[var(--ink-body)]">{notice}</p>
      )}

      {error === null ? null : (
        <p role="alert" className="text-xs text-[#f64932]">
          {error}
        </p>
      )}
    </div>
  );
}
