import type { ReactNode } from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => ReactNode;
  width?: string;
  className?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, keyExtractor, loading, emptyMessage = 'No data found.' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="loading-skeleton">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="skeleton-row">
            {columns.map((col, idx) => (
              <div key={idx} className="skeleton-cell" style={{ width: col.width || '150px' }} />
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
    <div>
      {data.map(row => (
        <div key={keyExtractor(row)} className="worklist-table-row">
          {columns.map((col, idx) => {
            const value = row[col.key];
            return (
              <div key={idx} className={`worklist-table-cell ${col.className || ''}`} style={{ width: col.width }}>
                {col.render ? col.render(value, row) : String(value ?? '')}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}