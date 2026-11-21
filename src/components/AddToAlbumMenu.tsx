"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { AlbumPickerPanel } from "@/components/AlbumPickerPanel";
import type { AlbumOption } from "@/db/albums";
import { albumScopeForPage } from "@/lib/albums";
import { callApi, readCreatedAlbumId } from "@/lib/dashboard-api";

function FolderPlusIcon() {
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
      <path d="M3.75 6.75A1.75 1.75 0 015.5 5h3.6c.55 0 1.07.26 1.4.7l.9 1.2c.33.44.85.7 1.4.7h5.7a1.75 1.75 0 011.75 1.75v8.9A1.75 1.75 0 0118.5 20h-13a1.75 1.75 0 01-1.75-1.75V6.75z" />
      <path d="M12 12.5v4M10 14.5h4" />
    </svg>
  );
}

const ICON_BUTTON =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de] disabled:opacity-50";

export interface AddToAlbumMenuProps {
  linkId: string;
  albums: readonly AlbumOption[];
  memberAlbumIds: readonly string[];
  locked?: boolean;
}

export function AddToAlbumMenu({
  linkId,
  albums,
  memberAlbumIds,
  locked = false,
}: AddToAlbumMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const container = useRef<HTMLDivElement>(null);

  const [memberIds, setMemberIds] = useState<readonly string[]>(memberAlbumIds);
  const [seenMembers, setSeenMembers] = useState(memberAlbumIds.join(","));

  const membersKey = memberAlbumIds.join(",");
  if (membersKey !== seenMembers) {
    setSeenMembers(membersKey);
    setMemberIds(memberAlbumIds);
  }

  function handleFailure(status: number, message: string): void {
    if (status === 401 && locked) {
      router.push("/locked/unlock");
      return;
    }

    setError(message);
  }

  const close = useCallback(() => {
    setOpen(false);
    setError(null);
  }, []);

  async function toggle(albumId: string, checked: boolean): Promise<void> {
    if (busy) return;

    const previous = memberIds;
    setBusy(true);
    setError(null);
    setMemberIds(
      checked ? [...memberIds, albumId] : memberIds.filter((id) => id !== albumId),
    );

    const result = checked
      ? await callApi(`/api/dashboard/links/${linkId}/albums`, "POST", { albumId })
      : await callApi(`/api/dashboard/links/${linkId}/albums/${albumId}`, "DELETE");

    setBusy(false);

    if (!result.ok) {
      setMemberIds(previous);
      handleFailure(result.status, result.message);
      if (result.status === 404) router.refresh();
      return;
    }

    router.refresh();
  }

  async function createAndAdd(name: string): Promise<string | null> {
    if (busy) return null;

    setBusy(true);
    setError(null);

    const created = await callApi("/api/dashboard/albums", "POST", {
      name,
      scope: albumScopeForPage(locked),
    });
    const albumId = created.ok ? readCreatedAlbumId(created.data) : null;

    if (albumId === null) {
      setBusy(false);

      if (created.ok) {
        const message =
          "The album was created, but the link could not be added. Add it from the album's page.";
        setError(message);
        router.refresh();

        return message;
      }

      handleFailure(created.status, created.message);
      return created.message;
    }

    const added = await callApi(`/api/dashboard/links/${linkId}/albums`, "POST", {
      albumId,
    });

    setBusy(false);

    if (!added.ok) {
      handleFailure(added.status, added.message);
      router.refresh();
      return added.message;
    }

    setMemberIds((ids) => (ids.includes(albumId) ? ids : [...ids, albumId]));
    router.refresh();

    return null;
  }

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen((value) => !value);
        }}
        aria-expanded={open}
        aria-label="Add to album"
        title="Add to album"
        className={`${ICON_BUTTON} ${
          open ? "bg-[var(--surface-ghost-cta)] text-[var(--color-cta-ghost-text)]" : ""
        }`}
      >
        <FolderPlusIcon />
      </button>

      {!open ? null : (
        <div className="absolute right-0 z-20 mt-1 w-64 rounded-xl border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-3 shadow-mockup">
          <AlbumPickerPanel
            mode="toggle"
            albums={albums}
            memberAlbumIds={memberIds}
            onToggle={(albumId, checked) => {
              void toggle(albumId, checked);
            }}
            onCreate={createAndAdd}
            onDone={close}
            onClearError={() => setError(null)}
            busy={busy}
            error={error}
            containerRef={container}
          />
        </div>
      )}
    </div>
  );
}
