import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  className?: string;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
}
export default function DataTable<T>({ data, columns, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="loading-skeleton" style={{ height: 52, marginBottom: 8 }} />
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-text">{emptyMessage}</p>
      </div>
    );
  }
  return (
    <div>
      {data.map((row, idx) => (
        <div key={idx} className="table-row">
          {columns.map(col => (
            <div key={String(col.key)} className={`table-cell ${col.className || ''}`}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}