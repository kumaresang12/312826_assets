import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  width?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeleton-row">
            {columns.map((col, j) => (
              <div key={j} className="skeleton-cell loading-skeleton" style={{ width: col.width || '150px' }} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <p className="empty-state-text">{emptyMessage}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="table-container">
      {data.map((row, idx) => (
        <div key={idx} className="table-row">
          {columns.map(col => (
            <div key={String(col.key)} style={{ width: col.width, flexShrink: 0 }}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}