"use client";

import { useEffect, useState } from "react";

import {
  categorySelection,
  countCategory,
  countSelection,
  isColumnComplete,
  isColumnPartial,
  setAllIncluded,
  toggleMembership,
  toggleSpecial,
  type CategorySelection,
  type FilterColumn,
  type FilterSelection,
} from "@/lib/filter-selection";

export interface FilterOption {
  value: string;
  label: string;
  /** Optional count shown on the right of the label, e.g. a domain's links. */
  count?: number;
}

export interface FilterCategory {
  id: string;
  label: string;
  options: readonly FilterOption[];
  /**
   * Pinned toggles such as "Not in an album". Checking one includes only it and
   * pushes every ordinary option to the excluded side; checking an ordinary
   * option clears the special. The value still travels in the category's
   * `include` list, so the returned JSON keeps its shape.
   */
  specials?: readonly FilterOption[];
}

export interface MultiCategoryFilterModalProps {
  categories: readonly FilterCategory[];
  value: FilterSelection;
  onApply: (value: FilterSelection) => void;
  onClose: () => void;
  title?: string;
}

const COLUMN_COPY: Record<FilterColumn, string> = {
  include: "Include",
  exclude: "Exclude",
};

const COLUMN_FRAME: Record<FilterColumn, string> = {
  include: "border-[var(--border-include)] bg-[var(--surface-card)]",
  exclude: "border-[var(--border-exclude)] bg-[var(--surface-card)]",
};

const COLUMN_HEADER: Record<FilterColumn, string> = {
  include:
    "border-b border-[var(--border-hairline)] bg-[var(--surface-include-tint)] text-[var(--color-cta-ghost-text)]",
  exclude:
    "border-b border-[var(--border-hairline)] bg-[var(--surface-exclude-tint)] text-[#f64932] dark:text-[#ff7b68]",
};

const COLUMN_DOT: Record<FilterColumn, string> = {
  include: "bg-[#0075de]",
  exclude: "bg-[#f64932]",
};

const COUNT_BADGE =
  "shrink-0 rounded-full bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-body)]";

function initialCategorySelection(
  committed: CategorySelection,
  options: readonly string[],
  specials: readonly FilterOption[] | undefined,
): CategorySelection {
  const specialValues = new Set((specials ?? []).map((special) => special.value));
  const optionSet = new Set(options);
  const include: string[] = [];
  const exclude: string[] = [];

  for (const value of committed.include) {
    if (specialValues.has(value) || optionSet.has(value)) {
      include.push(value);
    }
  }

  for (const value of committed.exclude) {
    if (specialValues.has(value) || optionSet.has(value)) {
      exclude.push(value);
    }
  }

  const isWhitelist = committed.include.some(
    (value) => optionSet.has(value) || specialValues.has(value),
  );

  for (const value of options) {
    if (include.includes(value) || exclude.includes(value)) continue;

    if (isWhitelist) {
      exclude.push(value);
    } else {
      include.push(value);
    }
  }

  return { include, exclude };
}

function initialSelection(
  value: FilterSelection,
  categories: readonly FilterCategory[],
): FilterSelection {
  const draft: FilterSelection = {};

  for (const category of categories) {
    draft[category.id] = initialCategorySelection(
      categorySelection(value, category.id),
      category.options.map((option) => option.value),
      category.specials,
    );
  }

  return draft;
}

function withoutSpecials(
  current: CategorySelection,
  specials: readonly FilterOption[] | undefined,
): CategorySelection {
  if (specials === undefined || specials.length === 0) return current;

  const values = new Set(specials.map((special) => special.value));

  return {
    include: current.include.filter((value) => !values.has(value)),
    exclude: current.exclude.filter((value) => !values.has(value)),
  };
}

/**
 * The generic multi-category filter modal, styled with DESIGN.md tokens.
 */
