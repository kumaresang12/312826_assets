import React from 'react';

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  loading?: boolean;
  emptyMessage?: string;
}

export default function DataTable<T extends { id: string }>({
  data,
  columns,
  onRowClick,
  loading,
  emptyMessage = 'No data found'
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="card">
        <div className="table-container" style={{ padding: '1rem' }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="loading-skeleton skeleton-row" />
          ))}
        </div>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-title">{emptyMessage}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="card">
      <div className="table-container">
        <table>
          <thead>
            <tr>
              {columns.map(col => (
                <th key={String(col.key)}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr
                key={row.id}
                onClick={() => onRowClick?.(row)}
                style={{ cursor: onRowClick ? 'pointer' : 'default' }}
              >
                {columns.map(col => (
                  <td key={String(col.key)}>
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}