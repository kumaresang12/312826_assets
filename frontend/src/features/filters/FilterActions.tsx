interface FilterActionsProps {
  selectedCount: number;
  onApply: () => void;
  onClear: () => void;
}

export function FilterActions({ selectedCount, onApply, onClear }: FilterActionsProps) {
  return (
    <div className="filter-actions">
      <button className="clear-button" type="button" onClick={onClear}>Clear All</button>
      <button className="apply-button" type="button" onClick={onApply}>Apply{selectedCount > 0 ? `(${selectedCount})` : ""}</button>
    </div>
  );
}
