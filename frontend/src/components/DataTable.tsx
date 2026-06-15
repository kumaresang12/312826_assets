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
  onRowClick?: (row: T) => void;
}

export default function DataTable<T>({ data, columns, loading, emptyMessage = 'No data found.', onRowClick }: DataTableProps<T>) {
  if (loading) {
    return (
      <table className="worklist-table">
        <thead className="worklist-table-header">
          <tr>
            {columns.map((col, i) => (
              <th key={i} className={col.className}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 10 }).map((_, i) => (
            <tr key={i}>
              {columns.map((_, j) => (
                <td key={j}><div className="loading-skeleton"></div></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">{emptyMessage}</div>
    );
  }
  return (
    <table className="worklist-table">
      <thead className="worklist-table-header">
        <tr>
          {columns.map((col, i) => (
            <th key={i} className={col.className}>{col.header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={i} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
            {columns.map((col, j) => (
              <td key={j} className={col.className}>
                {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}