export function MultiCategoryFilterModal({
  categories,
  value,
  onApply,
  onClose,
  title = "Filter",
}: MultiCategoryFilterModalProps) {
  const [draft, setDraft] = useState<FilterSelection>(() =>
    initialSelection(value, categories),
  );
  const [activeId, setActiveId] = useState(categories[0]?.id ?? "");
  const [search, setSearch] = useState("");

  const selectedCategory =
    categories.find((category) => category.id === activeId) ?? categories[0];

  useEffect(() => {
    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  if (selectedCategory === undefined) return null;

  const active = selectedCategory;
  const current = categorySelection(draft, active.id);
  const needle = search.trim().toLowerCase();
  const matches = (option: FilterOption) =>
    needle === "" ||
    option.label.toLowerCase().includes(needle) ||
    option.value.toLowerCase().includes(needle);

  const visibleOptions = active.options.filter((option) => matches(option));
  const visibleValues = visibleOptions.map((option) => option.value);
  const allChecked = isColumnComplete(current, visibleValues, "include");
  const someChecked = isColumnPartial(current, visibleValues, "include");
  const totalExcluded = countSelection(draft);

  function updateCategory(
    updater: (category: CategorySelection) => CategorySelection,
  ): void {
    setDraft((previous) => ({
      ...previous,
      [active.id]: updater(categorySelection(previous, active.id)),
    }));
  }

  function selectCategory(categoryId: string): void {
    setActiveId(categoryId);
    setSearch("");
  }

  function handleToggle(val: string): void {
    updateCategory((category) =>
      toggleMembership(withoutSpecials(category, active.specials), val),
    );
  }

  function handleAll(included: boolean): void {
    updateCategory((category) =>
      setAllIncluded(
        withoutSpecials(category, active.specials),
        visibleValues,
        included,
      ),
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        aria-label="Close filter"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#02093a]/40 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-modal-title"
        className="relative flex h-[min(86vh,40rem)] w-full max-w-[820px] flex-col overflow-hidden rounded-xl border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] shadow-mockup"
      >
        <header className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex flex-col gap-0.5">
            <h2
              id="filter-modal-title"
              className="text-[17px] font-bold tracking-tight text-[var(--ink-primary)]"
            >
              {title}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Checked items stay visible (Include); unchecked items are hidden (Exclude).
            </p>
          </div>
          <button
            type="button"
            aria-label="Close filter"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de]"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.85}
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav
            aria-label="Filter categories"
            className="flex shrink-0 flex-col border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 sm:w-48 sm:overflow-y-auto sm:border-b-0 sm:border-r"
          >
            <span className="hidden px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] sm:block">
              Categories
            </span>
            <ul className="flex gap-1 overflow-x-auto sm:flex-col sm:overflow-x-visible">
              {categories.map((category) => {
                const isActive = category.id === active.id;
                const excluded = countCategory(
                  categorySelection(draft, category.id),
                );

                return (
                  <li key={category.id} className="shrink-0 sm:shrink">
                    <button
                      type="button"
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => selectCategory(category.id)}
                      className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition duration-200 sm:w-full ${
                        isActive
                          ? "bg-[var(--surface-ghost-cta)] font-semibold text-[var(--color-cta-ghost-text)]"
                          : "font-medium text-[var(--ink-body)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      <span className="truncate">{category.label}</span>
                      {excluded === 0 ? null : (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#0075de] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                          {excluded}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-auto hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 text-xs leading-relaxed text-[var(--ink-body)] sm:block">
              <strong className="font-semibold text-[var(--ink-primary)]">
                {totalExcluded === 0 ? "All items shown" : "Active exclusions"}
              </strong>
              <p className="mt-0.5 text-[var(--ink-muted)]">
                {totalExcluded === 0
                  ? "No categories are filtering the list."
                  : `${totalExcluded} ${totalExcluded === 1 ? "rule" : "rules"} applied across categories.`}
              </p>
            </div>
          </nav>

          <section className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 sm:overflow-hidden sm:p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-72">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                >
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="M16 16l4.5 4.5" />
                </svg>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${active.label.toLowerCase()}…`}
                  aria-label={`Search ${active.label}`}
                  autoFocus
                  className="w-full rounded-lg border border-[var(--border-hairline-strong)] bg-[var(--surface-card)] py-2 pl-8 pr-3 text-sm text-[var(--ink-primary)] outline-none transition duration-200 placeholder:text-[var(--ink-placeholder)] focus:border-[#0075de]"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 self-start rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-strong)] sm:self-auto">
                <input
                  type="checkbox"
                  checked={allChecked}
                  ref={(node) => {
                    if (node !== null) node.indeterminate = someChecked;
                  }}
                  disabled={visibleValues.length === 0}
                  onChange={() => handleAll(allChecked ? false : true)}
                  className="h-4 w-4 accent-[#0075de] disabled:opacity-40 sm:h-3.5 sm:w-3.5"
                />
                All
              </label>
            </div>

            {active.specials === undefined || active.specials.length === 0 ? null : (
              <div className="flex flex-wrap gap-2">
                {active.specials.map((special) => {
                  const checked = current.include.includes(special.value);

                  return (
                    <button
                      key={special.value}
                      type="button"
                      aria-pressed={checked}
                      onClick={() =>
                        updateCategory((category) =>
                          toggleSpecial(category, special.value, !checked),
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition duration-200 ${
                        checked
                          ? "border-[#e89d01] bg-[#f6d5b8] text-[#111111]"
                          : "border-[var(--border-hairline-strong)] bg-[var(--surface-card)] text-[var(--ink-strong)] hover:bg-[var(--surface-hover)]"
                      }`}
                    >
                      {checked ? (
                        <svg
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                          className="h-3 w-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12.5l4.5 4.5L19 7" />
                        </svg>
                      ) : null}
                      {special.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:min-h-0 sm:flex-1 sm:grid-cols-2 sm:grid-rows-1">
              {(["include", "exclude"] as const).map((column) => (
                <div
                  key={column}
                  className={`flex h-52 min-h-0 flex-col overflow-hidden rounded-xl border sm:h-full ${COLUMN_FRAME[column]}`}
                >
                  <div
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 ${COLUMN_HEADER[column]}`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${COLUMN_DOT[column]}`}
                      />
                      {COLUMN_COPY[column]}
                    </span>
                    <span className="rounded-full bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-body)]">
                      {current[column].length}
                    </span>
                  </div>

                  <ul className="min-h-0 flex-1 overflow-y-auto p-2">
                    {visibleOptions.length === 0 ? (
                      <li className="px-2 py-6 text-center text-xs text-[var(--ink-muted)]">
                        No values match your search.
                      </li>
                    ) : (
                      visibleOptions
                        .filter((option) => current[column].includes(option.value))
                        .map((option) => (
                          <li key={option.value}>
                            <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 transition duration-200 hover:bg-[var(--surface-subtle)] sm:py-1.5">
                              <input
                                type="checkbox"
                                checked={column === "include"}
                                onChange={() => handleToggle(option.value)}
                                className={`h-4 w-4 shrink-0 cursor-pointer sm:h-3.5 sm:w-3.5 ${
                                  column === "exclude"
                                    ? "accent-[#f64932]"
                                    : "accent-[#0075de]"
                                }`}
                              />
                              <span
                                className="min-w-0 flex-1 truncate text-sm text-[var(--ink-strong)] sm:text-xs"
                                title={option.label}
                              >
                                {option.label}
                              </span>
                              {option.count === undefined ? null : (
                                <span className={COUNT_BADGE}>{option.count}</span>
                              )}
                            </label>
                          </li>
                        ))
                    )}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => setDraft(initialSelection({}, categories))}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            Clear filter
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--ink-body)] transition duration-200 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onApply(draft)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0075de] px-4 py-1.5 text-sm font-medium text-white transition duration-200 hover:bg-[#0063bd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0075de]"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4 4" />
              </svg>
              Apply
              {totalExcluded === 0 ? null : ` (${totalExcluded})`}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
