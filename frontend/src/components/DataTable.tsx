import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  emptyMessage?: string;
}
export default function DataTable<T>({
  data,
  columns,
  loading,
  sortBy,
  sortOrder,
  onSort,
  emptyMessage = 'No data found'
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-body">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="skeleton-row">
            {columns.map((c, j) => <div key={j} className="skeleton skeleton-cell" />)}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return <div className="empty-state"><span className="empty-state-text">{emptyMessage}</span></div>;
  }
  return (
    <>
      <div className="table-header">
        {columns.map(col => (
          <button
            key={String(col.key)}
            className="table-header-cell"
            onClick={() => col.sortable && onSort?.(String(col.key))}
            style={{ cursor: col.sortable ? 'pointer' : 'default', width: col.width }}
          >
            <span className="table-header-text">{col.header}</span>
            {col.sortable && <img src="/icons/svg-3.svg" alt="sort" className="sort-icon" />}
          </button>
        ))}
      </div>
      <div className="table-body">
        {data.map((row, i) => (
          <div key={i} className="table-row">
            {columns.map(col => (
              <div key={String(col.key)} style={{ width: col.width }}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}