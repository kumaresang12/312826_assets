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
  emptyMessage?: string;
}

export default function DataTable<T>({ data, columns, loading, emptyMessage = "No items found" }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="card">
        <div className="card-body">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-row loading-skeleton"></div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">{emptyMessage}</div>
        </div>
      </div>
    );
  }

  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map(col => (
            <th key={String(col.key)}>{col.header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, index) => (
          <tr key={index}>
            {columns.map(col => (
              <td key={String(col.key)}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] || '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}