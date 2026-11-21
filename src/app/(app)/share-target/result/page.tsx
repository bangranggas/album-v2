import type { Metadata } from "next";
import Link from "next/link";

import { describeShareResult } from "@/lib/share-result";

export const metadata: Metadata = {
  title: "Share · Link Collector",
};

export default async function ShareResultPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const params = await searchParams;
  const { copy } = describeShareResult(params.status);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-14 sm:px-6">
      <div
        role="status"
        className={`rounded-xl border p-6 ${
          copy.success
            ? "border-[#0075de]/30 bg-[var(--surface-ghost-cta)] text-[var(--ink-primary)]"
            : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)]"
        }`}
      >
        <h1 className="text-lg font-bold tracking-tight">{copy.title}</h1>
        <p className="mt-2 text-sm text-[var(--ink-body)]">{copy.body}</p>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#0075de] px-4 py-2 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd]"
        >
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
