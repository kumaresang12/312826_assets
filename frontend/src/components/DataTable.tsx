import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectChange?: (id: string, checked: boolean) => void;
  onSelectAll?: (checked: boolean) => void;
  getRowId?: (row: T) => string;
}
export default function DataTable<T>({
  data,
  columns,
  loading,
  sortBy,
  sortOrder,
  onSort,
  selectable,
  selectedIds,
  onSelectChange,
  onSelectAll,
  getRowId,
}: DataTableProps<T>) {
  const allSelected = data.length > 0 && selectedIds && data.every((row) => selectedIds.has(getRowId?.(row) || ''));
  if (loading) {
    return (
      <div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeleton-row">
            {columns.map((_, j) => (
              <div key={j} className="skeleton-cell loading-skeleton" />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📭</div>
        <div className="empty-title">No data found</div>
        <div className="empty-text">Try adjusting your filters or create a new item</div>
      </div>
    );
  }
  return (
    <table className="data-table">
      <thead>
        <tr>
          {selectable && (
            <th className="checkbox-cell">
              <input type="checkbox" checked={allSelected} onChange={(e) => onSelectAll?.(e.target.checked)} />
            </th>
          )}
          {columns.map((col) => (
            <th
              key={String(col.key)}
              className={`${col.sortable ? 'sortable' : ''} ${sortBy === col.key ? `sorted-${sortOrder}` : ''}`}
              onClick={() => col.sortable && onSort?.(String(col.key))}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => {
          const rowId = getRowId?.(row) || String(idx);
          return (
            <tr key={rowId}>
              {selectable && (
                <td className="checkbox-cell">
                  <input
                    type="checkbox"
                    checked={selectedIds?.has(rowId)}
                    onChange={(e) => onSelectChange?.(rowId, e.target.checked)}
                  />
                </td>
              )}
              {columns.map((col) => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}