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
}
export default function DataTable<T>({ data, columns, onRowClick, loading }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="card">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="skeleton skeleton-text" style={{ width: '100%', height: '3rem', marginBottom: '0.5rem' }} />
        ))}
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="card empty-state">
        <div className="empty-state-icon">📋</div>
        <div className="empty-state-text">No records found</div>
        <div className="empty-state-hint">Try adjusting your filters</div>
      </div>
    );
  }
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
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
            <tr key={idx} onClick={() => onRowClick?.(row)}>
              {columns.map(col => (
                <td key={String(col.key)}>
                  {col.render
                    ? col.render(row[col.key], row)
                    : String(row[col.key] ?? '-')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}