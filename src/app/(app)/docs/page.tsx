import type { Metadata } from "next";
import { headers } from "next/headers";

import { HermesGuide } from "@/components/HermesGuide";
import { originFromHeaders } from "@/lib/request-origin";

export const metadata: Metadata = {
  title: "Docs · Link Collector",
};

export const dynamic = "force-dynamic";

export default async function DocsPage() {
  const origin = originFromHeaders(await headers()) ?? "https://<your-app>.vercel.app";

  return (
    <main className="mx-auto w-full max-w-[860px] px-4 py-6 sm:px-6">
      <header className="mb-5">
        <span className="mb-1.5 inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-strong)]">
          Integration Guide · Hermes Agent
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-[30px]">
          Use it from{" "}
          <span className="inline-block rounded-full bg-[#e6f3fe] px-3 py-0.5 text-[#0075de]">
            Hermes Agent
          </span>
        </h1>
        <p className="font-editorial mt-1.5 text-base leading-relaxed text-[var(--ink-body)]">
          Let your AI agent search, add, summarise, organise and delete links for you.
        </p>
      </header>

      <HermesGuide baseUrl={origin} />
    </main>
  );
}
