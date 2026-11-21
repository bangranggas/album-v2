"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { AlbumPickerPanel } from "@/components/AlbumPickerPanel";
import { useSelection } from "@/components/SelectionProvider";
import type { AlbumOption } from "@/db/albums";
import { albumScopeForPage } from "@/lib/albums";
import {
  callApi,
  readBulkAddCounts,
  readCreatedAlbumId,
} from "@/lib/dashboard-api";
import {
  bulkAddReport,
  partitionSelection,
  selectionLabel,
} from "@/lib/link-selection";

const BAR_BUTTON =
  "rounded-lg px-3 py-1.5 text-xs font-medium transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de] disabled:opacity-60";

export interface SelectionBarProps {
  albums: readonly AlbumOption[];
  visibleIds: readonly string[];
  locked?: boolean;
}

/**
 * The floating bar for a bulk selection, styled per DESIGN.md.
 */
export function SelectionBar({
  albums,
  visibleIds,
  locked = false,
}: SelectionBarProps) {
  const router = useRouter();
  const selection = useSelection();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<{ key: string; text: string } | null>(
    null,
  );
  const container = useRef<HTMLDivElement>(null);

  const selectedIds = selection === null ? [] : selection.selectedIds;
  const selectionKey = selectedIds.join(",");
  const reportText = report?.key === selectionKey ? report.text : null;

  const close = useCallback(() => {
    setOpen(false);
    setError(null);
  }, []);

  if (selection === null || selectedIds.length === 0) return null;

  const { outOfView } = partitionSelection(selectedIds, visibleIds);

  async function fileInto(albumId: string, albumName: string): Promise<boolean> {
    setBusy(true);
    setError(null);

    const result = await callApi(`/api/dashboard/albums/${albumId}/links`, "POST", {
      linkIds: [...selectedIds],
    });

    setBusy(false);

    if (!result.ok) {
      if (result.status === 401 && locked) {
        router.push("/locked/unlock");
        return false;
      }

      setError(result.message);
      if (result.status === 404) router.refresh();

      return false;
    }

    const counts = readBulkAddCounts(result.data);
    setReport({
      key: selectionKey,
      text:
        counts === null
          ? `Added to “${albumName}”.`
          : bulkAddReport(counts, albumName),
    });
    setOpen(false);
    router.refresh();

    return true;
  }

  async function pick(albumId: string): Promise<void> {
    if (busy) return;

    const album = albums.find((candidate) => candidate.id === albumId);
    if (album === undefined) return;

    await fileInto(album.id, album.name);
  }

  async function createAndFile(name: string): Promise<string | null> {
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
          "The album was created, but the links could not be added. Open the album and add them there.";
        setError(message);
        router.refresh();

        return message;
      }

      setError(created.message);

      return created.message;
    }

    setBusy(false);
    await fileInto(albumId, name);

    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
      <div
        ref={container}
        className="pointer-events-auto relative flex max-w-full flex-col gap-2 rounded-xl border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-3 shadow-mockup"
      >
        {!open ? null : (
          <div className="absolute bottom-full right-0 mb-2 w-64 rounded-xl border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-3 shadow-mockup">
            <AlbumPickerPanel
              mode="addOnly"
              albums={albums}
              selectionCount={selectedIds.length}
              onPick={(albumId) => {
                void pick(albumId);
              }}
              onCreate={createAndFile}
              onDone={close}
              onClearError={() => setError(null)}
              busy={busy}
              error={error}
              containerRef={container}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-[13px] font-semibold text-[var(--ink-strong)]">
            {selectionLabel(selectedIds.length, outOfView.length)}
          </p>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setOpen((value) => !value);
            }}
            aria-expanded={open}
            className={`${BAR_BUTTON} bg-[#0075de] text-white hover:bg-[#0063bd]`}
          >
            Add to album
          </button>

          <button
            type="button"
            onClick={() => {
              selection.clear();
            }}
            className={`${BAR_BUTTON} text-[var(--ink-body)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]`}
          >
            Clear
          </button>
        </div>

        {reportText === null ? null : (
          <p
            role="status"
            className="text-xs font-medium text-[var(--color-cta-ghost-text)]"
          >
            {reportText}
          </p>
        )}
      </div>
    </div>
  );
}
