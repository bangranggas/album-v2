import { collageSlots } from "@/lib/albums";

const SPANS: Record<number, readonly string[]> = {
  1: ["col-span-2 row-span-2"],
  2: ["row-span-2", "row-span-2"],
  3: ["row-span-2", "", ""],
  4: ["", "", "", ""],
};

function FolderIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-8 w-8 text-[var(--ink-muted)]"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3.75 6.75A1.75 1.75 0 015.5 5h3.6c.55 0 1.07.26 1.4.7l.9 1.2c.33.44.85.7 1.4.7h5.7a1.75 1.75 0 011.75 1.75v8.9A1.75 1.75 0 0118.5 20h-13a1.75 1.75 0 01-1.75-1.75V6.75z" />
    </svg>
  );
}

export interface AlbumCoverProps {
  covers: readonly string[];
  name: string;
  firstDomain: string | null;
}

export function AlbumCover({ covers, name, firstDomain }: AlbumCoverProps) {
  const slots = collageSlots(covers);
  const thumbnails = slots.filter((slot): slot is string => slot !== null);

  if (thumbnails.length === 0) {
    return (
      <div
        className={`flex aspect-video flex-col items-center justify-center gap-2 border-b border-[var(--border-hairline)] p-4 text-center ${
          firstDomain === null
            ? "bg-[var(--surface-subtle)]"
            : "bg-[var(--surface-ghost-cta)] text-[var(--color-cta-ghost-text)]"
        }`}
      >
        {firstDomain === null ? (
          <>
            <FolderIcon />
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              Empty album
            </span>
          </>
        ) : (
          <>
            <span className="max-w-full truncate text-lg font-bold tracking-tight">
              {firstDomain}
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--surface-card)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-body)]">
              No thumbnails yet
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="grid aspect-video grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
      {thumbnails.map((thumbnail, index) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${index}:${thumbnail}`}
          src={thumbnail}
          alt={`Cover of ${name}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${SPANS[thumbnails.length]?.[index] ?? ""}`}
        />
      ))}
    </div>
  );
}
