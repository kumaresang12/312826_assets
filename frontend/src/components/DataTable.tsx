import type { ReactNode } from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
  onSort?: (key: keyof T) => void;
  sortBy?: keyof T;
  sortOrder?: 'asc' | 'desc';
}

export default function DataTable<T>({
  data,
  columns,
  loading,
  emptyMessage = 'No data found.',
  onSort,
  sortBy,
  sortOrder
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <div className="table-header">
          {columns.map((col) => (
            <div key={String(col.key)} className="table-header-cell">
              {col.header}
            </div>
          ))}
        </div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton-row loading-skeleton" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="table-header">
          {columns.map((col) => (
            <div key={String(col.key)} className="table-header-cell">
              {col.header}
            </div>
          ))}
        </div>
        <div className="empty-state">
          <p className="empty-state-text">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-container">
      <div className="table-header">
        {columns.map((col) => (
          <button
            key={String(col.key)}
            className="table-header-cell"
            onClick={() => onSort?.(col.key)}
          >
            {col.header}
            {onSort && (
              <img
                src="/icons/svg-3.svg"
                alt="Sort"
                style={{
                  opacity: sortBy === col.key ? 1 : 0.5,
                  transform: sortBy === col.key && sortOrder === 'asc' ? 'rotate(180deg)' : 'none'
                }}
              />
            )}
          </button>
        ))}
      </div>
      {data.map((row, idx) => (
        <div key={idx} className="table-row">
          {columns.map((col) => (
            <div key={String(col.key)} className="table-cell">
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}