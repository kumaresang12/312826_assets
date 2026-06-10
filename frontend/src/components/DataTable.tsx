import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  className?: string;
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
        <div className="table-header">
          {columns.map((col, i) => (
            <div key={i} className={`table-header-cell ${col.className || ''}`}>
              <span className="table-header-text">{col.header}</span>
            </div>
          ))}
        </div>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="table-row">
            {columns.map((_, j) => (
              <div key={j} className="table-cell" style={{ height: 20 }}>
                <div className="loading-skeleton" style={{ width: '80%', height: 16 }} />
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
        <div className="table-header">
          {columns.map((col, i) => (
            <div key={i} className={`table-header-cell ${col.className || ''}`}>
              <span className="table-header-text">{col.header}</span>
            </div>
          ))}
        </div>
        <div className="empty-state">{emptyMessage}</div>
      </div>
    );
  }
  return (
    <div className="table-container">
      <div className="table-header">
        {columns.map((col, i) => (
          <div key={i} className={`table-header-cell ${col.className || ''}`}>
            <span className="table-header-text">{col.header}</span>
          </div>
        ))}
      </div>
      {data.map((row, rowIndex) => (
        <div key={rowIndex} className="table-row">
          {columns.map((col, colIndex) => (
            <div key={colIndex} className={`table-cell ${col.className || ''}`}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}