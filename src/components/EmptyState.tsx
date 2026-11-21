export function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border-hairline-strong)] bg-[var(--surface-card)] p-8 text-center">
      <h2 className="text-base font-bold text-[var(--ink-primary)]">
        No links yet
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
        Install{" "}
        <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
          userscript/link-collector.user.js
        </code>{" "}
        in Tampermonkey, set the API base URL and secret key in its{" "}
        <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
          CONFIG
        </code>{" "}
        block, then click the floating save button on any page.
      </p>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-body)]">
        You can also add one by hand above, and hide a whole domain with the lock
        button in the filter bar.
      </p>
    </div>
  );
}
