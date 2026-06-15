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
      <div className="card">
        <div className="card-body">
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
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-title">No data found</div>
          <div className="empty-state-text">Try adjusting your filters or create a new item.</div>
        </div>
      </div>
    );
  }
  return (
    <div className="card">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={String(col.key)}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={idx}
              onClick={() => onRowClick?.(row)}
              style={{ cursor: onRowClick ? 'pointer' : 'default' }}
            >
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}