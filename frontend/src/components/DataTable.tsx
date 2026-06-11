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
      <div className="table-container">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="table-row">
            {columns.map((col, j) => (
              <div key={j} className={`table-cell ${col.className || ''}`}>
                <div className="loading-skeleton" style={{ width: '80%', height: 20 }} />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">{emptyMessage}</div>
      </div>
    );
  }
  return (
    <div className="table-container">
      {data.map((row, idx) => (
        <div key={idx} className="table-row">
          {columns.map((col) => (
            <div key={String(col.key)} className={`table-cell ${col.className || ''}`}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}