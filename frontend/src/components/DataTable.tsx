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
export default function DataTable<T>({ data, columns, onRowClick, loading, emptyMessage = 'No data found' }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="table-container">
        <table>
          <thead><tr>{columns.map((col, i) => <th key={i}>{col.header}</th>)}</tr></thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>{columns.map((_, j) => <td key={j}><div className="skeleton skeleton-text" style={{ width: '80%' }} /></td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (data.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h3 className="empty-title">{emptyMessage}</h3>
        <p className="empty-text">Try adjusting your filters or create a new item.</p>
      </div>
    );
  }
  return (
    <div className="table-container">
      <table>
        <thead><tr>{columns.map((col, i) => <th key={i}>{col.header}</th>)}</tr></thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i} onClick={() => onRowClick?.(row)}>
              {columns.map((col, j) => (
                <td key={j}>{col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}