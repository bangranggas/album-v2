/**
 * The optional note under a link's title, styled to match the prototype's clean card summary.
 */
export function LinkSummary({ summary }: { summary: string | null }) {
  if (summary === null || summary.trim() === "") return null;

  return (
    <p
      className="line-clamp-3 text-sm leading-[1.43] text-[var(--ink-body)]"
      title={summary}
    >
      {summary}
    </p>
  );
}
