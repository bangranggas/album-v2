export function PasscodeNotConfigured() {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#e89d01]/40 bg-[#ffb110]/15 p-6 text-sm text-[var(--ink-primary)]"
    >
      <h2 className="text-base font-bold">The locked area is not set up</h2>
      <p className="mt-2 text-[var(--ink-body)]">
        Set{" "}
        <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-xs">
          LOCKED_PASSCODE
        </code>{" "}
        in <code>.env.local</code>, then restart the server.
      </p>
      <p className="mt-2 text-[var(--ink-body)]">
        Generate a strong one with{" "}
        <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-xs">
          node -e &quot;console.log(require(&apos;crypto&apos;).randomBytes(24).toString(&apos;base64url&apos;))&quot;
        </code>
        .
      </p>
    </div>
  );
}
