"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { SummaryWordCount } from "@/components/SummaryWordCount";
import { callApi } from "@/lib/dashboard-api";
import {
  MAX_SUMMARY_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_URL_LENGTH,
} from "@/lib/validation";

const FIELD =
  "w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none transition duration-200 placeholder:text-[var(--ink-placeholder)] focus:border-[#0075de]";

function hostOf(url: string): string | null {
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return null;
  }
}

export interface AddLinkFormProps {
  lockedDomains?: readonly string[];
}

/** Adds a link by hand, without the Tampermonkey script. */
export function AddLinkForm({ lockedDomains }: AddLinkFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onLockedPage = lockedDomains !== undefined;

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);
    setNotice(null);

    const result = await callApi("/api/dashboard/links", "POST", {
      url,
      title,
      thumbnail,
      ...(summary.trim() === "" ? {} : { summary }),
    });

    setBusy(false);

    if (!result.ok) {
      if (result.status === 401 && onLockedPage) {
        router.push("/locked/unlock");
        return;
      }

      setError(result.message);
      return;
    }

    const domain = hostOf(url);
    setUrl("");
    setTitle("");
    setThumbnail("");
    setSummary("");
    setNotice(
      !onLockedPage
        ? "Link saved."
        : domain !== null && lockedDomains.includes(domain)
          ? `Link saved to ${domain}, which is hidden.`
          : `Link saved to ${domain ?? "an unknown domain"}, which is not locked, so it also shows on All links. Lock it below to hide it.`,
    );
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
          <span aria-hidden="true">+</span> Add link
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--ink-body)]">
          URL
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            type="url"
            required
            placeholder="https://example.com/article"
            maxLength={MAX_URL_LENGTH}
            className={FIELD}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--ink-body)]">
          Title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Optional — derived from the URL"
            maxLength={MAX_TITLE_LENGTH}
            className={FIELD}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--ink-body)] sm:col-span-2">
          Thumbnail
          <input
            value={thumbnail}
            onChange={(event) => setThumbnail(event.target.value)}
            type="url"
            placeholder="Optional image URL"
            maxLength={MAX_URL_LENGTH}
            className={FIELD}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--ink-body)] sm:col-span-2">
          Summary
          <textarea
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
            rows={2}
            placeholder="Optional — what this link is about (max 20 words)"
            maxLength={MAX_SUMMARY_LENGTH}
            className={FIELD}
          />
          <SummaryWordCount value={summary} />
        </label>
      </div>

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
          {busy ? "Saving…" : "Save link"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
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
