import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PasscodeNotConfigured } from "@/components/PasscodeNotConfigured";
import { ThemeToggle } from "@/components/ThemeToggle";
import { evaluateLockedGate, type LockedGate } from "@/lib/locked-auth";
import { LOCKED_COOKIE_NAME } from "@/lib/locked-session";
import { resolveNextPath } from "@/lib/redirect";

import { UnlockForm } from "./unlock-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Passcode · Link Collector",
};

const BASE_PATH = "/locked";
const BLOCKED_PREFIXES = ["/login", `${BASE_PATH}/unlock`];

async function readGate(): Promise<LockedGate> {
  const cookieStore = await cookies();

  return evaluateLockedGate({
    sessionToken: cookieStore.get(LOCKED_COOKIE_NAME)?.value,
    configuredPasscode: process.env.LOCKED_PASSCODE,
    now: Date.now(),
  });
}

function resolveTarget(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;

  return resolveNextPath(value === undefined || value === "" ? BASE_PATH : value, {
    blockedPrefixes: BLOCKED_PREFIXES,
  });
}

export default async function UnlockPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const gate = await readGate();

  if (gate.action === "unconfigured") {
    return (
      <main className="mx-auto max-w-2xl">
        <PasscodeNotConfigured />
      </main>
    );
  }

  const nextPath = resolveTarget((await searchParams).next);

  if (gate.action === "allow") {
    redirect(nextPath);
  }

  return (
    <div className="relative flex min-h-[calc(100vh-3rem)] flex-col items-center justify-center">
      <div className="absolute right-0 top-0">
        <ThemeToggle />
      </div>

      <main className="w-full max-w-[440px] rounded-xl border border-[#62aef0]/20 bg-[#02093a] p-6 text-white sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#62aef0]/15 px-3 py-1 text-xs font-semibold text-[#62aef0]">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-3 w-3"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7.5 10.5V8a4.5 4.5 0 019 0v2.5" />
            <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
          </svg>
          Locked area
        </span>

        <h1 className="mt-3.5 text-2xl font-bold tracking-tight text-white">
          Enter the passcode
        </h1>
        <p className="font-editorial mt-2 text-base leading-relaxed text-white/75">
          Hidden links stay out of the light dashboard until the passcode is entered.
          Access lasts one hour, or until you lock it again.
        </p>

        <UnlockForm nextPath={nextPath} />

        <div className="mt-5 border-t border-white/15 pt-4">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-lg border border-white/25 px-3 py-2 text-sm font-medium text-white transition duration-200 hover:bg-white/10"
          >
            ← Back to All links
          </Link>
        </div>
      </main>
    </div>
  );
}
