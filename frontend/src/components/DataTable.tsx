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
  keyField: keyof T;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, keyField, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="loading-skeleton">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="skeleton-row">
            {columns.map((col, j) => (
              <div key={j} className="skeleton-cell" style={{ width: col.width || '150px' }} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-state-text">{emptyMessage}</span>
      </div>
    );
  }
  return (
    <div className="tasks-table-body">
      {data.map(row => (
        <div key={String(row[keyField])} className="tasks-table-row">
          {columns.map(col => (
            <div key={String(col.key)} className="tasks-table-cell" style={{ width: col.width }}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}