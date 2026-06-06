import React from 'react';
export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}
interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
}
export default function DataTable<T>({ data, columns, loading, onRowClick }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="data-table">
        <div className="table-header">
          {columns.map((col, i) => (
            <div key={i} className="table-header-cell"><span>{col.header}</span></div>
          ))}
        </div>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="table-row">
            {columns.map((_, j) => (
              <div key={j} className="loading-skeleton" style={{ height: 20, width: '80%' }} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="data-table">
        <div className="table-header">
          {columns.map((col, i) => (
            <div key={i} className="table-header-cell"><span>{col.header}</span></div>
          ))}
        </div>
        <div className="empty-state">
          <span className="empty-state-text">No items found</span>
        </div>
      </div>
    );
  }
  return (
    <div className="data-table">
      <div className="table-header">
        {columns.map((col, i) => (
          <div key={i} className="table-header-cell"><span>{col.header}</span></div>
        ))}
      </div>
      {data.map((row, i) => (
        <div key={i} className="table-row" onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
          {columns.map((col, j) => (
            <div key={j}>
              {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}