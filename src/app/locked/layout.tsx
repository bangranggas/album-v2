import type { ReactNode } from "react";

export const metadata = {
  title: "Locked links · Link Collector",
};

/**
 * Shell for the hidden vault area.
 *
 * Deliberately omits the public `<Navbar />` so the vault stays visually distinct;
 * navigation between Link Vault and Album Vault while scrolled is handled by
 * `FloatingVaultTabs`.
 */
export default function LockedLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)] transition-colors duration-200">
      <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6">{children}</div>
    </div>
  );
}
