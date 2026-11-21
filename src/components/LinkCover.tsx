"use client";

import { useSelection } from "@/components/SelectionProvider";

export interface LinkCoverProps {
  /** The link this cover belongs to: the checkbox's value. */
  linkId: string;
  /** The link's title, for the checkbox's accessible name. */
  title: string;
  /** The thumbnail URL, or `null` when the link has none. */
  thumbnail: string | null;
  /** The domain shown in place of a missing thumbnail. */
  host: string;
  /** True on `/locked` so missing thumbnails use the Midnight Ink domain card. */
  locked?: boolean;
}

const PLACEHOLDER_TONES = [
  "bg-[#e6f3fe] text-[#0075de] dark:bg-[#097fe8]/20 dark:text-[#74bfff]",
  "bg-[#f6d5b8] text-[#111111] dark:bg-[#b18164]/35 dark:text-[#f5f4f2]",
  "bg-[#ffb110] text-[#111111] dark:bg-[#e89d01]/30 dark:text-[#ffb110]",
  "bg-[#62aef0]/35 text-[#02093a] dark:bg-[#62aef0]/20 dark:text-[#62aef0]",
] as const;

function placeholderToneFor(host: string): string {
  let sum = 0;
  for (let i = 0; i < host.length; i += 1) {
    sum = (sum + host.charCodeAt(i)) % PLACEHOLDER_TONES.length;
  }
  return PLACEHOLDER_TONES[sum] ?? PLACEHOLDER_TONES[0];
}

/**
 * The card's cover: the thumbnail (or flat-fill domain card when there is none)
 * plus, on a page with bulk selection, the checkbox that selects the link.
 */
export function LinkCover({
  linkId,
  title,
  thumbnail,
  host,
  locked = false,
}: LinkCoverProps) {
  const selection = useSelection();

  const image =
    thumbnail === null ? (
      <div
        className={`flex h-full w-full flex-col items-start justify-between p-5 text-left ${
          locked
            ? "bg-[#02093a] text-white"
            : placeholderToneFor(host)
        }`}
      >
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            locked
              ? "bg-[#62aef0]/20 text-white"
              : "bg-white/85 text-[#111111] dark:bg-black/35 dark:text-white/90"
          }`}
        >
          {locked ? "Locked domain" : "No preview image"}
        </span>
        <span className="w-full truncate text-[20px] font-bold tracking-tight">
          {host}
        </span>
      </div>
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={thumbnail}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    );

  if (selection === null) return image;

  return (
    <label className="absolute inset-0 flex cursor-pointer items-center justify-center">
      <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-[var(--surface-card)]/90 p-0.5 ring-1 ring-[var(--border-hairline)]">
        <input
          type="checkbox"
          checked={selection.isSelected(linkId)}
          onChange={() => selection.toggle(linkId)}
          aria-label={`Select ${title}`}
          className="block h-4 w-4 cursor-pointer rounded accent-[#0075de]"
        />
      </span>
      {image}
    </label>
  );
}
