import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { CharacterMarks } from "@/components/CharacterMarks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { isDashboardPasswordConfigured } from "@/lib/dashboard-auth";
import { resolveNextPath } from "@/lib/redirect";
import { SESSION_COOKIE_NAME, verifySession } from "@/lib/session";

import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign in · Link Collector",
};

async function hasActiveSession(): Promise<boolean> {
  const cookieStore = await cookies();

  const session = verifySession(cookieStore.get(SESSION_COOKIE_NAME)?.value, {
    now: Date.now(),
    secret: process.env.DASHBOARD_PASSWORD,
  });

  return session.valid;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const nextPath = resolveNextPath(params.next);

  if (await hasActiveSession()) {
    redirect(nextPath);
  }

  const configured = isDashboardPasswordConfigured(
    process.env.DASHBOARD_PASSWORD,
  );

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12 sm:px-6">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <main className="w-full max-w-md">
        <header className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3">
            <CharacterMarks />
          </div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-[34px]">
            Save links,{" "}
            <span className="inline-block rounded-full bg-[#f6d5b8] px-3 py-0.5 text-[#111111]">
              Remember
            </span>{" "}
            everything.
          </h1>
          <p className="font-editorial mt-2 text-base leading-relaxed text-[var(--ink-body)]">
            Enter the dashboard password to open your Link Collector shelf.
          </p>
        </header>

        {configured ? (
          <LoginForm nextPath={nextPath} />
        ) : (
          <div
            role="alert"
            className="rounded-xl border border-[#f64932]/30 bg-[#f64932]/10 p-6 text-sm text-[var(--ink-primary)]"
          >
            <h2 className="text-base font-bold text-[#e32d14] dark:text-[#ff7b68]">
              The dashboard password is not configured
            </h2>
            <p className="mt-2 text-[var(--ink-body)]">
              Set{" "}
              <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-xs">
                DASHBOARD_PASSWORD
              </code>{" "}
              in{" "}
              <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-xs">
                .env.local
              </code>
              , then restart the server with{" "}
              <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 text-xs">
                npm run dev
              </code>
              .
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
