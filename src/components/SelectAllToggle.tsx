"use client";

import { useSelection } from "@/components/SelectionProvider";

export interface SelectAllToggleProps {
  visibleIds: readonly string[];
}

export function SelectAllToggle({ visibleIds }: SelectAllToggleProps) {
  const selection = useSelection();
  if (selection === null) return null;

  const selectedCount = visibleIds.filter((id) => selection.isSelected(id)).length;
  const allSelected = visibleIds.length > 0 && selectedCount === visibleIds.length;
  const someSelected = selectedCount > 0 && !allSelected;

  return (
    <div className="mb-3">
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-body)]">
        <input
          type="checkbox"
          checked={allSelected}
          ref={(node) => {
            if (node !== null) node.indeterminate = someSelected;
          }}
          disabled={visibleIds.length === 0}
          onChange={() => {
            if (allSelected) {
              selection.removeMany(visibleIds);
              return;
            }

            selection.selectMany(visibleIds);
          }}
          className="h-3.5 w-3.5 accent-[#0075de]"
        />
        Select all on this page
      </label>
    </div>
  );
}
