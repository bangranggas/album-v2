export interface NavItem {
  /** App route. Must be a path the proxy gates, so it stays behind the session. */
  href: string;
  label: string;
}

/**
 * The navbar is data-driven: Links first, Albums second, Docs third.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Links" },
  { href: "/?tab=albums", label: "Albums" },
  { href: "/docs", label: "Docs" },
];
