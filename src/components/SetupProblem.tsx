export function SetupProblem({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#f64932]/30 bg-[#f64932]/10 p-6 text-sm text-[var(--ink-primary)]"
    >
      <h2 className="text-base font-bold text-[#e32d14] dark:text-[#ff7b68]">
        The link database is not reachable
      </h2>
      <p className="mt-2 text-[var(--ink-body)]">{message}</p>
      <p className="mt-2 text-[var(--ink-body)]">
        Check <code className="text-xs font-semibold">TURSO_DATABASE_URL</code> and{" "}
        <code className="text-xs font-semibold">TURSO_AUTH_TOKEN</code>, then run{" "}
        <code className="text-xs font-semibold">npm run db:push</code>.
      </p>
    </div>
  );
}
